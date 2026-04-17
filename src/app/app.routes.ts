import { Routes } from '@angular/router';

export const routes: Routes = [

  // Login Seite (Startseite)
  {
    path: '',
    loadComponent: () =>
      import('./login/login').then(m => m.Login)
  },

  // Dashboard (nach Login)
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./user-dashboard/user-dashboard')
        .then(m => m.UserDashboard)
  },

  // Fallback (wenn Route nicht existiert)
  {
    path: '**',
    redirectTo: ''
  }
];