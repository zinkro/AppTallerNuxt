/**
 * Auth Guard composable — page-level auth/role checks
 */
import { useAuthStore } from '@/composables/useAuthStore'
import type { Role, Permission } from '@/server/utils/auth/types'
import { hasPermission } from '@/server/utils/auth/rbacManager'

const ROLE_RANK: Record<Role, number> = {
  technician: 1,
  supervisor: 2,
  admin: 3,
}

interface AuthStoreSlice {
  isAuthenticated: boolean
  currentRole: Role | null
  user: { id: string; role: Role } | null
}

export function useAuthGuard(storeOverride?: AuthStoreSlice) {
  const auth: AuthStoreSlice = storeOverride ?? useAuthStore()

  function requireAuth(): void {
    if (!auth.isAuthenticated) {
      navigateTo('/login')
    }
  }

  function requireRole(minRole: Role): void {
    if (!auth.isAuthenticated || !auth.currentRole) {
      navigateTo('/login')
      return
    }
    const userRank = ROLE_RANK[auth.currentRole] ?? 0
    const required = ROLE_RANK[minRole] ?? 0
    if (userRank < required) {
      navigateTo('/403')
    }
  }

  function requirePermission(permission: Permission): void {
    if (!auth.isAuthenticated || !auth.user) {
      navigateTo('/login')
      return
    }
    // Build a minimal User object for the permission check
    const userObj = auth.user
    if (!hasPermission(userObj, permission)) {
      navigateTo('/403')
    }
  }

  return { requireAuth, requireRole, requirePermission }
}
