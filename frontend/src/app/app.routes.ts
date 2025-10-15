import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full'
  },
  {
    path: 'home',
    loadComponent: () => import('./pages/home/home').then(m => m.Home)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then(m => m.Login)
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register').then(m => m.Register)
  },
  {
    path: 'auth/callback',
    loadComponent: () => import('./pages/auth-callback/auth-callback').then(m => m.AuthCallback)
  },
  {
    path: 'cart',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/cart/cart').then(m => m.Cart)
  },
  {
    path: 'checkout',
    loadComponent: () => import('./pages/checkout/checkout').then(m => m.Checkout)
  },
  {
    path: 'order-success',
    loadComponent: () => import('./pages/order-success/order-success').then(m => m.OrderSuccess)
  },
  {
    path: 'order-history',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/order-history/order-history').then(m => m.OrderHistory)
  },
  {
    path: 'staff',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['admin', 'staff'] },
    loadComponent: () => import('./pages/staff/staff').then(m => m.Staff),
    children: [
      {
        path: '',
        redirectTo: 'products',
        pathMatch: 'full'
      },
      {
        path: 'orders',
        loadComponent: () => import('./pages/orders/orders').then(m => m.Orders)
      },
      {
        path: 'products',
        loadComponent: () => import('./pages/products/products').then(m => m.Products)
      },
      {
        path: 'categories',
        loadComponent: () => import('./pages/categories/categories').then(m => m.Categories)
      }
    ]
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['admin'] },
    loadComponent: () => import('./pages/admin/admin').then(m => m.Admin),
    children: [
      {
        path: '',
        redirectTo: 'products',
        pathMatch: 'full'
      },
      {
        path: 'products',
        loadComponent: () => import('./pages/products/products').then(m => m.Products)
      },
      {
        path: 'categories',
        loadComponent: () => import('./pages/categories/categories').then(m => m.Categories)
      },
      {
        path: 'staff',
        loadComponent: () => import('./pages/admin/staff/staff').then(m => m.Staff)
      },
      {
        path: 'orders',
        loadComponent: () => import('./pages/orders/orders').then(m => m.Orders)
      },
    ]
  },
  {
    path: '**',
    redirectTo: '/home'
  }
];
