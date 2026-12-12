import { createHash } from 'node:crypto';
import Provider, { type Configuration } from 'oidc-provider';
import { env, API_RESOURCE, ACCESS_TOKEN_TTL_SECONDS } from '#config';
import { keystore } from './jwks.ts';
import { RedisAdapter } from './redis-adapter.ts';
import { userRepository } from '#modules/users';
import { OAUTH_ROUTES } from './oauth.constants.ts';

export const OIDC_TOKEN_TTL_SECONDS = {
  ACCESS_TOKEN: ACCESS_TOKEN_TTL_SECONDS,
  AUTHORIZATION_CODE: 60, // 60 seconds
  ID_TOKEN: 15 * 60, // 15 minutes
  REFRESH_TOKEN: 7 * 24 * 60 * 60, // 7 days
  INTERACTION: 15 * 60, // 15 minutes
  SESSION: 7 * 24 * 60 * 60, // 7 days
  GRANT: 14 * 24 * 60 * 60, // 14 days
} as const;

// The sign-out page auto-submits with this one inline script; CSP allows it by hash only
const LOGOUT_SCRIPT = `
  var form = document.getElementById('op.logoutForm') || document.forms[0];
  if (form) { form.submit(); }
`;
export const LOGOUT_SCRIPT_CSP_HASH = `'sha256-${createHash('sha256').update(LOGOUT_SCRIPT).digest('base64')}'`;

const configuration: Configuration = {
  // 1. Storage Adapter (Redis)
  adapter: RedisAdapter,
  // Blueprint endpoints: POST /oauth/token and POST /oauth/revoke
  routes: {
    token: OAUTH_ROUTES.TOKEN,
    revocation: OAUTH_ROUTES.REVOCATION,
  },

  // 2. RS256 Signing Keystore
  jwks: {
    keys: keystore.getSigningKeys(),
  },

  // Stable Cookie Signing Key from Environment
  cookies: {
    keys: [env.AUTH_COOKIE_SECRET],
  },

  // 3. Registered OAuth Clients
  clients: [
    {
      client_id: env.AUTH_CLIENT_ID, // "netflix-web"
      redirect_uris: [env.AUTH_REDIRECT_URI], // "http://localhost:4200/callback"
      post_logout_redirect_uris: [
        env.AUTH_POST_LOGOUT_REDIRECT_URI,
        `${env.AUTH_POST_LOGOUT_REDIRECT_URI}/`,
      ],
      response_types: ['code'],
      grant_types: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_method: 'none', // Public client (SPA)
      id_token_signed_response_alg: 'RS256',
    },
  ],

  // 4. PKCE Enforcement (Strictly required for all clients)
  pkce: {
    required: () => true,
  },
  // Whitelist extra authorization parameters to preserve in interaction details
  extraParams: ['screen_hint'],

  // 5. Token Lifespans (Aligned with BLUEPRINT1.md)
  ttl: {
    AccessToken: OIDC_TOKEN_TTL_SECONDS.ACCESS_TOKEN,
    AuthorizationCode: OIDC_TOKEN_TTL_SECONDS.AUTHORIZATION_CODE,
    IdToken: OIDC_TOKEN_TTL_SECONDS.ID_TOKEN,
    RefreshToken: OIDC_TOKEN_TTL_SECONDS.REFRESH_TOKEN,
    Interaction: OIDC_TOKEN_TTL_SECONDS.INTERACTION,
    Session: OIDC_TOKEN_TTL_SECONDS.SESSION,
    Grant: OIDC_TOKEN_TTL_SECONDS.GRANT,
  },

  // 6. Custom Claims in Access Token & ID Token
  claims: {
    openid: ['sub'],
    email: ['email', 'email_verified'],
    profile: ['name', 'role', 'subscription'],
  },

  // 7. Find Account Method (Binds oidc-provider to our Mongoose UserRepository)
  findAccount: async (_ctx, id) => {
    const user = await userRepository.findById(id);
    if (!user) return undefined;

    return {
      accountId: user._id.toString(),
      claims: async () => ({
        sub: user._id.toString(),
        name: user.name,
        email: user.email,
        email_verified: user.isVerified,
        role: user.role,
        subscription: user.subscription,
      }),
    };
  },

  // 7b. Put user details inside the JWT, because a token for an API cannot call /me
  extraTokenClaims: async (_ctx, token) => {
    if (!('accountId' in token) || !token.accountId) return undefined;

    const user = await userRepository.findById(token.accountId);
    if (!user) return undefined;

    return {
      name: user.name,
      email: user.email,
      role: user.role,
      subscription: {
        plan: user.subscription.plan,
        status: user.subscription.status,
      },
    };
  },

  // 7c. Issue refresh tokens without requiring the offline_access scope
  issueRefreshToken: async (_ctx, client) => client.grantTypeAllowed('refresh_token'),

  // 8. Security & Feature Flags
  features: {
    resourceIndicators: {
      enabled: true,
      defaultResource: async () => API_RESOURCE.INDICATOR,
      useGrantedResource: async () => true,
      getResourceServerInfo: async () => ({
        scope: API_RESOURCE.SCOPE,
        audience: API_RESOURCE.INDICATOR,
        accessTokenFormat: 'jwt',
        accessTokenTTL: OIDC_TOKEN_TTL_SECONDS.ACCESS_TOKEN,
        jwt: { sign: { alg: 'RS256' } },
      }),
    },
    devInteractions: { enabled: false }, // Disable default dev UI in favor of custom EJS
    revocation: { enabled: true }, // Enable POST /oauth/revoke for logout
    rpInitiatedLogout: {
      enabled: true,
      logoutSource: (ctx, form) => {
        ctx.body = `<!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <title>Signing Out...</title>
            </head>
            <body style="background:#141414;color:#fff;font-family:sans-serif;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;">
              ${form.replace('</form>', '<input type="hidden" name="logout" value="yes" /></form>')}
              <div style="text-align:center;">
                <p style="font-size:18px;margin-bottom:12px;">Signing you out of Netflix...</p>
                <noscript>
                  <button type="submit" form="op.logoutForm" style="padding:10px 20px;background:#e50914;color:#fff;border:none;border-radius:4px;cursor:pointer;">
                    Click to finish signing out
                  </button>
                </noscript>
              </div>
              <script>${LOGOUT_SCRIPT}</script>
            </body>
          </html>`;
      },
    },
  },
};

// Instantiate the OpenID Connect Provider
export const oidcProvider = new Provider(env.AUTH_OIDC_ISSUER, configuration);

// Enable trust proxy (needed behind Express & reverse proxies)
oidcProvider.proxy = true;
