/**
 * Task 15: register.post.ts tests
 * Strict TDD — RED phase
 */
import { describe, it, expect, vi } from 'vitest'
import {
  handleRegisterPost,
  type RegisterDeps,
} from '@/server/api/auth/register.post'
import type { User } from '@/server/utils/auth/types'

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-new',
    email: 'bob@example.com',
    name: 'Bob',
    role: 'technician',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

function makeEvent(body: unknown) {
  return {
    context: {},
    node: { req: { headers: {} }, res: { setHeader: vi.fn() } },
    _body: body,
    _setCookies: [] as { name: string; value: string; options: Record<string, unknown> }[],
  }
}

type FakeEvent = ReturnType<typeof makeEvent>

function makeDeps(existingUser: User | null = null): RegisterDeps {
  return {
    readBody: async (event: FakeEvent) => event._body,
    getUserByEmail: vi.fn().mockResolvedValue(existingUser),
    createUser: vi.fn().mockResolvedValue(makeUser()),
    hashPwd: vi.fn().mockResolvedValue('hashed-password'),
    genTokens: vi.fn().mockReturnValue({ accessToken: 'reg-access', refreshToken: 'reg-refresh' }),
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

describe('register.post — handleRegisterPost', () => {
  it('creates user + returns user and accessToken on valid input', async () => {
    const deps = makeDeps(null)
    const event = makeEvent({ email: 'bob@example.com', password: 'Password1!', name: 'Bob' })
    const result = await handleRegisterPost(event as unknown as Parameters<typeof handleRegisterPost>[0], deps)
    expect(result.user.email).toBe('bob@example.com')
    expect(result.accessToken).toBe('reg-access')
    expect(deps.createUser).toHaveBeenCalled()
  })

  it('sets httpOnly cookie with refreshToken on success', async () => {
    const deps = makeDeps(null)
    const event = makeEvent({ email: 'bob@example.com', password: 'Password1!', name: 'Bob' })
    await handleRegisterPost(event as unknown as Parameters<typeof handleRegisterPost>[0], deps)
    expect(deps.setCookie).toHaveBeenCalled()
    const cookieCall = (deps.setCookie as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(cookieCall[1]).toBe('refreshToken')
    expect(cookieCall[3]).toMatchObject({ httpOnly: true, sameSite: 'strict' })
  })

  it('throws 409 when email already exists', async () => {
    const deps = makeDeps(makeUser())
    const event = makeEvent({ email: 'bob@example.com', password: 'Password1!', name: 'Bob' })
    await expect(
      handleRegisterPost(event as unknown as Parameters<typeof handleRegisterPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('throws 400 when password is too short (< 8 chars)', async () => {
    const deps = makeDeps(null)
    const event = makeEvent({ email: 'bob@example.com', password: 'Short1!', name: 'Bob' })
    await expect(
      handleRegisterPost(event as unknown as Parameters<typeof handleRegisterPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('throws 400 when password has no uppercase letter', async () => {
    const deps = makeDeps(null)
    const event = makeEvent({ email: 'bob@example.com', password: 'password1!', name: 'Bob' })
    await expect(
      handleRegisterPost(event as unknown as Parameters<typeof handleRegisterPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('throws 400 when password has no number', async () => {
    const deps = makeDeps(null)
    const event = makeEvent({ email: 'bob@example.com', password: 'Password!!', name: 'Bob' })
    await expect(
      handleRegisterPost(event as unknown as Parameters<typeof handleRegisterPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('throws 400 when name is missing', async () => {
    const deps = makeDeps(null)
    const event = makeEvent({ email: 'bob@example.com', password: 'Password1!' })
    await expect(
      handleRegisterPost(event as unknown as Parameters<typeof handleRegisterPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('throws 400 when email is missing', async () => {
    const deps = makeDeps(null)
    const event = makeEvent({ password: 'Password1!', name: 'Bob' })
    await expect(
      handleRegisterPost(event as unknown as Parameters<typeof handleRegisterPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('hashes password before creating user', async () => {
    const deps = makeDeps(null)
    const event = makeEvent({ email: 'bob@example.com', password: 'Password1!', name: 'Bob' })
    await handleRegisterPost(event as unknown as Parameters<typeof handleRegisterPost>[0], deps)
    expect(deps.hashPwd).toHaveBeenCalledWith('Password1!')
    const createUserArgs = (deps.createUser as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(createUserArgs[1]).toBe('hashed-password')
  })

  it('creates user with role=technician by default', async () => {
    const deps = makeDeps(null)
    const event = makeEvent({ email: 'bob@example.com', password: 'Password1!', name: 'Bob' })
    await handleRegisterPost(event as unknown as Parameters<typeof handleRegisterPost>[0], deps)
    const createUserArgs = (deps.createUser as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(createUserArgs[3]).toBe('technician')
  })
})
