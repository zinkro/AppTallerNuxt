/**
 * TDD: Phase 3.F — _middleware.ts Phase 3.F additions
 * Task 3.1
 *
 * Tests: userId extraction, requestId unique, logging, rate limit applied
 * Focuses on pure-function helpers extracted from middleware for testability.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ─── Mock logger ─────────────────────────────────────────────────────────────
const mockLoggerInfo = vi.fn()
const mockLoggerWarn = vi.fn()

vi.mock('../../../utils/logger', () => ({
  logger: {
    info: mockLoggerInfo,
    warn: mockLoggerWarn,
    debug: vi.fn(),
    error: vi.fn(),
    critical: vi.fn(),
  },
}))

// ─── Mock rateLimiter ─────────────────────────────────────────────────────────
const mockCheckRateLimit = vi.fn()

vi.mock('../../../utils/rateLimiter', () => ({
  checkRateLimit: mockCheckRateLimit,
}))

beforeEach(() => {
  mockLoggerInfo.mockReset()
  mockLoggerWarn.mockReset()
  mockCheckRateLimit.mockReset()
})

afterEach(() => {
  vi.resetModules()
})

describe('extractUserId — from auth_token cookie', () => {
  it('returns userId from auth_token cookie value', async () => {
    const { extractUserIdFromCookie } = await import('../../../api/sbo9/_middleware')
    const result = extractUserIdFromCookie('user-123')
    expect(result).toBe('user-123')
  })

  it('returns anonymous when no auth_token cookie present', async () => {
    const { extractUserIdFromCookie } = await import('../../../api/sbo9/_middleware')
    const result = extractUserIdFromCookie(undefined)
    expect(result).toBe('anonymous')
  })
})

describe('generateRequestId — uniqueness', () => {
  it('returns unique IDs on successive calls', async () => {
    const { generateRequestId } = await import('../../../api/sbo9/_middleware')
    const id1 = generateRequestId()
    const id2 = generateRequestId()
    expect(id1).not.toBe(id2)
    expect(typeof id1).toBe('string')
    expect(id1.length).toBeGreaterThan(8)
  })
})

describe('logRequestStart — logs structured entry', () => {
  it('calls logger.info with event, method, path, userId, requestId', async () => {
    const { logRequestStart } = await import('../../../api/sbo9/_middleware')
    logRequestStart('GET', '/api/sbo9/ingreso/draft', 'u-001', 'req-abc')

    expect(mockLoggerInfo).toHaveBeenCalledOnce()
    const call = mockLoggerInfo.mock.calls[0]!
    const [message, context] = call
    expect(message).toBe('request_start')
    expect((context as Record<string, string>).method).toBe('GET')
    expect((context as Record<string, string>).path).toBe('/api/sbo9/ingreso/draft')
    expect((context as Record<string, string>).userId).toBe('u-001')
    expect(context.requestId).toBe('req-abc')
  })
})

describe('rate limit check — returns 429 data when limited', () => {
  it('returns rate limit info when checkRateLimit returns not allowed', async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ allowed: false, remaining: 0, retryAfter: 30 })

    const { applyRateLimit } = await import('../../../api/sbo9/_middleware')
    const result = await applyRateLimit('draft:u-001', 100)

    expect(result.limited).toBe(true)
    expect(result.retryAfter).toBe(30)
  })

  it('returns not limited when under the rate limit', async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ allowed: true, remaining: 95 })

    const { applyRateLimit } = await import('../../../api/sbo9/_middleware')
    const result = await applyRateLimit('draft:u-001', 100)

    expect(result.limited).toBe(false)
  })
})
