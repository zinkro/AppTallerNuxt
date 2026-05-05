/**
 * Task 13: useAuthGuard tests
 * RED: Auth/role guards for pages
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthGuard } from '@/composables/useAuthGuard'

const mockNavigateTo = vi.fn()
vi.stubGlobal('navigateTo', mockNavigateTo)

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

function makeAuth(role: 'technician' | 'supervisor' | 'admin' | null) {
  if (!role) {
    return { isAuthenticated: false, currentRole: null, user: null }
  }
  return { isAuthenticated: true, currentRole: role, user: { id: 'u1', role } }
}

describe('useAuthGuard — requireAuth', () => {
  it('does not navigate when user is authenticated', () => {
    const { requireAuth } = useAuthGuard(makeAuth('technician'))
    requireAuth()
    expect(mockNavigateTo).not.toHaveBeenCalled()
  })

  it('navigates to /login when user is not authenticated', () => {
    const { requireAuth } = useAuthGuard(makeAuth(null))
    requireAuth()
    expect(mockNavigateTo).toHaveBeenCalledWith('/login')
  })
})

describe('useAuthGuard — requireRole', () => {
  it('does not navigate when user has sufficient role (admin requires admin)', () => {
    const { requireRole } = useAuthGuard(makeAuth('admin'))
    requireRole('admin')
    expect(mockNavigateTo).not.toHaveBeenCalled()
  })

  it('navigates to /403 when technician requires supervisor', () => {
    const { requireRole } = useAuthGuard(makeAuth('technician'))
    requireRole('supervisor')
    expect(mockNavigateTo).toHaveBeenCalledWith('/403')
  })

  it('admin passes requireRole(supervisor)', () => {
    const { requireRole } = useAuthGuard(makeAuth('admin'))
    requireRole('supervisor')
    expect(mockNavigateTo).not.toHaveBeenCalled()
  })

  it('supervisor passes requireRole(technician)', () => {
    const { requireRole } = useAuthGuard(makeAuth('supervisor'))
    requireRole('technician')
    expect(mockNavigateTo).not.toHaveBeenCalled()
  })
})

describe('useAuthGuard — requirePermission', () => {
  it('does not navigate when admin has submit.cierre permission', () => {
    const { requirePermission } = useAuthGuard(makeAuth('admin'))
    requirePermission('submit.cierre')
    expect(mockNavigateTo).not.toHaveBeenCalled()
  })

  it('navigates to /403 when technician lacks submit.cierre permission', () => {
    const { requirePermission } = useAuthGuard(makeAuth('technician'))
    requirePermission('submit.cierre')
    expect(mockNavigateTo).toHaveBeenCalledWith('/403')
  })

  it('navigates to /login when unauthenticated tries requirePermission', () => {
    const { requirePermission } = useAuthGuard(makeAuth(null))
    requirePermission('submit.ingreso')
    expect(mockNavigateTo).toHaveBeenCalledWith('/login')
  })

  it('supervisor can access submit.ingreso', () => {
    const { requirePermission } = useAuthGuard(makeAuth('supervisor'))
    requirePermission('submit.ingreso')
    expect(mockNavigateTo).not.toHaveBeenCalled()
  })

  it('technician can access submit.ingreso', () => {
    const { requirePermission } = useAuthGuard(makeAuth('technician'))
    requirePermission('submit.ingreso')
    expect(mockNavigateTo).not.toHaveBeenCalled()
  })
})
