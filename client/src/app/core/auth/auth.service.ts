import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { authConfig } from './auth.config';
import { AuthUser } from './auth.model';
import { codeChallenge, randomString } from './pkce';

const RETURN_URL_KEY = 'netflix_return_url';
const VERIFIER_KEY = 'netflix_pkce_verifier';
const STATE_KEY = 'netflix_oauth_state';
const REFRESH_LOCK = 'netflix-auth-refresh';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private refreshInFlight: Promise<boolean> | null = null;

  async getUser(): Promise<AuthUser | null> {
    try {
      const response = await firstValueFrom(this.http.get<{ data: AuthUser }>('/api/v1/auth/me'));
      return response.data;
    } catch {
      return null;
    }
  }

  async initiateLogin(options?: {
    emailHint?: string;
    returnUrl?: string;
    screenHint?: 'login' | 'signup';
  }): Promise<void> {
    if (options?.returnUrl) {
      sessionStorage.setItem(RETURN_URL_KEY, options.returnUrl);
    }

    const verifier = randomString();
    const state = randomString();
    sessionStorage.setItem(VERIFIER_KEY, verifier);
    sessionStorage.setItem(STATE_KEY, state);

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: authConfig.clientId,
      redirect_uri: authConfig.redirectUri,
      scope: authConfig.scope,
      state,
      code_challenge: await codeChallenge(verifier),
      code_challenge_method: 'S256',
      prompt: 'login',
    });
    if (options?.emailHint) params.set('login_hint', options.emailHint);
    if (options?.screenHint) params.set('screen_hint', options.screenHint);

    window.location.assign(`${authConfig.issuer}/auth?${params}`);
  }

  /** Exchanges the authorization code. The server answers by setting the cookies. */
  async handleCallback(): Promise<AuthUser | null> {
    const query = new URLSearchParams(window.location.search);
    const code = query.get('code');
    const state = query.get('state');
    const expectedState = sessionStorage.getItem(STATE_KEY);
    const verifier = sessionStorage.getItem(VERIFIER_KEY);
    sessionStorage.removeItem(STATE_KEY);
    sessionStorage.removeItem(VERIFIER_KEY);

    // A state we did not create means this sign-in was not started here
    if (!code || !verifier || !state || state !== expectedState) return null;

    const isExchanged = await this.requestToken({
      grant_type: 'authorization_code',
      code,
      redirect_uri: authConfig.redirectUri,
      code_verifier: verifier,
    });
    return isExchanged ? this.getUser() : null;
  }

  /** One refresh at a time, also across tabs: a reused refresh token ends the session. */
  refreshSession(): Promise<boolean> {
    this.refreshInFlight ??= navigator.locks
      .request(REFRESH_LOCK, () => this.requestToken({ grant_type: 'refresh_token' }))
      .finally(() => (this.refreshInFlight = null));
    return this.refreshInFlight;
  }

  consumeReturnUrl(): string | null {
    const returnUrl = sessionStorage.getItem(RETURN_URL_KEY);
    sessionStorage.removeItem(RETURN_URL_KEY);
    return returnUrl;
  }

  async logout(): Promise<void> {
    const body = new HttpParams().set('client_id', authConfig.clientId);
    try {
      await firstValueFrom(this.http.post('/oauth/revoke', body));
    } catch {
      // Revocation failed: still end the Auth Server session
    }

    const params = new URLSearchParams({
      client_id: authConfig.clientId,
      post_logout_redirect_uri: authConfig.postLogoutRedirectUri,
    });
    window.location.assign(`${authConfig.issuer}/session/end?${params}`);
  }

  private async requestToken(grant: Record<string, string>): Promise<boolean> {
    const body = new HttpParams({ fromObject: { ...grant, client_id: authConfig.clientId } });
    try {
      await firstValueFrom(this.http.post('/oauth/token', body));
      return true;
    } catch {
      return false;
    }
  }
}
