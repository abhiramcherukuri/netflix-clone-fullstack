import { Injectable, inject } from '@angular/core';
import { OAuthService } from 'angular-oauth2-oidc';
import { authConfig } from './auth.config';
import { AuthSession, AuthUser, IdTokenClaims } from './auth.model';

const RETURN_URL_KEY = 'netflix_return_url';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly oauthService = inject(OAuthService);

  constructor() {
    this.oauthService.configure(authConfig);
  }

  async initSession(): Promise<AuthSession | null> {
    try {
      await this.oauthService.loadDiscoveryDocument();
      return await this.readSession();
    } catch {
      return null;
    }
  }

  initiateLogin(options?: {
    emailHint?: string;
    returnUrl?: string;
    screenHint?: 'login' | 'signup';
  }): void {
    if (options?.returnUrl) {
      sessionStorage.setItem(RETURN_URL_KEY, options.returnUrl);
    }
    const additionalParams: Record<string, string> = {
      prompt: 'login',
    };
    if (options?.emailHint) {
      additionalParams['login_hint'] = options.emailHint;
    }
    if (options?.screenHint) {
      additionalParams['screen_hint'] = options.screenHint;
    }
    this.oauthService.initCodeFlow(undefined, additionalParams);
  }

  /** Exchanges the authorization code. Navigation is left to the caller. */
  async handleCallback(): Promise<AuthSession | null> {
    try {
      await this.oauthService.loadDiscoveryDocument();
      await this.oauthService.tryLoginCodeFlow();
      return await this.readSession();
    } catch {
      return null;
    }
  }

  consumeReturnUrl(): string | null {
    const returnUrl = sessionStorage.getItem(RETURN_URL_KEY);
    sessionStorage.removeItem(RETURN_URL_KEY);
    return returnUrl;
  }

  async logout(): Promise<void> {
    const params = { client_id: authConfig.clientId! };
    try {
      await this.oauthService.revokeTokenAndLogout(params);
    } catch {
      // Revocation failed: still end the Auth Server session
      this.oauthService.logOut(params);
    }
  }

  private async readSession(): Promise<AuthSession | null> {
    if (!this.oauthService.hasValidAccessToken()) return null;

    // The ID token only carries `sub`; name, email, role and plan come from /userinfo
    await this.oauthService.loadUserProfile();

    const user = this.mapClaimsToUser();
    const token = this.oauthService.getAccessToken();
    return user && token ? { user, token } : null;
  }

  private mapClaimsToUser(): AuthUser | null {
    const claims = this.oauthService.getIdentityClaims() as IdTokenClaims;
    if (!claims) return null;

    return {
      id: claims.sub,
      name: claims.name || claims.email?.split('@')[0] || 'Netflix Member',
      email: claims.email || '',
      role: claims.role || 'user',
      subscription: claims.subscription,
    };
  }
}
