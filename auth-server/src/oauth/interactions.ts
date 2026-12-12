import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { oidcProvider } from './provider.ts';
import { OIDC_ERRORS, OIDC_MESSAGES } from './oauth.constants.ts';
import { userService, RegisterUserSchema } from '#modules/users';
import { authRateLimiter } from '#middleware';
import { logger, TooManyRequestsError } from '#utils';

const router = Router();

/**
 * GET /interaction/:uid
 * Main interaction handler - renders login or consent based on oidc-provider prompt
 */
router.get('/:uid', async (req: Request, res: Response): Promise<void> => {
  try {
    const interaction = await oidcProvider.interactionDetails(req, res);
    const { uid, prompt, params, session } = interaction;
    // Extract pre-filled email from OIDC login_hint parameter
    const email = (params.login_hint as string) || '';

    // 1. Handle Login Prompt
    if (prompt.name === 'login') {
      // If client requested sign-up via screen_hint (e.g. from "Get Started >"), render register
      if (params.screen_hint === 'signup' || params.screen_hint === 'register') {
        res.render('register', {
          uid,
          error: null,
          name: '',
          email,
        });
        return;
      }

      res.render('login', {
        uid,
        params,
        error: null,
        email,
      });
      return;
    }

    // 2. Handle Consent Prompt (Auto-grant for first-party client "netflix-web")
    if (prompt.name === 'consent') {
      let grant = interaction.grantId
        ? await oidcProvider.Grant.find(interaction.grantId)
        : undefined;

      const accountId = session?.accountId || (interaction.result?.login?.accountId as string);
      if (!accountId) {
        res.status(401).render('login', {
          uid,
          params,
          error: OIDC_MESSAGES.SESSION_EXPIRED,
          email,
        });
        return;
      }

      if (!grant) {
        grant = new oidcProvider.Grant({
          accountId,
          clientId: params.client_id as string,
        });
      }

      if (prompt.details.missingOIDCScope) {
        grant.addOIDCScope((prompt.details.missingOIDCScope as string[]).join(' '));
      }
      if (prompt.details.missingOIDCClaims) {
        grant.addOIDCClaims(prompt.details.missingOIDCClaims as string[]);
      }
      if (prompt.details.missingResourceScopes) {
        for (const [indicator, scopes] of Object.entries(
          prompt.details.missingResourceScopes as Record<string, string[]>,
        )) {
          grant.addResourceScope(indicator, scopes.join(' '));
        }
      }

      const grantId = await grant.save();
      const consent = { grantId };

      await oidcProvider.interactionFinished(
        req,
        res,
        { consent },
        { mergeWithLastSubmission: true },
      );
      return;
    }

    // Fallback: render error for unhandled prompt
    res.render('error', {
      message: `${OIDC_ERRORS.UNHANDLED_PROMPT_PREFIX}${prompt.name}`,
    });
  } catch (error) {
    logger.error('Failed to process OIDC interaction:', { error });
    res.status(500).render('error', {
      message: OIDC_MESSAGES.SESSION_EXPIRED,
    });
  }
});

router.get('/:uid/login', async (req: Request, res: Response): Promise<void> => {
  let email = (req.query.email as string) || '';
  let params = {};
  try {
    const interaction = await oidcProvider.interactionDetails(req, res);
    email = email || (interaction.params.login_hint as string) || '';
    params = interaction.params;
  } catch {
    // Session expired or unhandled
  }
  res.render('login', {
    uid: req.params.uid,
    params,
    error: null,
    email,
  });
});

/**
 * POST /interaction/:uid/login
 * Handles submission of credentials from login.ejs
 */
router.post(
  '/:uid/login',
  authRateLimiter,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { uid } = req.params;
      const { email, password } = req.body;

      let user;
      try {
        user = await userService.authenticate({ email, password }, req.ip ?? 'unknown');
      } catch (error) {
        const isLocked = error instanceof TooManyRequestsError;
        res.status(isLocked ? 429 : 401).render('login', {
          uid,
          error: isLocked ? error.message : OIDC_MESSAGES.INVALID_CREDENTIALS,
          email,
        });

        return;
      }

      // Inform oidc-provider that the login prompt is fulfilled
      const result = {
        login: {
          accountId: user._id.toString(),
        },
      };

      await oidcProvider.interactionFinished(req, res, result, {
        mergeWithLastSubmission: false,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /interaction/:uid/register
 * Renders the registration view for the ongoing interaction
 */
router.get('/:uid/register', async (req: Request, res: Response): Promise<void> => {
  let email = (req.query.email as string) || '';
  try {
    const interaction = await oidcProvider.interactionDetails(req, res);
    email = email || (interaction.params.login_hint as string) || '';
  } catch {
    // Session expired or unhandled
  }
  res.render('register', {
    uid: req.params.uid,
    error: null,
    name: '',
    email,
  });
});

/**
 * POST /interaction/:uid/register
 * Handles user sign-up and immediately finishes login interaction
 */
router.post(
  '/:uid/register',
  authRateLimiter,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { uid } = req.params;
      const { name, email, password } = req.body;

      const parsed = RegisterUserSchema.safeParse({ name, email, password });
      if (!parsed.success) {
        res.status(400).render('register', {
          uid,
          error: parsed.error.issues[0]?.message ?? OIDC_MESSAGES.REGISTRATION_FAILED,
          name,
          email,
        });
        return;
      }

      let newUser;
      try {
        newUser = await userService.register(parsed.data);
      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : OIDC_MESSAGES.REGISTRATION_FAILED;
        res.status(400).render('register', {
          uid,
          error: errorMessage,
          name,
          email,
        });
        return;
      }

      // Automatically fulfill login interaction for the newly registered user
      const result = {
        login: {
          accountId: newUser.id,
        },
      };

      await oidcProvider.interactionFinished(req, res, result, {
        mergeWithLastSubmission: false,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /interaction/:uid/abort
 * Allows user to cancel the login process
 */
router.get(
  '/:uid/abort',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = {
        error: OIDC_ERRORS.ACCESS_DENIED,
        error_description: OIDC_ERRORS.USER_ABORTED,
      };

      await oidcProvider.interactionFinished(req, res, result, {
        mergeWithLastSubmission: false,
      });
    } catch (error) {
      next(error);
    }
  },
);

export const interactionRouter = router;
