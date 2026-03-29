import { UserRole } from '../types/auth'

export const roleHierarchy: Record<UserRole, number> = {
  [UserRole.ADMIN]: 3,
  [UserRole.LIBRARIAN]: 2,
  [UserRole.MEMBER]: 1,
}

export const satisfiesRole = (
  userRole: UserRole,
  requiredRole: UserRole,
): boolean => {
  return roleHierarchy[userRole] >= roleHierarchy[requiredRole]
}

export const getDisplayRole = (role: UserRole): string => {
  switch (role) {
    case UserRole.ADMIN:
      return 'Administrator'
    case UserRole.LIBRARIAN:
      return 'Librarian'
    case UserRole.MEMBER:
    default:
      return 'Member'
  }
}
