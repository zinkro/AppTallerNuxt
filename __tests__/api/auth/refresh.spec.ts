/**
 * Task 16: refresh.post.ts tests
 */
import { describe, it, expect, vi } from 'vitest'
import { handleRefreshPost, type RefreshDeps } from '@/server/api/auth/refresh.post'
import { generateTokens } from '@/server/utils/auth/jwtManager'
import type { User, RefreshTokenRecord } from '@/server/utils/auth/types'

function makeUser(): User {
  return { id: 'u1', email: 'u@test.com', name: 'User', role: 'technician', createdAt: new Date(), updatedAt: new Date() }
}

function makeRecord(overrides: Partial<RefreshTokenRecord> = {}): RefreshTokenRecord {
  return {
    id: 'tok-1',
    userId: 'u1',
    tokenHash: 'some-hash',
    expiresAt: new Date(Date.now() + 604800000),
    usedAt: null,
    createdAt: new Date(),
    ...overrides,
  }
}

function makeEvent(cookie?: string) {
  return {
    context: {},
    node: {
      req: { headers: { cookie: cookie ? `refreshToken=${cookie}` : '' } },
      res: { setHeader: vi.fn() },
    },
    _setCookies: [] as unknown[],
  }
}

type FakeEvent = ReturnType<typeof makeEvent>

function makeDeps(record: RefreshTokenRecord | null = makeRecord(), user: User | null = makeUser()): RefreshDeps {
  return {
    getCookie: vi.fn().mockImplementation((_event: FakeEvent, name: string) => {
      const header = _event.node.req.headers.cookie as string
      const match = header?.match(new RegExp(`${name}=([^;]+)`))
      return match ? match[1] : undefined
    }),
    verifyRefreshJWT: vi.fn().mockReturnValue({ sub: 'u1', jti: 'tok-1' }),
    hashToken: vi.fn().mockReturnValue('some-hash'),
    getRefreshToken: vi.fn().mockResolvedValue(record),
    markUsed: vi.fn().mockResolvedValue(undefined),
    getUserById: vi.fn().mockResolvedValue(user),
    genTokens: vi.fn().mockReturnValue({ accessToken: 'new-access', refreshToken: 'new-refresh' }),
    saveRefreshToken: vi.fn().mockResolvedValue(undefined),
    setCookie: vi.fn(),
    createError: (opts: { statusCode: number; statusMessage: string }) => {
      const e = new Error(opts.statusMessage) as Error & { statusCode: number }
      e.statusCode = opts.statusCode
      return e
    },
  }
}

describe('refresh.post — handleRefreshPost', () => {
  it('returns new accessToken on valid refresh cookie', async () => {
    const deps = makeDeps()
    const { refreshToken } = generateTokens(makeUser())
    const event = makeEvent(refreshToken)
    const result = await handleRefreshPost(event as unknown as Parameters<typeof handleRefreshPost>[0], deps)
    expect(result.accessToken).toBe('new-access')
  })

  it('throws 401 when cookie is missing', async () => {
    const deps = makeDeps()
    ;(deps.getCookie as ReturnType<typeof vi.fn>).mockReturnValue(undefined)
    const event = makeEvent(undefined)
    await expect(
      handleRefreshPost(event as unknown as Parameters<typeof handleRefreshPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('throws 401 when refresh token already used (replay)', async () => {
    const usedRecord = makeRecord({ usedAt: new Date() })
    const deps = makeDeps(usedRecord)
    const { refreshToken } = generateTokens(makeUser())
    const event = makeEvent(refreshToken)
    await expect(
      handleRefreshPost(event as unknown as Parameters<typeof handleRefreshPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('throws 401 when refresh token record not found', async () => {
    const deps = makeDeps(null)
    const { refreshToken } = generateTokens(makeUser())
    const event = makeEvent(refreshToken)
    await expect(
      handleRefreshPost(event as unknown as Parameters<typeof handleRefreshPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('throws 401 when JWT verification fails', async () => {
    const deps = makeDeps()
    ;(deps.verifyRefreshJWT as ReturnType<typeof vi.fn>).mockImplementation(() => {
      throw new Error('jwt expired')
    })
    const event = makeEvent('bad-token')
    await expect(
      handleRefreshPost(event as unknown as Parameters<typeof handleRefreshPost>[0], deps)
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('marks old token as used on success', async () => {
    const deps = makeDeps()
    const { refreshToken } = generateTokens(makeUser())
    const event = makeEvent(refreshToken)
    await handleRefreshPost(event as unknown as Parameters<typeof handleRefreshPost>[0], deps)
    expect(deps.markUsed).toHaveBeenCalledWith('tok-1')
  })

  it('sets new httpOnly refreshToken cookie on success', async () => {
    const deps = makeDeps()
    const { refreshToken } = generateTokens(makeUser())
    const event = makeEvent(refreshToken)
    await handleRefreshPost(event as unknown as Parameters<typeof handleRefreshPost>[0], deps)
    expect(deps.setCookie).toHaveBeenCalled()
    const cookieCall = (deps.setCookie as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(cookieCall[1]).toBe('refreshToken')
    expect(cookieCall[3]).toMatchObject({ httpOnly: true })
  })
})
