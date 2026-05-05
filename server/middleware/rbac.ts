/**
 * RBAC Middleware — enforce route-based permissions
 */
import type { Role, User, RouteAccess } from '../utils/auth/types'

const ROLE_RANK: Record<Role, number> = {
  technician: 1,
  supervisor: 2,
  admin: 3,
}

function roleRank(role: Role): number {
  return ROLE_RANK[role] ?? 0
}

const ROUTE_RULES: RouteAccess[] = [
  { pattern: /^\/api\/sbo9\/ingreso(\/|$)/, allowedRoles: ['technician', 'supervisor', 'admin'] },
  { pattern: /^\/api\/sbo9\/control(\/|$)/, allowedRoles: ['supervisor', 'admin'] },
  { pattern: /^\/api\/sbo9\/entrega(\/|$)/, allowedRoles: ['supervisor', 'admin'] },
  { pattern: /^\/api\/sbo9\/cierre(\/|$)/, allowedRoles: ['admin'] },
  { pattern: /^\/api\/admin(\/|$)/, allowedRoles: ['admin'] },
  { pattern: /^\/api\/users(\/|$)/, allowedRoles: ['technician', 'supervisor', 'admin'] },
]

export interface RBACResult {
  statusCode: 403
  body: { error: string }
}

export function checkRBAC(event: { context: { user?: User }; path?: string; node?: { req: { url?: string } } }): RBACResult | null {
  const path = (event as { path?: string }).path || event.node?.req?.url || ''
  const rule = ROUTE_RULES.find((r) => r.pattern.test(path))

  if (!rule) return null // not a protected route

  const user = event.context.user as User | undefined
  if (!user) {
    return { statusCode: 403, body: { error: 'Insufficient permissions' } }
  }

  const allowed = rule.allowedRoles.some((r) => roleRank(user.role) >= roleRank(r))
  if (!allowed) {
    return { statusCode: 403, body: { error: 'Insufficient permissions' } }
  }

  return null
}

export default defineEventHandler((event) => {
  const result = checkRBAC(event as Parameters<typeof checkRBAC>[0])
  if (result) {
    setResponseStatus(event, result.statusCode)
    return result.body
  }
})
