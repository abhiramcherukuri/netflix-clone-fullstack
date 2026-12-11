import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from './auth.config';
import { AuthStore } from './auth.store';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Never leak the token or cookies to other origins
  if (!req.url.startsWith(`${API_BASE_URL}/`)) {
    return next(req);
  }

  const authStore = inject(AuthStore);
  const token = authStore.accessToken();

  let headers = req.headers;
  if (token && !req.headers.has('Authorization')) {
    headers = headers.set('Authorization', `Bearer ${token}`);
  }

  const clonedReq = req.clone({
    headers,
    withCredentials: true,
  });

  return next(clonedReq);
};
