/**
 * Task 14: login.post.ts tests
 * Strict TDD — RED phase
 */
import { describe, it, expect, vi } from 'vitest'
import {
  handleLoginPost,
  type LoginDeps,
} from '@/server/api/auth/login.post'
import type { User } from '@/server/utils/auth/types'

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-abc',
    email: 'alice@example.com',
    name: 'Alice',
    role: 'technician',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    ...overrides,
  }
}

function makeEvent(body: unknown, cookies: Record<string, string> = {}) {
  const cookieHeader = Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')
  return {
    context: {},
    node: {
      req: { headers: { cookie: cookieHeader } },
      res: { setHeader: vi.fn() },
    },
    _body: body,
    _setCookies: [] as { name: string; value: string; options: Record<string, unknown> }[],
  }
}

type FakeEvent = ReturnType<typeof makeEvent>

function makeDeps(userOverride: User | null = null): LoginDeps {
  return {
    readBody: async (event: FakeEvent) => event._body,
    getUserByEmail: vi.fn().mockResolvedValue(userOverride),
    verifyPwd: vi.fn().mockResolvedValue(true),
    genTokens: vi.fn().mockReturnValue({ accessToken: 'fake-access', refreshToken: 'fake-refresh' }),
    saveRefreshToken: vi.fn().mockResolvedValue(undefined),
    setCookie: vi.fn().mockImplementation((event: FakeEvent, name: string, value: string, opts: Record<string, unknown>) => {
      event._setCookies.push({ name, value, options: opts })
    }),
    createError: (opts: { statusCode: number; statusMessage: string }) => {
      const e = new Error(opts.statusMessage) as Error & { statusCode: number }
      e.statusCode = opts.statusCode
      return e
    },
  }
}

describe('login.post — handleLoginPost', () => {
  it('returns user + accessToken on valid credentials', async () => {
    const user = makeUser()
    const deps = makeDeps(user)
    const event = makeEvent({ email: 'alice@example.com', password: 'Password1!' })
    const result = await handleLoginPost(event as unknown as Parameters<typeof handleLoginPost>[0], deps)
    expect(result.user.id).toBe('user-abc')
    expect(result.user.email).toBe('alice@example.com')
    expect(result.accessToken).toBe('fake-access')
  })

  it('sets httpOnly cookie with refresh token on success', async () => {
    const user = makeUser()
    const deps = makeDeps(user)
    const event = makeEvent({ email: 'alice@example.com', password: 'Password1!' })
    await handleLoginPost(event as unknown as Parameters<typeof handleLoginPost>[0], deps)
    expect(deps.setCookie).toHaveBeenCalled()
    const cookieCall = (deps.setCookie as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(cookieCall[1]).toBe('refreshToken')
    expect(cookieCall[3]).toMatchObject({ httpOnly: true, sameSite: 'strict' })
  })

  it('throws 401 when email not found', async () => {
    const deps = makeDeps(null)
    const event = makeEvent({ email: 'nobody@example.com', password: 'Password1!' })
    await expect(
      handleLoginPost(event as unknown as Parameters<typeof handleLoginPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('throws 401 when password incorrect', async () => {
    const user = makeUser()
    const deps = makeDeps(user)
    ;(deps.verifyPwd as ReturnType<typeof vi.fn>).mockResolvedValue(false)
    const event = makeEvent({ email: 'alice@example.com', password: 'WrongPass1!' })
    await expect(
      handleLoginPost(event as unknown as Parameters<typeof handleLoginPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('throws 400 when email missing', async () => {
    const deps = makeDeps(makeUser())
    const event = makeEvent({ password: 'Password1!' })
    await expect(
      handleLoginPost(event as unknown as Parameters<typeof handleLoginPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('throws 400 when password missing', async () => {
    const deps = makeDeps(makeUser())
    const event = makeEvent({ email: 'alice@example.com' })
    await expect(
      handleLoginPost(event as unknown as Parameters<typeof handleLoginPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('throws 400 when both email and password missing', async () => {
    const deps = makeDeps(makeUser())
    const event = makeEvent({})
    await expect(
      handleLoginPost(event as unknown as Parameters<typeof handleLoginPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('response user does not include passwordHash', async () => {
    const user = makeUser()
    const deps = makeDeps(user)
    const event = makeEvent({ email: 'alice@example.com', password: 'Password1!' })
    const result = await handleLoginPost(event as unknown as Parameters<typeof handleLoginPost>[0], deps)
    expect((result.user as Record<string, unknown>).passwordHash).toBeUndefined()
    expect((result.user as Record<string, unknown>).password_hash).toBeUndefined()
  })

  it('cookie has sameSite strict flag', async () => {
    const user = makeUser()
    const deps = makeDeps(user)
    const event = makeEvent({ email: 'alice@example.com', password: 'Password1!' })
    await handleLoginPost(event as unknown as Parameters<typeof handleLoginPost>[0], deps)
    const cookieCall = (deps.setCookie as ReturnType<typeof vi.fn>).mock.calls[0]
    const opts = cookieCall[3] as Record<string, unknown>
    expect(opts.sameSite).toBe('strict')
    expect(opts.httpOnly).toBe(true)
  })
})
