/**
 * TDD: Phase 3.F — health.get.ts endpoint tests
 * Task 2.2
 *
 * Tests: all healthy, B1 down, Redis down, circuit open, error rate high
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ─── Mock getSystemHealth ─────────────────────────────────────────────────────
const mockGetSystemHealth = vi.fn()

vi.mock('../../../utils/healthCheck', () => ({
  getSystemHealth: mockGetSystemHealth,
}))

beforeEach(() => {
  mockGetSystemHealth.mockReset()
})

afterEach(() => {
  vi.resetModules()
})

// Helper to invoke the handler
async function invokeHealthHandler() {
  const mod = await import('../../../api/sbo9/health.get')
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handler = (mod.default as any).handler ?? mod.default
  return handler() as Promise<{ status: string; checks: Record<string, string>; errorCount: number; uptime: number }>
}

describe('GET /api/sbo9/health — all healthy', () => {
  it('returns 200-compatible response with status healthy', async () => {
    mockGetSystemHealth.mockResolvedValueOnce({
      status: 'healthy',
      checks: { b1: 'ok', redis: 'ok', circuitBreaker: 'closed' },
      errorCount: 0,
      uptime: 1234,
    })

    const result = await invokeHealthHandler()

    expect(result.status).toBe('healthy')
    expect(result.checks.b1).toBe('ok')
    expect(result.checks.redis).toBe('ok')
    expect(result.checks.circuitBreaker).toBe('closed')
  })
})

describe('GET /api/sbo9/health — B1 down', () => {
  it('returns degraded status when B1 is error', async () => {
    mockGetSystemHealth.mockResolvedValueOnce({
      status: 'degraded',
      checks: { b1: 'error', redis: 'ok', circuitBreaker: 'closed' },
      errorCount: 2,
      uptime: 500,
    })

    const result = await invokeHealthHandler()

    expect(result.status).toBe('degraded')
    expect(result.checks.b1).toBe('error')
  })
})

describe('GET /api/sbo9/health — Redis down', () => {
  it('returns degraded status when Redis is error', async () => {
    mockGetSystemHealth.mockResolvedValueOnce({
      status: 'degraded',
      checks: { b1: 'ok', redis: 'error', circuitBreaker: 'closed' },
      errorCount: 0,
      uptime: 300,
    })

    const result = await invokeHealthHandler()

    expect(result.status).toBe('degraded')
    expect(result.checks.redis).toBe('error')
  })
})

describe('GET /api/sbo9/health — circuit open', () => {
  it('returns degraded status when circuit breaker is open', async () => {
    mockGetSystemHealth.mockResolvedValueOnce({
      status: 'degraded',
      checks: { b1: 'ok', redis: 'ok', circuitBreaker: 'open' },
      errorCount: 5,
      uptime: 100,
    })

    const result = await invokeHealthHandler()

    expect(result.status).toBe('degraded')
    expect(result.checks.circuitBreaker).toBe('open')
  })
})

describe('GET /api/sbo9/health — error count included', () => {
  it('includes errorCount and uptime in response', async () => {
    mockGetSystemHealth.mockResolvedValueOnce({
      status: 'healthy',
      checks: { b1: 'ok', redis: 'ok', circuitBreaker: 'closed' },
      errorCount: 7,
      uptime: 9999,
    })

    const result = await invokeHealthHandler()

    expect(result.errorCount).toBe(7)
    expect(result.uptime).toBe(9999)
  })
})
