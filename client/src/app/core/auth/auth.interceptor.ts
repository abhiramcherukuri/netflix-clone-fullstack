import { HttpErrorResponse, HttpInterceptorFn, HttpXsrfTokenExtractor } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { CSRF_HEADER } from '@constants/auth.constants';
import { AuthService } from './auth.service';
import { AuthStore } from './auth.store';

/** On a 401 from the API, refreshes the session once and repeats the request. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);

  const authService = inject(AuthService);
  const authStore = inject(AuthStore);
  const xsrf = inject(HttpXsrfTokenExtractor);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }

      // Without an XSRF cookie there is no session to refresh
      const refresh =
        xsrf.getToken() !== null ? authService.refreshSession() : Promise.resolve(false);

      return from(refresh).pipe(
        switchMap((isRefreshed) => {
          if (!isRefreshed) {
            authStore.expireSession();
            return throwError(() => error);
          }

          // Refreshing changes the XSRF cookie, so a header already set is now stale
          const token = xsrf.getToken();
          const retry =
            token && req.headers.has(CSRF_HEADER)
              ? req.clone({ headers: req.headers.set(CSRF_HEADER, token) })
              : req;
          return next(retry);
        }),
      );
    }),
  );
};
