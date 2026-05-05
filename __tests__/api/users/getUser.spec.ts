/**
 * Task 18: users/[id].get.ts tests
 */
import { describe, it, expect, vi } from 'vitest'
import { handleGetUser, type GetUserDeps } from '@/server/api/users/[id].get'
import type { User } from '@/server/utils/auth/types'

function makeUser(id = 'u1', role: User['role'] = 'technician'): User {
  return { id, email: `${id}@test.com`, name: 'Test', role, createdAt: new Date(), updatedAt: new Date() }
}

function makeEvent(paramId: string, ctxUser?: { id: string; role: string }) {
  return {
    context: { user: ctxUser, params: { id: paramId } },
    node: { req: { headers: {} } },
  }
}

type _FakeEvent = ReturnType<typeof makeEvent>

function makeDeps(user: User | null = makeUser()): GetUserDeps {
  return {
    getRouteParam: vi.fn().mockReturnValue(user?.id ?? 'u1'),
    getUserById: vi.fn().mockResolvedValue(user),
    createError: (opts: { statusCode: number; statusMessage: string }) => {
      const e = new Error(opts.statusMessage) as Error & { statusCode: number }
      e.statusCode = opts.statusCode
      return e
    },
  }
}

describe('users/[id].get — handleGetUser', () => {
  it('returns own profile when user requests their own id', async () => {
    const user = makeUser('u1')
    const deps = makeDeps(user)
    const event = makeEvent('u1', { id: 'u1', role: 'technician' })
    const result = await handleGetUser(event as unknown as Parameters<typeof handleGetUser>[0], deps)
    expect(result.user.id).toBe('u1')
    expect(result.user.email).toBe('u1@test.com')
  })

  it('throws 403 when technician tries to get another user profile', async () => {
    const otherUser = makeUser('u2')
    const deps = makeDeps(otherUser)
    const event = makeEvent('u2', { id: 'u1', role: 'technician' })
    await expect(
      handleGetUser(event as unknown as Parameters<typeof handleGetUser>[0], deps)
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('allows admin to get any user profile', async () => {
    const otherUser = makeUser('u2')
    const deps = makeDeps(otherUser)
    const event = makeEvent('u2', { id: 'admin1', role: 'admin' })
    const result = await handleGetUser(event as unknown as Parameters<typeof handleGetUser>[0], deps)
    expect(result.user.id).toBe('u2')
  })

  it('throws 401 when not authenticated', async () => {
    const user = makeUser('u1')
    const deps = makeDeps(user)
    const event = makeEvent('u1', undefined)
    await expect(
      handleGetUser(event as unknown as Parameters<typeof handleGetUser>[0], deps)
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('throws 404 when user not found', async () => {
    const deps = makeDeps(null)
    const event = makeEvent('u999', { id: 'admin1', role: 'admin' })
    await expect(
      handleGetUser(event as unknown as Parameters<typeof handleGetUser>[0], deps)
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('supervisor can get own profile', async () => {
    const user = makeUser('sup1', 'supervisor')
    const deps = makeDeps(user)
    const event = makeEvent('sup1', { id: 'sup1', role: 'supervisor' })
    const result = await handleGetUser(event as unknown as Parameters<typeof handleGetUser>[0], deps)
    expect(result.user.id).toBe('sup1')
  })
})
