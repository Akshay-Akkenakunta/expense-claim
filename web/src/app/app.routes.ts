import { Routes } from '@angular/router';
import { authGuard, employeeGuard, managerGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./components/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'my-claims',
    loadComponent: () => import('./components/my-claims/my-claims.component').then(m => m.MyClaimsComponent),
    canActivate: [employeeGuard]
  },
  {
    path: 'claims/new',
    loadComponent: () => import('./components/claim-editor/claim-editor.component').then(m => m.ClaimEditorComponent),
    canActivate: [employeeGuard]
  },
  {
    path: 'claims/:id/edit',
    loadComponent: () => import('./components/claim-editor/claim-editor.component').then(m => m.ClaimEditorComponent),
    canActivate: [employeeGuard]
  },
  {
    path: 'claims/:id',
    loadComponent: () => import('./components/claim-detail/claim-detail.component').then(m => m.ClaimDetailComponent),
    canActivate: [authGuard]
  },
  {
    path: 'manager',
    loadComponent: () => import('./components/manager-queue/manager-queue.component').then(m => m.ManagerQueueComponent),
    canActivate: [managerGuard]
  },
  { path: '**', redirectTo: '/login' }
];
