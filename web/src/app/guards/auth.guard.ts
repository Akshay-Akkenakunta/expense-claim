import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) return true;
  return router.createUrlTree(['/login']);
};

export const employeeGuard = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isEmployee()) return true;
  if (auth.isLoggedIn()) return router.createUrlTree(['/manager']);
  return router.createUrlTree(['/login']);
};

export const managerGuard = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isManager()) return true;
  if (auth.isLoggedIn()) return router.createUrlTree(['/my-claims']);
  return router.createUrlTree(['/login']);
};
