/**
 * Task 10: rbacManager tests
 * RED: tests for RBAC permission logic
 */
import { checkFormPermission, canViewDashboard, canAccessAdmin, canEditUser, getRBACMatrix } from '@/server/utils/auth/rbacManager'
import type { User } from '@/server/utils/auth/types'

function makeUser(role: 'technician' | 'supervisor' | 'admin', id = 'user-1'): User {
  return { id, email: `${role}@test.com`, name: role, role, createdAt: new Date(), updatedAt: new Date() }
}

const technician = makeUser('technician', 'tech-1')
const supervisor = makeUser('supervisor', 'sup-1')
const admin = makeUser('admin', 'admin-1')

describe('rbacManager — canSubmitForm', () => {
  // Technician
  it('technician can submit ingreso', () => {
    expect(checkFormPermission(technician, 'ingreso')).toBe(true)
  })
  it('technician cannot submit control', () => {
    expect(checkFormPermission(technician, 'control')).toBe(false)
  })
  it('technician cannot submit entrega', () => {
    expect(checkFormPermission(technician, 'entrega')).toBe(false)
  })
  it('technician cannot submit cierre', () => {
    expect(checkFormPermission(technician, 'cierre')).toBe(false)
  })

  // Supervisor
  it('supervisor can submit ingreso', () => {
    expect(checkFormPermission(supervisor, 'ingreso')).toBe(true)
  })
  it('supervisor can submit control', () => {
    expect(checkFormPermission(supervisor, 'control')).toBe(true)
  })
  it('supervisor can submit entrega', () => {
    expect(checkFormPermission(supervisor, 'entrega')).toBe(true)
  })
  it('supervisor cannot submit cierre', () => {
    expect(checkFormPermission(supervisor, 'cierre')).toBe(false)
  })

  // Admin
  it('admin can submit ingreso', () => {
    expect(checkFormPermission(admin, 'ingreso')).toBe(true)
  })
  it('admin can submit control', () => {
    expect(checkFormPermission(admin, 'control')).toBe(true)
  })
  it('admin can submit entrega', () => {
    expect(checkFormPermission(admin, 'entrega')).toBe(true)
  })
  it('admin can submit cierre', () => {
    expect(checkFormPermission(admin, 'cierre')).toBe(true)
  })

  it('unknown form type returns false for technician', () => {
    expect(checkFormPermission(technician, 'unknown')).toBe(false)
  })
})

describe('rbacManager — canViewDashboard', () => {
  it('technician can view dashboard', () => {
    expect(canViewDashboard(technician)).toBe(true)
  })
  it('supervisor can view dashboard', () => {
    expect(canViewDashboard(supervisor)).toBe(true)
  })
  it('admin can view dashboard', () => {
    expect(canViewDashboard(admin)).toBe(true)
  })
})

describe('rbacManager — canAccessAdmin', () => {
  it('admin can access admin panel', () => {
    expect(canAccessAdmin(admin)).toBe(true)
  })
  it('supervisor cannot access admin panel', () => {
    expect(canAccessAdmin(supervisor)).toBe(false)
  })
  it('technician cannot access admin panel', () => {
    expect(canAccessAdmin(technician)).toBe(false)
  })
})

describe('rbacManager — canEditUser', () => {
  it('admin can edit any user', () => {
    expect(canEditUser(admin, 'tech-1')).toBe(true)
  })
  it('user can edit self', () => {
    expect(canEditUser(technician, 'tech-1')).toBe(true)
  })
  it('technician cannot edit another user', () => {
    expect(canEditUser(technician, 'sup-1')).toBe(false)
  })
  it('supervisor cannot edit another user', () => {
    expect(canEditUser(supervisor, 'tech-1')).toBe(false)
  })
})

describe('rbacManager — getRBACMatrix', () => {
  it('returns a matrix with ingreso, control, entrega, cierre keys', () => {
    const matrix = getRBACMatrix()
    expect(matrix).toHaveProperty('ingreso')
    expect(matrix).toHaveProperty('control')
    expect(matrix).toHaveProperty('entrega')
    expect(matrix).toHaveProperty('cierre')
  })
  it('ingreso.technician is true', () => {
    const matrix = getRBACMatrix()
    expect(matrix.ingreso.technician).toBe(true)
  })
  it('cierre.technician is false', () => {
    const matrix = getRBACMatrix()
    expect(matrix.cierre.technician).toBe(false)
  })
  it('cierre.admin is true', () => {
    const matrix = getRBACMatrix()
    expect(matrix.cierre.admin).toBe(true)
  })
})
