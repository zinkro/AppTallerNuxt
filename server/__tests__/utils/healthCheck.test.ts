/**
 * TDD: Phase 3.F — healthCheck unit tests
 * Task 1.5
 *
 * Tests: all healthy, B1 down, Redis down, circuit open, error counting
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ─── Mocks ────────────────────────────────────────────────────────────────────
const mockGetServiceCall = vi.fn()
const mockRedisPing = vi.fn()
const mockRedisGet = vi.fn()
const mockRedisLrange = vi.fn()

vi.mock('../../utils/sbo9Client', () => ({
  getServiceCall: mockGetServiceCall,
}))

vi.mock('ioredis', () => {
  function RedisMock() {
    return {
      ping: mockRedisPing,
      get: mockRedisGet,
      lrange: mockRedisLrange,
      status: 'ready',
    }
  }
  return { default: RedisMock, Redis: RedisMock }
})

beforeEach(() => {
  vi.stubEnv('REDIS_URL', 'redis://localhost:6379')
  mockGetServiceCall.mockReset()
  mockRedisPing.mockReset()
  mockRedisGet.mockReset()
  mockRedisLrange.mockReset()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('getSystemHealth — all healthy', () => {
  it('returns status healthy when B1, Redis, and circuit are all OK', async () => {
    mockRedisPing.mockResolvedValueOnce('PONG')
    mockRedisGet.mockResolvedValueOnce(JSON.stringify({ state: 'closed', failCount: 0, openedAt: null }))
    mockRedisLrange.mockResolvedValueOnce([]) // no errors in last hour
    mockGetServiceCall.mockResolvedValueOnce({ callId: 'SC-HEALTH', status: 'Open' })

    const { getSystemHealth } = await import('../../utils/healthCheck')
    const result = await getSystemHealth()

    expect(result.status).toBe('healthy')
    expect(result.checks.b1).toBe('ok')
    expect(result.checks.redis).toBe('ok')
    expect(result.checks.circuitBreaker).toBe('closed')
  })
})

describe('getSystemHealth — B1 down', () => {
  it('returns degraded status when B1 call fails', async () => {
    mockRedisPing.mockResolvedValueOnce('PONG')
    mockRedisGet.mockResolvedValueOnce(JSON.stringify({ state: 'closed', failCount: 0, openedAt: null }))
    mockRedisLrange.mockResolvedValueOnce([])
    mockGetServiceCall.mockRejectedValueOnce(new Error('B1 unreachable'))

    const { getSystemHealth } = await import('../../utils/healthCheck')
    const result = await getSystemHealth()

    expect(result.status).toBe('degraded')
    expect(result.checks.b1).toBe('error')
  })
})

describe('getSystemHealth — Redis down', () => {
  it('returns degraded status when Redis ping fails', async () => {
    mockRedisPing.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    mockRedisGet.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    mockRedisLrange.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    mockGetServiceCall.mockResolvedValueOnce({ callId: 'SC-HEALTH', status: 'Open' })

    const { getSystemHealth } = await import('../../utils/healthCheck')
    const result = await getSystemHealth()

    expect(result.status).toBe('degraded')
    expect(result.checks.redis).toBe('error')
  })
})

describe('getSystemHealth — circuit open', () => {
  it('returns degraded status and circuit state open when breaker is open', async () => {
    mockRedisPing.mockResolvedValueOnce('PONG')
    mockRedisGet.mockResolvedValueOnce(JSON.stringify({ state: 'open', failCount: 5, openedAt: Date.now() - 5000 }))
    mockRedisLrange.mockResolvedValueOnce([])
    mockGetServiceCall.mockResolvedValueOnce({ callId: 'SC-HEALTH', status: 'Open' })

    const { getSystemHealth } = await import('../../utils/healthCheck')
    const result = await getSystemHealth()

    expect(result.status).toBe('degraded')
    expect(result.checks.circuitBreaker).toBe('open')
  })
})

describe('getSystemHealth — error counting', () => {
  it('includes errorCount from recent audit log entries with status error', async () => {
    mockRedisPing.mockResolvedValueOnce('PONG')
    mockRedisGet.mockResolvedValueOnce(JSON.stringify({ state: 'closed', failCount: 0, openedAt: null }))

    const errorEntry = JSON.stringify({ event: 'error', status: 'error', timestamp: new Date().toISOString() })
    mockRedisLrange.mockResolvedValueOnce([errorEntry, errorEntry, errorEntry])
    mockGetServiceCall.mockResolvedValueOnce({ callId: 'SC-HEALTH', status: 'Open' })

    const { getSystemHealth } = await import('../../utils/healthCheck')
    const result = await getSystemHealth()

    expect(result.errorCount).toBe(3)
  })
})
