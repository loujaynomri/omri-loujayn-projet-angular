import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

// 1) Adds "Authorization: Bearer <token>" to every call to our API when someone is logged in.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token;
  if (token && req.url.startsWith('/api')) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};

// 2) One place to handle common API errors, so pages do not repeat the same code.
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toasts = inject(ToastService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const silent = req.url.startsWith('/api/auth/login') || req.url.startsWith('/api/auth/register') || req.url === '/api/auth/me';
      if (err.status === 401 && !silent && auth.token) {
        auth.clearSession();
        toasts.show('Your session has expired. Please log in again.');
        router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      } else if (err.status === 0) {
        toasts.show('Cannot reach the server. Is the API running?', 'error');
      } else if (err.status >= 500) {
        toasts.show('Something went wrong on the server. Please try again.', 'error');
      }
      return throwError(() => err);
    }),
  );
};
