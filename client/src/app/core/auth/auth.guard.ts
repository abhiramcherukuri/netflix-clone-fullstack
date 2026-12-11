import { inject } from '@angular/core';
import {
  type CanActivateFn,
  type ActivatedRouteSnapshot,
  type RouterStateSnapshot,
} from '@angular/router';
import { AuthStore } from './auth.store';

export const authGuard: CanActivateFn = async (
  _route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot,
) => {
  const authStore = inject(AuthStore);

  if (!authStore.isInitialized()) {
    await authStore.initSession();
  }

  if (authStore.isLoggedIn()) {
    return true;
  }

  // Preserve intended destination and redirect to login
  authStore.login({ returnUrl: state.url });
  return false;
};
