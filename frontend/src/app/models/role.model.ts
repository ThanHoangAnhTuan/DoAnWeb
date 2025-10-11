export type UserRole = 'admin' | 'staff' | 'customer';

export const ROLES = {
  ADMIN: 'admin' as UserRole,
  STAFF: 'staff' as UserRole,
  CUSTOMER: 'customer' as UserRole
} as const;

export interface RolePermissions {
  canAccessAdmin: boolean;
  canAccessStaff: boolean;
  canAccessCustomer: boolean;
}

export function getRolePermissions(role: UserRole): RolePermissions {
  switch (role) {
    case ROLES.ADMIN:
      return {
        canAccessAdmin: true,
        canAccessStaff: true,
        canAccessCustomer: true
      };
    case ROLES.STAFF:
      return {
        canAccessAdmin: false,
        canAccessStaff: true,
        canAccessCustomer: true
      };
    case ROLES.CUSTOMER:
      return {
        canAccessAdmin: false,
        canAccessStaff: false,
        canAccessCustomer: true
      };
    default:
      return {
        canAccessAdmin: false,
        canAccessStaff: false,
        canAccessCustomer: true
      };
  }
}
