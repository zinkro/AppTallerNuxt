/**
 * Task 20: users/[id]/password.post.ts tests
 */
import { describe, it, expect, vi } from 'vitest'
import { handleChangePassword, type ChangePasswordDeps } from '@/server/api/users/[id]/password.post'
import type { _User } from '@/server/utils/auth/types'

function makeEvent(paramId: string, body: unknown, ctxUser?: { id: string; role: string }) {
  return {
    context: { user: ctxUser, params: { id: paramId } },
    _body: body,
    node: { req: { headers: {} } },
  }
}

type FakeEvent = ReturnType<typeof makeEvent>

function makeDeps(passwordHash = 'correct-hash'): ChangePasswordDeps {
  return {
    getRouteParam: vi.fn().mockReturnValue('u1'),
    readBody: async (e: FakeEvent) => e._body,
    getPasswordHash: vi.fn().mockResolvedValue(passwordHash),
    verifyPwd: vi.fn().mockResolvedValue(true),
    hashPwd: vi.fn().mockResolvedValue('new-hash'),
    updatePasswordHash: vi.fn().mockResolvedValue(undefined),
    createError: (opts: { statusCode: number; statusMessage: string }) => {
      const e = new Error(opts.statusMessage) as Error & { statusCode: number }
      e.statusCode = opts.statusCode
      return e
    },
  }
}

describe('users/[id]/password.post — handleChangePassword', () => {
  it('returns { success: true } on valid old password + strong new password', async () => {
    const deps = makeDeps()
    const event = makeEvent('u1', { oldPassword: 'OldPass1!', newPassword: 'NewPass1!' }, { id: 'u1', role: 'technician' })
    const result = await handleChangePassword(event as unknown as Parameters<typeof handleChangePassword>[0], deps)
    expect(result.success).toBe(true)
  })

  it('throws 400 when oldPassword is incorrect', async () => {
    const deps = makeDeps()
    ;(deps.verifyPwd as ReturnType<typeof vi.fn>).mockResolvedValue(false)
    const event = makeEvent('u1', { oldPassword: 'WrongPass1!', newPassword: 'NewPass1!' }, { id: 'u1', role: 'technician' })
    await expect(
      handleChangePassword(event as unknown as Parameters<typeof handleChangePassword>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('throws 400 when newPassword is too short', async () => {
    const deps = makeDeps()
    const event = makeEvent('u1', { oldPassword: 'OldPass1!', newPassword: 'Short1' }, { id: 'u1', role: 'technician' })
    await expect(
      handleChangePassword(event as unknown as Parameters<typeof handleChangePassword>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('throws 400 when newPassword has no uppercase', async () => {
    const deps = makeDeps()
    const event = makeEvent('u1', { oldPassword: 'OldPass1!', newPassword: 'newpass1!' }, { id: 'u1', role: 'technician' })
    await expect(
      handleChangePassword(event as unknown as Parameters<typeof handleChangePassword>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('throws 400 when newPassword has no number', async () => {
    const deps = makeDeps()
    const event = makeEvent('u1', { oldPassword: 'OldPass1!', newPassword: 'NoNumbers!' }, { id: 'u1', role: 'technician' })
    await expect(
      handleChangePassword(event as unknown as Parameters<typeof handleChangePassword>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('throws 401 when not authenticated', async () => {
    const deps = makeDeps()
    const event = makeEvent('u1', { oldPassword: 'OldPass1!', newPassword: 'NewPass1!' }, undefined)
    await expect(
      handleChangePassword(event as unknown as Parameters<typeof handleChangePassword>[0], deps)
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('updates password hash on success', async () => {
    const deps = makeDeps()
    const event = makeEvent('u1', { oldPassword: 'OldPass1!', newPassword: 'NewPass1!' }, { id: 'u1', role: 'technician' })
    await handleChangePassword(event as unknown as Parameters<typeof handleChangePassword>[0], deps)
    expect(deps.hashPwd).toHaveBeenCalledWith('NewPass1!')
    expect(deps.updatePasswordHash).toHaveBeenCalledWith('u1', 'new-hash')
  })
})
