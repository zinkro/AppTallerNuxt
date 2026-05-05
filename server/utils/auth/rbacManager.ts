/**
 * RBAC Manager — permission logic for roles
 */
import type { User, PermissionMatrix, Permission, Role } from './types'

const RBAC_MATRIX: PermissionMatrix = {
  ingreso: { technician: true, supervisor: true, admin: true },
  control: { technician: false, supervisor: true, admin: true },
  entrega: { technician: false, supervisor: true, admin: true },
  cierre: { technician: false, supervisor: false, admin: true },
}

export function checkFormPermission(user: User, formType: string): boolean {
  const entry = RBAC_MATRIX[formType]
  if (!entry) return false
  return entry[user.role] ?? false
}

export function canViewDashboard(_user: User): boolean {
  return true
}

export function canAccessAdmin(user: User): boolean {
  return user.role === 'admin'
}

export function canEditUser(actor: User, targetId: string): boolean {
  return actor.role === 'admin' || actor.id === targetId
}

export function getRBACMatrix(): PermissionMatrix {
  return { ...RBAC_MATRIX }
}

// Permission → role-based check
export function hasPermission(user: { role: Role }, permission: Permission): boolean {
  switch (permission) {
    case 'submit.ingreso':
      return checkFormPermission(user as User, 'ingreso')
    case 'submit.control':
      return checkFormPermission(user as User, 'control')
    case 'submit.entrega':
      return checkFormPermission(user as User, 'entrega')
    case 'submit.cierre':
      return checkFormPermission(user as User, 'cierre')
    case 'view.admin':
      return canAccessAdmin(user as User)
    case 'view.dashboard':
      return canViewDashboard(user as User)
    case 'manage.users':
      return user.role === 'admin'
    default:
      return false
  }
}
