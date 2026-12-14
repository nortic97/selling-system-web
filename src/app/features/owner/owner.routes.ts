import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';

export const ownerRoutes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
    title: 'Selling System POS | Acceso Propietario',
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register').then((m) => m.Register),
    title: 'Selling System POS | Registro de Usuario',
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
    canActivate: [authGuard],
    title: 'Selling System B2B | Panel Propietario',
  },
  {
    path: 'create-store',
    loadComponent: () => import('./pages/create-store/create-store').then((m) => m.CreateStore),
    canActivate: [authGuard],
    title: 'Selling System B2B | Crear Tienda',
  },
  {
    path: 'create-branch',
    loadComponent: () => import('./pages/create-branch/create-branch').then((m) => m.CreateBranch),
    canActivate: [authGuard],
    title: 'Selling System B2B | Crear Sucursal',
  },
  {
    path: 'create-employee',
    loadComponent: () => import('./pages/create-employee/create-employee').then((m) => m.CreateEmployee),
    canActivate: [authGuard],
    title: 'Selling System B2B | Crear Empleado',
  },
  {
    path: 'employees',
    loadComponent: () => import('./pages/employees/employees').then((m) => m.Employees),
    canActivate: [authGuard],
    title: 'Selling System B2B | Empleados',
  },
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
];
