import { Routes } from '@angular/router';
import { guestGuard, authGuard } from '@core/auth';

export const routes: Routes = [
  {
    path: '',
    title: 'Netflix - Watch TV Shows Online, Watch Movies Online',
    loadComponent: () => import('@features/landing').then((m) => m.LandingComponent),
    canActivate: [guestGuard],
  },
  {
    path: 'callback',
    title: 'Netflix - Signing In...',
    loadComponent: () => import('@features/auth/callback').then((m) => m.CallbackComponent),
  },
  {
    path: 'browse',
    title: 'Home - Netflix',
    loadComponent: () => import('@features/browse').then((m) => m.BrowseComponent),
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
