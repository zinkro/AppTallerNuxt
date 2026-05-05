/**
 * TDD: Phase 3.F — CircuitBreaker unit tests
 * Task 1.4
 *
 * Tests: state transitions, threshold, open duration, half-open probe,
 * recordSuccess, recordFailure, recordTimeout
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ─── Mock ioredis ─────────────────────────────────────────────────────────────
const mockGet = vi.fn()
const mockSet = vi.fn()

vi.mock('ioredis', () => {
  function RedisMock() {
    return { get: mockGet, set: mockSet, status: 'ready' }
  }
  return { default: RedisMock, Redis: RedisMock }
})

beforeEach(() => {
  vi.stubEnv('REDIS_URL', 'redis://localhost:6379')
  mockGet.mockReset()
  mockSet.mockReset()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('CircuitBreaker — initial state (Closed)', () => {
  it('canExecute returns true when no state in Redis (defaults to Closed)', async () => {
    mockGet.mockResolvedValueOnce(null)

    const { CircuitBreaker } = await import('../../utils/circuitBreaker')
    const cb = new CircuitBreaker()
    const result = await cb.canExecute()

    expect(result).toBe(true)
  })
})

describe('CircuitBreaker — recordFailure opens circuit at threshold', () => {
  it('canExecute returns false after 5 failures (threshold reached)', async () => {
    // After 4 failures stored, 5th pushes it to Open
    mockGet.mockResolvedValue(JSON.stringify({ state: 'closed', failCount: 4, openedAt: null }))
    mockSet.mockResolvedValue('OK')

    const { CircuitBreaker } = await import('../../utils/circuitBreaker')
    const cb = new CircuitBreaker({ failureThreshold: 5 })
    await cb.recordFailure()

    // Now read Open state
    mockGet.mockResolvedValueOnce(JSON.stringify({ state: 'open', failCount: 5, openedAt: Date.now() }))
    const result = await cb.canExecute()

    expect(result).toBe(false)
  })
})

describe('CircuitBreaker — recordSuccess resets to Closed', () => {
  it('canExecute returns true after recordSuccess from Half-Open', async () => {
    mockGet.mockResolvedValue(JSON.stringify({ state: 'half-open', failCount: 3, openedAt: Date.now() - 35000 }))
    mockSet.mockResolvedValue('OK')

    const { CircuitBreaker } = await import('../../utils/circuitBreaker')
    const cb = new CircuitBreaker()
    await cb.recordSuccess()

    // Now reads closed
    mockGet.mockResolvedValueOnce(JSON.stringify({ state: 'closed', failCount: 0, openedAt: null }))
    const result = await cb.canExecute()

    expect(result).toBe(true)
  })
})

describe('CircuitBreaker — open duration expires → Half-Open', () => {
  it('canExecute returns true when circuit was open but openDuration elapsed', async () => {
    const openedAt = Date.now() - 35_000 // 35s ago, threshold 30s
    mockGet.mockResolvedValueOnce(JSON.stringify({ state: 'open', failCount: 5, openedAt }))
    mockSet.mockResolvedValue('OK')

    const { CircuitBreaker } = await import('../../utils/circuitBreaker')
    const cb = new CircuitBreaker({ openDurationMs: 30_000 })
    const result = await cb.canExecute()

    expect(result).toBe(true) // half-open probe allowed
  })
})

describe('CircuitBreaker — still within open duration → fast fail', () => {
  it('canExecute returns false when circuit is open and duration has NOT elapsed', async () => {
    const openedAt = Date.now() - 5_000 // 5s ago, threshold 30s
    mockGet.mockResolvedValueOnce(JSON.stringify({ state: 'open', failCount: 5, openedAt }))

    const { CircuitBreaker } = await import('../../utils/circuitBreaker')
    const cb = new CircuitBreaker({ openDurationMs: 30_000 })
    const result = await cb.canExecute()

    expect(result).toBe(false)
  })
})

describe('CircuitBreaker — recordTimeout counts as failure', () => {
  it('recordTimeout increments failCount same as recordFailure', async () => {
    mockGet.mockResolvedValue(JSON.stringify({ state: 'closed', failCount: 0, openedAt: null }))
    mockSet.mockResolvedValue('OK')

    const { CircuitBreaker } = await import('../../utils/circuitBreaker')
    const cb = new CircuitBreaker()
    await cb.recordTimeout()

    const savedState = JSON.parse(mockSet.mock.calls[0]![1] as string)
    expect(savedState.failCount).toBe(1)
  })
})

describe('CircuitBreaker — recordFailure below threshold stays Closed', () => {
  it('circuit remains closed with failCount 2 below threshold 5', async () => {
    mockGet.mockResolvedValue(JSON.stringify({ state: 'closed', failCount: 1, openedAt: null }))
    mockSet.mockResolvedValue('OK')

    const { CircuitBreaker } = await import('../../utils/circuitBreaker')
    const cb = new CircuitBreaker({ failureThreshold: 5 })
    await cb.recordFailure()

    const savedState = JSON.parse(mockSet.mock.calls[0]![1] as string)
    expect(savedState.state).toBe('closed')
    expect(savedState.failCount).toBe(2)
  })
})
