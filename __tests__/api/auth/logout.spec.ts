/**
 * Task 17: logout.post.ts tests
 */
import { describe, it, expect, vi } from 'vitest'
import { handleLogoutPost, type LogoutDeps } from '@/server/api/auth/logout.post'

function makeEvent(cookie?: string) {
  return {
    context: {},
    node: { req: { headers: { cookie: cookie ? `refreshToken=${cookie}` : '' } }, res: { setHeader: vi.fn() } },
  }
}

type FakeEvent = ReturnType<typeof makeEvent>

function makeDeps(): LogoutDeps {
  return {
    getCookie: vi.fn().mockImplementation((_e: FakeEvent, name: string) => {
      const hdr = _e.node.req.headers.cookie as string
      const m = hdr?.match(new RegExp(`${name}=([^;]+)`))
      return m ? m[1] : undefined
    }),
    revokeUserRefreshTokens: vi.fn().mockResolvedValue(undefined),
    deleteCookie: vi.fn(),
  }
}

describe('logout.post — handleLogoutPost', () => {
  it('returns { success: true } when session exists', async () => {
    const deps = makeDeps()
    const event = makeEvent('some-refresh-token')
    const result = await handleLogoutPost(event as unknown as Parameters<typeof handleLogoutPost>[0], deps)
    expect(result.success).toBe(true)
  })

  it('clears the refreshToken cookie', async () => {
    const deps = makeDeps()
    const event = makeEvent('some-refresh-token')
    await handleLogoutPost(event as unknown as Parameters<typeof handleLogoutPost>[0], deps)
    expect(deps.deleteCookie).toHaveBeenCalled()
    const deleteCall = (deps.deleteCookie as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(deleteCall[1]).toBe('refreshToken')
  })

  it('returns { success: true } even with no active session (idempotent)', async () => {
    const deps = makeDeps()
    ;(deps.getCookie as ReturnType<typeof vi.fn>).mockReturnValue(undefined)
    const event = makeEvent(undefined)
    const result = await handleLogoutPost(event as unknown as Parameters<typeof handleLogoutPost>[0], deps)
    expect(result.success).toBe(true)
  })

  it('does not throw on missing cookie', async () => {
    const deps = makeDeps(false)
    ;(deps.getCookie as ReturnType<typeof vi.fn>).mockReturnValue(undefined)
    const event = makeEvent(undefined)
    await expect(
      handleLogoutPost(event as unknown as Parameters<typeof handleLogoutPost>[0], deps)
    ).resolves.not.toThrow()
  })
})
