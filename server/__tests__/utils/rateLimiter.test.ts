/**
 * TDD: Phase 3.F — rateLimiter unit tests
 * Task 1.2
 *
 * Tests: under limit, over limit, per-user isolation, per-IP isolation,
 * remaining count, Redis down fallback
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ─── Mock ioredis ─────────────────────────────────────────────────────────────
const mockEval = vi.fn()
const mockPing = vi.fn()

vi.mock('ioredis', () => {
  function RedisMock() {
    return { eval: mockEval, ping: mockPing, status: 'ready' }
  }
  return { default: RedisMock, Redis: RedisMock }
})

beforeEach(() => {
  vi.stubEnv('REDIS_URL', 'redis://localhost:6379')
  mockEval.mockReset()
  mockPing.mockReset()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('checkRateLimit — under limit', () => {
  it('returns allowed=true and remaining count when under limit', async () => {
    // Lua script returns [current_count, window_reset_ms]
    mockEval.mockResolvedValueOnce([3, 60000])

    const { checkRateLimit } = await import('../../utils/rateLimiter')
    const result = await checkRateLimit('draft:u-001', 100, 60000)

    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(97) // 100 - 3
  })
})

describe('checkRateLimit — over limit', () => {
  it('returns allowed=false and retryAfter when over limit', async () => {
    mockEval.mockResolvedValueOnce([101, 45000])

    const { checkRateLimit } = await import('../../utils/rateLimiter')
    const result = await checkRateLimit('draft:u-001', 100, 60000)

    expect(result.allowed).toBe(false)
    expect(result.remaining).toBe(0)
    expect(result.retryAfter).toBeGreaterThan(0)
  })
})

describe('checkRateLimit — per-user isolation', () => {
  it('tracks different users independently', async () => {
    mockEval
      .mockResolvedValueOnce([5, 60000])  // user A: 5 requests
      .mockResolvedValueOnce([50, 60000]) // user B: 50 requests

    const { checkRateLimit } = await import('../../utils/rateLimiter')
    const resultA = await checkRateLimit('draft:u-001', 100, 60000)
    const resultB = await checkRateLimit('draft:u-002', 100, 60000)

    expect(resultA.remaining).toBe(95)
    expect(resultB.remaining).toBe(50)
    expect(resultA.allowed).toBe(true)
    expect(resultB.allowed).toBe(true)
  })
})

describe('checkRateLimit — per-IP isolation', () => {
  it('tracks IPs with ip: prefix key independently from users', async () => {
    mockEval
      .mockResolvedValueOnce([10, 60000])  // IP request
      .mockResolvedValueOnce([200, 60000]) // different IP

    const { checkRateLimit } = await import('../../utils/rateLimiter')
    const result1 = await checkRateLimit('ip:192.168.1.1', 300, 60000)
    const result2 = await checkRateLimit('ip:10.0.0.1', 300, 60000)

    expect(result1.remaining).toBe(290)
    expect(result2.remaining).toBe(100)
  })
})

describe('checkRateLimit — remaining count accuracy', () => {
  it('computes remaining as limit minus current count', async () => {
    mockEval.mockResolvedValueOnce([7, 60000])

    const { checkRateLimit } = await import('../../utils/rateLimiter')
    const result = await checkRateLimit('submit:u-999', 10, 60000)

    expect(result.remaining).toBe(3) // 10 - 7
    expect(result.allowed).toBe(true)
  })
})

describe('checkRateLimit — exactly at limit', () => {
  it('returns allowed=false when count equals limit', async () => {
    mockEval.mockResolvedValueOnce([10, 60000])

    const { checkRateLimit } = await import('../../utils/rateLimiter')
    const result = await checkRateLimit('submit:u-123', 10, 60000)

    expect(result.allowed).toBe(false)
    expect(result.remaining).toBe(0)
  })
})

describe('checkRateLimit — Redis down fallback', () => {
  it('returns allowed=true when Redis throws (graceful degradation)', async () => {
    mockEval.mockRejectedValueOnce(new Error('ECONNREFUSED'))

    const { checkRateLimit } = await import('../../utils/rateLimiter')
    const result = await checkRateLimit('draft:u-001', 100, 60000)

    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(100)
  })
})

describe('checkRateLimit — submit limit preset', () => {
  it('enforces 10/min limit for submit key type', async () => {
    mockEval.mockResolvedValueOnce([11, 60000])

    const { checkRateLimit } = await import('../../utils/rateLimiter')
    const result = await checkRateLimit('submit:u-123', 10, 60000)

    expect(result.allowed).toBe(false)
    expect(result.remaining).toBe(0)
  })
})
