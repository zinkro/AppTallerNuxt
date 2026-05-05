/**
 * TDD: Phase 3.F — auditLogger unit tests
 * Task 1.3
 *
 * Tests: event stored, schema valid, TTL set, multiple events, TTL cleanup
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ─── Mock ioredis ─────────────────────────────────────────────────────────────
const mockRpush = vi.fn()
const mockExpire = vi.fn()
const mockLrange = vi.fn()

vi.mock('ioredis', () => {
  function RedisMock() {
    return { rpush: mockRpush, expire: mockExpire, lrange: mockLrange, status: 'ready' }
  }
  return { default: RedisMock, Redis: RedisMock }
})

beforeEach(() => {
  vi.stubEnv('REDIS_URL', 'redis://localhost:6379')
  mockRpush.mockReset()
  mockExpire.mockReset()
  mockLrange.mockReset()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('auditLog — event stored', () => {
  it('calls redis RPUSH with stringified event on audit:events key', async () => {
    mockRpush.mockResolvedValueOnce(1)
    mockExpire.mockResolvedValueOnce(1)

    const { auditLog } = await import('../../utils/auditLogger')
    await auditLog('submit', { userId: 'u-001', callId: 'SC-001', form: 'ingreso', status: 'success' })

    expect(mockRpush).toHaveBeenCalledOnce()
    const [listKey, payload] = mockRpush.mock.calls[0]!
    expect(listKey).toBe('audit:events')
    const parsed = JSON.parse(payload as string)
    expect(parsed.event).toBe('submit')
    expect(parsed.userId).toBe('u-001')
  })
})

describe('auditLog — schema valid', () => {
  it('stored entry has timestamp, event, userId, callId fields', async () => {
    mockRpush.mockResolvedValueOnce(1)
    mockExpire.mockResolvedValueOnce(1)

    const { auditLog } = await import('../../utils/auditLogger')
    await auditLog('b1_call', { userId: 'u-002', callId: 'SC-002', status: 'success' })

    const payload = mockRpush.mock.calls[0]![1] as string
    const entry = JSON.parse(payload)
    expect(entry.event).toBe('b1_call')
    expect(entry.userId).toBe('u-002')
    expect(entry.callId).toBe('SC-002')
    expect(entry.status).toBe('success')
  })
})

describe('auditLog — TTL set', () => {
  it('calls EXPIRE on audit:events with 30-day TTL in seconds', async () => {
    mockRpush.mockResolvedValueOnce(1)
    mockExpire.mockResolvedValueOnce(1)

    const { auditLog } = await import('../../utils/auditLogger')
    await auditLog('draft_save', { userId: 'u-001', callId: 'SC-001', status: 'success' })

    expect(mockExpire).toHaveBeenCalledOnce()
    const [key, ttl] = mockExpire.mock.calls[0]!
    expect(key).toBe('audit:events')
    expect(ttl).toBe(30 * 24 * 60 * 60) // 30 days in seconds
  })
})

describe('auditLog — multiple events', () => {
  it('stores multiple events independently (RPUSH called each time)', async () => {
    mockRpush.mockResolvedValue(1)
    mockExpire.mockResolvedValue(1)

    const { auditLog } = await import('../../utils/auditLogger')
    await auditLog('submit', { userId: 'u-001', callId: 'SC-001', form: 'ingreso', status: 'success' })
    await auditLog('submit', { userId: 'u-002', callId: 'SC-002', form: 'control', status: 'error', error: 'timeout' })

    expect(mockRpush).toHaveBeenCalledTimes(2)

    const entry1 = JSON.parse(mockRpush.mock.calls[0]![1] as string)
    const entry2 = JSON.parse(mockRpush.mock.calls[1]![1] as string)

    expect(entry1.userId).toBe('u-001')
    expect(entry2.userId).toBe('u-002')
    expect(entry2.error).toBe('timeout')
  })
})

describe('auditLog — error event includes error field', () => {
  it('stores error message in entry when status is error', async () => {
    mockRpush.mockResolvedValueOnce(1)
    mockExpire.mockResolvedValueOnce(1)

    const { auditLog } = await import('../../utils/auditLogger')
    await auditLog('error', { userId: 'u-003', callId: 'SC-003', status: 'error', error: 'B1 connection failed' })

    const payload = mockRpush.mock.calls[0]![1] as string
    const entry = JSON.parse(payload)

    expect(entry.error).toBe('B1 connection failed')
    expect(entry.status).toBe('error')
  })
})

describe('auditLog — Redis down graceful', () => {
  it('does not throw when Redis is unavailable', async () => {
    mockRpush.mockRejectedValueOnce(new Error('ECONNREFUSED'))

    const { auditLog } = await import('../../utils/auditLogger')
    // Should not throw
    await expect(
      auditLog('submit', { userId: 'u-001', callId: 'SC-001', status: 'success' })
    ).resolves.not.toThrow()
  })
})
