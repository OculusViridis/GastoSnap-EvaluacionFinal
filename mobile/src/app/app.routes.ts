import type { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'registro',
    loadComponent: () =>
      import('./pages/registro/registro.page').then((m) => m.RegistroPage),
  },
  {
    path: 'gastos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/gastos/gastos.page').then((m) => m.GastosPage),
  },
  {
    path: 'nuevo-gasto',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/nuevo-gasto/nuevo-gasto.page').then(
        (m) => m.NuevoGastoPage
      ),
  },
  {
    path: '',
    redirectTo: 'gastos',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'gastos',
  },
];
