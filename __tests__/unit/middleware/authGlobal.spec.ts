/**
 * Task 26: middleware/auth.global.ts tests
 */
import { describe, it, expect, vi } from 'vitest'

import { isProtectedRoute, isPublicRoute } from '@/middleware/auth.global'

// Stub Nuxt auto-imports before importing the module
vi.stubGlobal('defineNuxtRouteMiddleware', (fn: unknown) => fn)
vi.stubGlobal('navigateTo', vi.fn())

vi.mock('@/composables/useAuthStore', () => ({
  useAuthStore: () => ({ isAuthenticated: false }),
}))

describe('auth.global middleware — route classification', () => {
  describe('isPublicRoute', () => {
    it('/ is public', () => {
      expect(isPublicRoute('/')).toBe(true)
    })

    it('/auth/login is public', () => {
      expect(isPublicRoute('/auth/login')).toBe(true)
    })

    it('/auth/register is public', () => {
      expect(isPublicRoute('/auth/register')).toBe(true)
    })
  })

  describe('isProtectedRoute', () => {
    it('/ingreso is protected', () => {
      expect(isProtectedRoute('/ingreso')).toBe(true)
    })

    it('/control is protected', () => {
      expect(isProtectedRoute('/control')).toBe(true)
    })

    it('/entrega is protected', () => {
      expect(isProtectedRoute('/entrega')).toBe(true)
    })

    it('/cierre is protected', () => {
      expect(isProtectedRoute('/cierre')).toBe(true)
    })

    it('/dashboard is protected', () => {
      expect(isProtectedRoute('/dashboard')).toBe(true)
    })

    it('/admin/users is protected', () => {
      expect(isProtectedRoute('/admin/users')).toBe(true)
    })

    it('/auth/profile is protected', () => {
      expect(isProtectedRoute('/auth/profile')).toBe(true)
    })
  })
})
