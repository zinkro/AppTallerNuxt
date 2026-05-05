/**
 * Task 19: users/[id].patch.ts tests
 */
import { describe, it, expect, vi } from 'vitest'
import { handlePatchUser, type PatchUserDeps } from '@/server/api/users/[id].patch'
import type { User } from '@/server/utils/auth/types'

function makeUser(id = 'u1', role: User['role'] = 'technician'): User {
  return { id, email: `${id}@test.com`, name: 'OldName', role, createdAt: new Date(), updatedAt: new Date() }
}

function makeEvent(paramId: string, body: unknown, ctxUser?: { id: string; role: string }) {
  return {
    context: { user: ctxUser, params: { id: paramId } },
    _body: body,
    node: { req: { headers: {} } },
  }
}

type FakeEvent = ReturnType<typeof makeEvent>

function makeDeps(existingUser: User | null = makeUser()): PatchUserDeps {
  return {
    getRouteParam: vi.fn().mockReturnValue(existingUser?.id ?? 'u1'),
    readBody: async (e: FakeEvent) => e._body,
    getUserById: vi.fn().mockResolvedValue(existingUser),
    updateUser: vi.fn().mockResolvedValue({ ...(existingUser ?? makeUser()), name: 'NewName' }),
    createError: (opts: { statusCode: number; statusMessage: string }) => {
      const e = new Error(opts.statusMessage) as Error & { statusCode: number }
      e.statusCode = opts.statusCode
      return e
    },
  }
}

describe('users/[id].patch — handlePatchUser', () => {
  it('updates own name and returns updated user', async () => {
    const user = makeUser('u1')
    const deps = makeDeps(user)
    const event = makeEvent('u1', { name: 'NewName' }, { id: 'u1', role: 'technician' })
    const result = await handlePatchUser(event as unknown as Parameters<typeof handlePatchUser>[0], deps)
    expect(result.user.name).toBe('NewName')
    expect(deps.updateUser).toHaveBeenCalledWith('u1', { name: 'NewName' })
  })

  it('throws 403 when technician tries to edit another user', async () => {
    const user = makeUser('u2')
    const deps = makeDeps(user)
    const event = makeEvent('u2', { name: 'NewName' }, { id: 'u1', role: 'technician' })
    await expect(
      handlePatchUser(event as unknown as Parameters<typeof handlePatchUser>[0], deps)
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('admin can edit any user', async () => {
    const user = makeUser('u2')
    const deps = makeDeps(user)
    const event = makeEvent('u2', { name: 'AdminEdit' }, { id: 'admin1', role: 'admin' })
    const result = await handlePatchUser(event as unknown as Parameters<typeof handlePatchUser>[0], deps)
    expect(result.user).toBeDefined()
    expect(deps.updateUser).toHaveBeenCalled()
  })

  it('throws 401 when not authenticated', async () => {
    const deps = makeDeps()
    const event = makeEvent('u1', { name: 'NewName' }, undefined)
    await expect(
      handlePatchUser(event as unknown as Parameters<typeof handlePatchUser>[0], deps)
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('throws 404 when user not found', async () => {
    const deps = makeDeps(null)
    ;(deps.getUserById as ReturnType<typeof vi.fn>).mockResolvedValue(null)
    const event = makeEvent('u999', { name: 'X' }, { id: 'admin1', role: 'admin' })
    await expect(
      handlePatchUser(event as unknown as Parameters<typeof handlePatchUser>[0], deps)
    ).rejects.toMatchObject({ statusCode: 404 })
  })
})
