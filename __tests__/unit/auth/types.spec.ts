/**
 * Task 1: Auth types compilation test
 * RED: tests that types.ts exports correct shape
 */
import type { JWTPayload, User, Role, Permission, Session, RefreshTokenRecord } from '@/server/utils/auth/types'

describe('Auth Types', () => {
  it('Role type accepts valid values', () => {
    const technician: Role = 'technician'
    const supervisor: Role = 'supervisor'
    const admin: Role = 'admin'
    expect(technician).toBe('technician')
    expect(supervisor).toBe('supervisor')
    expect(admin).toBe('admin')
  })

  it('Permission type accepts valid values', () => {
    const p1: Permission = 'submit.ingreso'
    const p2: Permission = 'submit.control'
    const p3: Permission = 'submit.entrega'
    const p4: Permission = 'submit.cierre'
    const p5: Permission = 'view.admin'
    expect(p1).toBe('submit.ingreso')
    expect(p2).toBe('submit.control')
    expect(p3).toBe('submit.entrega')
    expect(p4).toBe('submit.cierre')
    expect(p5).toBe('view.admin')
  })

  it('JWTPayload has correct shape', () => {
    const payload: JWTPayload = {
      sub: 'user-123',
      email: 'test@example.com',
      role: 'technician',
      iat: 1000,
      exp: 2000,
    }
    expect(payload.sub).toBe('user-123')
    expect(payload.email).toBe('test@example.com')
    expect(payload.role).toBe('technician')
    expect(payload.iat).toBe(1000)
    expect(payload.exp).toBe(2000)
  })

  it('User type has correct shape', () => {
    const user: User = {
      id: 'user-1',
      email: 'user@example.com',
      name: 'Test User',
      role: 'admin',
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    expect(user.id).toBe('user-1')
    expect(user.email).toBe('user@example.com')
    expect(user.role).toBe('admin')
    expect(user.createdAt).toBeInstanceOf(Date)
  })

  it('Session type has correct shape', () => {
    const session: Session = {
      user: {
        id: 'user-1',
        email: 'user@example.com',
        name: 'Test User',
        role: 'technician',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    }
    expect(session.accessToken).toBe('access-token')
    expect(session.refreshToken).toBe('refresh-token')
  })

  it('RefreshTokenRecord type has correct shape', () => {
    const record: RefreshTokenRecord = {
      id: 'token-1',
      userId: 'user-1',
      tokenHash: 'hash-abc',
      expiresAt: new Date(),
      usedAt: null,
      createdAt: new Date(),
    }
    expect(record.id).toBe('token-1')
    expect(record.userId).toBe('user-1')
    expect(record.usedAt).toBeNull()
  })
})
