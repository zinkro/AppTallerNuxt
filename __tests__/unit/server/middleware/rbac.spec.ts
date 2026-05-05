/**
 * Task 9: server/middleware/rbac.ts tests
 * RED: RBAC enforcement middleware
 */
import { describe, it, expect } from 'vitest'
import { checkRBAC } from '@/server/middleware/rbac'
import type { User } from '@/server/utils/auth/types'

function makeUser(role: 'technician' | 'supervisor' | 'admin', id = 'u1'): User {
  return { id, email: `${role}@t.com`, name: role, role, createdAt: new Date(), updatedAt: new Date() }
}

function makeEvent(path: string, user?: User) {
  return {
    context: { user },
    node: { req: { url: path } },
    path,
  } as unknown as Parameters<typeof checkRBAC>[0]
}

describe('checkRBAC — ingreso routes', () => {
  it('technician is allowed on /api/sbo9/ingreso/new', () => {
    const event = makeEvent('/api/sbo9/ingreso/new', makeUser('technician'))
    const result = checkRBAC(event)
    expect(result).toBeNull()
  })

  it('supervisor is allowed on /api/sbo9/ingreso/new', () => {
    const event = makeEvent('/api/sbo9/ingreso/new', makeUser('supervisor'))
    const result = checkRBAC(event)
    expect(result).toBeNull()
  })

  it('admin is allowed on /api/sbo9/ingreso/new', () => {
    const event = makeEvent('/api/sbo9/ingreso/new', makeUser('admin'))
    const result = checkRBAC(event)
    expect(result).toBeNull()
  })

  it('unauthenticated user is blocked on /api/sbo9/ingreso/new', () => {
    const event = makeEvent('/api/sbo9/ingreso/new', undefined)
    const result = checkRBAC(event)
    expect(result).not.toBeNull()
    expect(result?.statusCode).toBe(403)
  })
})

describe('checkRBAC — control routes', () => {
  it('supervisor is allowed on /api/sbo9/control/list', () => {
    const event = makeEvent('/api/sbo9/control/list', makeUser('supervisor'))
    const result = checkRBAC(event)
    expect(result).toBeNull()
  })

  it('admin is allowed on /api/sbo9/control/list', () => {
    const event = makeEvent('/api/sbo9/control/list', makeUser('admin'))
    const result = checkRBAC(event)
    expect(result).toBeNull()
  })

  it('technician is blocked on /api/sbo9/control/list (403)', () => {
    const event = makeEvent('/api/sbo9/control/list', makeUser('technician'))
    const result = checkRBAC(event)
    expect(result?.statusCode).toBe(403)
    expect(result?.body.error).toBe('Insufficient permissions')
  })
})

describe('checkRBAC — entrega routes', () => {
  it('supervisor is allowed on /api/sbo9/entrega/submit', () => {
    const event = makeEvent('/api/sbo9/entrega/submit', makeUser('supervisor'))
    expect(checkRBAC(event)).toBeNull()
  })

  it('technician is blocked on /api/sbo9/entrega/submit', () => {
    const result = checkRBAC(makeEvent('/api/sbo9/entrega/submit', makeUser('technician')))
    expect(result?.statusCode).toBe(403)
  })
})

describe('checkRBAC — cierre routes', () => {
  it('admin is allowed on /api/sbo9/cierre/close', () => {
    expect(checkRBAC(makeEvent('/api/sbo9/cierre/close', makeUser('admin')))).toBeNull()
  })

  it('supervisor is blocked on /api/sbo9/cierre/close', () => {
    const result = checkRBAC(makeEvent('/api/sbo9/cierre/close', makeUser('supervisor')))
    expect(result?.statusCode).toBe(403)
  })

  it('technician is blocked on /api/sbo9/cierre/close', () => {
    const result = checkRBAC(makeEvent('/api/sbo9/cierre/close', makeUser('technician')))
    expect(result?.statusCode).toBe(403)
  })
})

describe('checkRBAC — admin routes', () => {
  it('admin is allowed on /api/admin/users', () => {
    expect(checkRBAC(makeEvent('/api/admin/users', makeUser('admin')))).toBeNull()
  })

  it('supervisor is blocked on /api/admin/users', () => {
    const result = checkRBAC(makeEvent('/api/admin/users', makeUser('supervisor')))
    expect(result?.statusCode).toBe(403)
  })

  it('technician is blocked on /api/admin/users', () => {
    const result = checkRBAC(makeEvent('/api/admin/users', makeUser('technician')))
    expect(result?.statusCode).toBe(403)
  })
})

describe('checkRBAC — users routes', () => {
  it('technician is allowed on /api/users/profile (requires auth)', () => {
    expect(checkRBAC(makeEvent('/api/users/profile', makeUser('technician')))).toBeNull()
  })

  it('unauthenticated is blocked on /api/users/profile', () => {
    const result = checkRBAC(makeEvent('/api/users/profile', undefined))
    expect(result?.statusCode).toBe(403)
  })
})

describe('checkRBAC — public / unprotected routes', () => {
  it('returns null for /api/auth/login (not protected)', () => {
    expect(checkRBAC(makeEvent('/api/auth/login', undefined))).toBeNull()
  })

  it('returns null for /api/health', () => {
    expect(checkRBAC(makeEvent('/api/health', undefined))).toBeNull()
  })
})
