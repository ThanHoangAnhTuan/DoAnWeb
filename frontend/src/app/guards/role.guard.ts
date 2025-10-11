import { inject } from '@angular/core';
import { Router, CanActivateFn, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';
import { UserRole } from '../models/role.model';

/**
 * Role guard to protect routes based on user roles
 * Requires authentication and specific role permissions
 *
 * Usage in routes:
 * {
 *   path: 'admin',
 *   canActivate: [authGuard, roleGuard],
 *   data: { roles: ['admin'] }
 * }
 */
export const roleGuard: CanActivateFn = async (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Wait for auth service to finish initializing
  await authService.waitForInitialization();

  const isAuthenticated = authService.isAuthenticated();
  const userRole = authService.userRole();
  const requiredRoles = route.data['roles'] as UserRole[] | undefined;

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    void router.navigate(['/login']);
    return false;
  }

  // If no user role or no required roles specified, deny access
  if (!userRole || !requiredRoles || requiredRoles.length === 0) {
    void router.navigate(['/home']);
    return false;
  }

  // Check if user has one of the required roles
  const hasRequiredRole = requiredRoles.includes(userRole);

  if (!hasRequiredRole) {
    // Redirect to home page if user doesn't have required role
    void router.navigate(['/home']);
    return false;
  }

  return true;
};

/**
 * Helper function to create a role guard with specific roles
 *
 * Usage:
 * {
 *   path: 'admin',
 *   canActivate: [authGuard, createRoleGuard(['admin'])]
 * }
 */
export function createRoleGuard(allowedRoles: UserRole[]): CanActivateFn {
  return async (_route: ActivatedRouteSnapshot) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    // Wait for auth service to finish initializing
    await authService.waitForInitialization();

    const isAuthenticated = authService.isAuthenticated();
    const userRole = authService.userRole();

    if (!isAuthenticated) {
      void router.navigate(['/login']);
      return false;
    }

    if (!userRole) {
      void router.navigate(['/home']);
      return false;
    }

    const hasRequiredRole = allowedRoles.includes(userRole);

    if (!hasRequiredRole) {
      void router.navigate(['/home']);
      return false;
    }

    return true;
  };
}
