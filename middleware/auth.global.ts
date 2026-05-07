/**
 * Auth Global Middleware — client-side route guard
 * Redirects unauthenticated users away from protected routes
 */
import { useAuthStore } from '@/composables/useAuthStore'

const PUBLIC_ROUTES = ['/', '/auth/login', '/auth/register']

const PROTECTED_PREFIXES = [
  '/ingreso',
  '/control',
  '/entrega',
  '/cierre',
  '/dashboard',
  '/admin',
  '/auth/profile',
]

export function isPublicRoute(path: string): boolean {
  return PUBLIC_ROUTES.includes(path)
}

export function isProtectedRoute(path: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(prefix + '/')
  )
}

export default defineNuxtRouteMiddleware((to) => {
  // Auth is DISABLED by default - only enable with explicit flag
  if (process.env.NUXT_PUBLIC_ENABLE_AUTH !== 'true') {
    // Set a temp user for development
    const auth = useAuthStore()
    if (!auth.user) {
      auth.setDevUser({ id: 'dev-user', email: 'dev@local', role: 'technician' })
    }
    return
  }

  if (!isProtectedRoute(to.path)) return

  const auth = useAuthStore()
  if (!auth.isAuthenticated) {
    return navigateTo('/auth/login')
  }
})
