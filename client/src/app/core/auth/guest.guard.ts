import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthStore } from './auth.store';

export const guestGuard: CanActivateFn = async () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (!authStore.isInitialized()) {
    await authStore.initSession();
  }

  // If already authenticated, forward straight to browse
  if (authStore.isLoggedIn()) {
    return router.createUrlTree(['/browse']);
  }

  return true;
};
