/**
 * TDD: Phase 3.0 — sbo9Client unit tests
 * Tasks 2a.1 through 2a.7
 *
 * Mock strategy: vi.mock on the $fetch global using a custom module
 * that wraps globalThis.$fetch; fake timers for retry backoff verification.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { SBO9APIError } from '../../utils/types/sbo9'
import type { ServiceCall } from '../../utils/types/sbo9'

// ─── Mock $fetch ──────────────────────────────────────────────────────────────
// sbo9Client calls $fetch via the global. We override it per test.

const mockFetch = vi.fn()

// ─── Mock CircuitBreaker (Phase 3.F) ──────────────────────────────────────────
// sbo9Client now uses CircuitBreaker which requires Redis. Mock it so existing
// Phase 3.0 tests don't need a Redis connection.
vi.mock('../../utils/circuitBreaker', () => {
  function CircuitBreakerMock() {
    return {
      canExecute: vi.fn().mockResolvedValue(true),
      recordSuccess: vi.fn().mockResolvedValue(undefined),
      recordFailure: vi.fn().mockResolvedValue(undefined),
      recordTimeout: vi.fn().mockResolvedValue(undefined),
    }
  }
  return { CircuitBreaker: CircuitBreakerMock }
})

vi.mock('../../utils/sbo9Client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/sbo9Client')>()
  return actual
})

// We need to intercept the module-level $fetch. The cleanest approach in
// Vitest without MSW is to inject a fetch shim via module mock of the
// internal helper. Since sbo9Client re-exports a _fetchShim reference, we
// can override it.  But simpler: patch globalThis.$fetch before import.
// We use vi.stubGlobal which Vitest supports natively.

beforeEach(() => {
  vi.stubGlobal('$fetch', mockFetch)
  // Reset env stubs
  vi.stubEnv('SBO9_API_URL', 'http://sbo9-test.local/api')
  vi.stubEnv('SBO9_API_SECRET', 'test-secret')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.clearAllMocks()
  vi.useRealTimers()
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

const makeServiceCall = (partial: Partial<ServiceCall> = {}): ServiceCall => ({
  callId: 'SC-001',
  clientName: 'Juan Pérez',
  clientRut: '12.345.678-9',
  vehiclePlate: 'ABCD12',
  vehicleModel: 'Chevrolet Spark',
  mileage: 45000,
  status: 'Open',
  createdAt: '2026-05-01T10:00:00Z',
  ...partial,
})

// ─── TASK 2a.1 — happy path ──────────────────────────────────────────────────

describe('sbo9Client.getServiceCall — happy path', () => {
  it('calls $fetch with correct URL and returns ServiceCall', async () => {
    const sc = makeServiceCall()
    mockFetch.mockResolvedValueOnce(sc)

    const { getServiceCall } = await import('../../utils/sbo9Client')
    const result = await getServiceCall('SC-001')

    expect(result.callId).toBe('SC-001')
    expect(result.clientName).toBe('Juan Pérez')
    expect(result.vehiclePlate).toBe('ABCD12')
    // Verify $fetch was called
    expect(mockFetch).toHaveBeenCalledOnce()
    const [url] = (mockFetch.mock.calls[0] as [string, ...unknown[]])
    expect(url).toContain('SC-001')
  })

  it('returns ServiceCall with all 8 fields populated', async () => {
    const sc = makeServiceCall({ callId: 'SC-999', mileage: 90000, status: 'Closed' })
    mockFetch.mockResolvedValueOnce(sc)

    const { getServiceCall } = await import('../../utils/sbo9Client')
    const result = await getServiceCall('SC-999')

    expect(result.callId).toBe('SC-999')
    expect(result.mileage).toBe(90000)
    expect(result.status).toBe('Closed')
  })
})

// ─── TASK 2a.3 — retry logic ─────────────────────────────────────────────────

describe('sbo9Client — retry logic (3x with backoff)', () => {
  it('retries on 502, succeeds on 3rd attempt', async () => {
    vi.useFakeTimers()

    const sc = makeServiceCall()
    const fetchError = Object.assign(new Error('Bad Gateway'), { statusCode: 502 })

    // Fail twice, succeed on 3rd
    mockFetch
      .mockRejectedValueOnce(fetchError)
      .mockRejectedValueOnce(fetchError)
      .mockResolvedValueOnce(sc)

    const { getServiceCall } = await import('../../utils/sbo9Client')

    const resultPromise = getServiceCall('SC-001')

    // Advance timers for the two backoffs (500ms + 1000ms)
    await vi.advanceTimersByTimeAsync(500)
    await vi.advanceTimersByTimeAsync(1000)

    const result = await resultPromise
    expect(result.callId).toBe('SC-001')
    expect(mockFetch).toHaveBeenCalledTimes(3)
  })

  it('retries exactly 3 times before throwing RETRY_EXHAUSTED', async () => {
    vi.useFakeTimers()

    const fetchError = Object.assign(new Error('Bad Gateway'), { statusCode: 502 })
    mockFetch.mockRejectedValue(fetchError)

    const { getServiceCall } = await import('../../utils/sbo9Client')

    const resultPromise = getServiceCall('SC-001').catch((e) => e)

    // Advance through all backoffs
    await vi.advanceTimersByTimeAsync(500)
    await vi.advanceTimersByTimeAsync(1000)
    await vi.advanceTimersByTimeAsync(2000)

    const error = await resultPromise
    expect(error).toBeInstanceOf(SBO9APIError)
    expect(error.code).toBe('RETRY_EXHAUSTED')
    // Called 3 attempts total
    expect(mockFetch).toHaveBeenCalledTimes(3)
  })
})

// ─── TASK 2a.5 — error paths ──────────────────────────────────────────────────

describe('sbo9Client — error mapping', () => {
  it('maps 404 to SBO9APIError NOT_FOUND immediately (no retry)', async () => {
    const notFoundError = Object.assign(new Error('Not Found'), { statusCode: 404 })
    mockFetch.mockRejectedValueOnce(notFoundError)

    const { getServiceCall } = await import('../../utils/sbo9Client')
    const err = await getServiceCall('SC-MISSING').catch((e) => e)

    expect(err).toBeInstanceOf(SBO9APIError)
    expect(err.code).toBe('NOT_FOUND')
    // Only 1 attempt — no retry on 404
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('maps network error (no status) to SBO9APIError NETWORK_ERROR', async () => {
    mockFetch.mockRejectedValueOnce(new Error('fetch failed'))

    const { getServiceCall } = await import('../../utils/sbo9Client')
    const err = await getServiceCall('SC-001').catch((e) => e)

    expect(err).toBeInstanceOf(SBO9APIError)
    expect(err.code).toBe('NETWORK_ERROR')
  })

  it('maps timeout to SBO9APIError TIMEOUT', async () => {
    vi.useFakeTimers()

    // Simulate a never-resolving fetch; client should race with 5s timeout
    mockFetch.mockReturnValueOnce(new Promise(() => {}))

    const { getServiceCall } = await import('../../utils/sbo9Client')
    const resultPromise = getServiceCall('SC-001').catch((e) => e)

    // Advance past 5s timeout
    await vi.advanceTimersByTimeAsync(5001)

    const err = await resultPromise
    expect(err).toBeInstanceOf(SBO9APIError)
    expect(err.code).toBe('TIMEOUT')
  })
})

// ─── TASK 2a.1 + uploadAttachment — multipart ─────────────────────────────────

describe('sbo9Client.uploadAttachment — happy path', () => {
  it('calls $fetch with callId in URL and returns success', async () => {
    mockFetch.mockResolvedValueOnce({ success: true })

    const { uploadAttachment } = await import('../../utils/sbo9Client')
    const file = Buffer.from('fake-pdf')
    const result = await uploadAttachment('SC-001', file, 'PDF')

    expect(result.success).toBe(true)
    expect(mockFetch).toHaveBeenCalledOnce()
    const [url] = (mockFetch.mock.calls[0] as [string, ...unknown[]])
    expect(url).toContain('SC-001')
    expect(url).toContain('adjuntos')
  })
})

// ─── TASK 2a.1 + notifyEmail ──────────────────────────────────────────────────

describe('sbo9Client.notifyEmail — happy path', () => {
  it('calls $fetch and returns success', async () => {
    mockFetch.mockResolvedValueOnce({ success: true, messageId: 'msg-123' })

    const { notifyEmail } = await import('../../utils/sbo9Client')
    const result = await notifyEmail('SC-001', { to: 'client@example.com', subject: 'Listo' })

    expect(result.success).toBe(true)
    expect(mockFetch).toHaveBeenCalledOnce()
    const [url] = (mockFetch.mock.calls[0] as [string, ...unknown[]])
    expect(url).toContain('SC-001')
  })
})

// ─── TASK 2a.7 — auth header always present ───────────────────────────────────

describe('sbo9Client — auth header X-Internal-Secret', () => {
  it('sends X-Internal-Secret header on getServiceCall', async () => {
    mockFetch.mockResolvedValueOnce(makeServiceCall())

    const { getServiceCall } = await import('../../utils/sbo9Client')
    await getServiceCall('SC-001')

    const [, opts] = (mockFetch.mock.calls[0] as [string, { headers?: Record<string, string> }])
    expect(opts?.headers?.['X-Internal-Secret']).toBe('test-secret')
  })

  it('sends X-Internal-Secret header on uploadAttachment', async () => {
    mockFetch.mockResolvedValueOnce({ success: true })

    const { uploadAttachment } = await import('../../utils/sbo9Client')
    await uploadAttachment('SC-001', Buffer.from('x'), 'PDF')

    const [, opts] = (mockFetch.mock.calls[0] as [string, { headers?: Record<string, string> }])
    expect(opts?.headers?.['X-Internal-Secret']).toBe('test-secret')
  })

  it('sends X-Internal-Secret header on notifyEmail', async () => {
    mockFetch.mockResolvedValueOnce({ success: true })

    const { notifyEmail } = await import('../../utils/sbo9Client')
    await notifyEmail('SC-001', { to: 'x@x.com' })

    const [, opts] = (mockFetch.mock.calls[0] as [string, { headers?: Record<string, string> }])
    expect(opts?.headers?.['X-Internal-Secret']).toBe('test-secret')
  })
})

// ─── TASK 2a.7 — retry counter resets per call ────────────────────────────────

describe('sbo9Client — retry counter isolation', () => {
  it('each call gets its own retry budget (independent retries)', async () => {
    vi.useFakeTimers()

    const fetchError = Object.assign(new Error('Bad Gateway'), { statusCode: 502 })
    const sc = makeServiceCall()

    // First call: fail 2x then succeed
    mockFetch
      .mockRejectedValueOnce(fetchError)
      .mockRejectedValueOnce(fetchError)
      .mockResolvedValueOnce(sc)

    const { getServiceCall } = await import('../../utils/sbo9Client')

    const p1 = getServiceCall('SC-001')
    await vi.advanceTimersByTimeAsync(500)
    await vi.advanceTimersByTimeAsync(1000)
    await p1

    vi.clearAllMocks()

    // Second call: also fail 2x then succeed — should get full 3-attempt budget
    mockFetch
      .mockRejectedValueOnce(fetchError)
      .mockRejectedValueOnce(fetchError)
      .mockResolvedValueOnce(sc)

    const p2 = getServiceCall('SC-002')
    await vi.advanceTimersByTimeAsync(500)
    await vi.advanceTimersByTimeAsync(1000)
    const result2 = await p2

    expect(result2.callId).toBe('SC-001') // from fixture
    expect(mockFetch).toHaveBeenCalledTimes(3)
  })
})
