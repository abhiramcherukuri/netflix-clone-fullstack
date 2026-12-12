import { Injectable, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { AuthUser } from './auth.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class AuthStore {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  // Private Writable State Signals
  private readonly _user = signal<AuthUser | null>(null);
  private readonly _isLoading = signal<boolean>(true);
  private readonly _isInitialized = signal<boolean>(false);

  // Public Readonly State Signals
  readonly user = this._user.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly isInitialized = this._isInitialized.asReadonly();

  // Derived Computed Signals
  readonly isLoggedIn = computed(() => this._user() !== null);
  readonly userName = computed(() => this._user()?.name ?? '');
  readonly userEmail = computed(() => this._user()?.email ?? '');
  readonly userRole = computed(() => this._user()?.role ?? 'user');

  // App bootstrap and route guards share one in-flight initialization
  private initPromise: Promise<boolean> | null = null;

  // Facade Action Methods
  initSession(): Promise<boolean> {
    this.initPromise ??= this.restoreSession();
    return this.initPromise;
  }

  login(options?: {
    emailHint?: string;
    returnUrl?: string;
    screenHint?: 'login' | 'signup';
  }): void {
    void this.authService.initiateLogin(options);
  }

  async handleCallback(): Promise<void> {
    // Let the bootstrap initialization finish so it cannot overwrite the new session
    await this.initSession();

    this._isLoading.set(true);
    this.applyUser(await this.authService.handleCallback());

    // Navigate only after state is set, otherwise authGuard sends the user back to login
    const returnUrl = this.authService.consumeReturnUrl();
    await this.router.navigateByUrl(this.isLoggedIn() ? returnUrl || '/browse' : '/');
  }

  async logout(): Promise<void> {
    await this.authService.logout();
    this.applyUser(null);
  }

  /** The session ended while signed in: forget the user and sign in again. */
  expireSession(): void {
    // Also stops several failing requests from each starting a sign-in
    if (!this.isLoggedIn()) return;

    const returnUrl = this.router.url;
    this.applyUser(null);
    this.login({ returnUrl });
  }

  private async restoreSession(): Promise<boolean> {
    this.applyUser(await this.authService.getUser());
    return this.isLoggedIn();
  }

  private applyUser(user: AuthUser | null): void {
    this._user.set(user);
    this._isLoading.set(false);
    this._isInitialized.set(true);
  }
}
