/**
 * TDD: Phase 3.0 — redisClient unit tests (Tasks 2b.1 through 2b.7)
 *
 * Mock strategy: vi.mock ioredis entirely; each test controls
 * what the mock Redis instance returns.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ─── Mock ioredis ─────────────────────────────────────────────────────────────
// We use a module-level object so the mock constructor always returns the same
// instance. vi.fn() references in the instance are stable across reimports.

const mockGet = vi.fn()
const mockSet = vi.fn()
const mockDel = vi.fn()

vi.mock('ioredis', () => {
  // The constructor is a regular function (not vi.fn) so Vitest won't warn
  function RedisMock() {
    return { get: mockGet, set: mockSet, del: mockDel, status: 'ready' }
  }
  return { default: RedisMock, Redis: RedisMock }
})

beforeEach(() => {
  vi.stubEnv('REDIS_URL', 'redis://localhost:6379')
  mockGet.mockReset()
  mockSet.mockReset()
  mockDel.mockReset()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

// ─── TASK 2b.1 — saveDraft happy path ─────────────────────────────────────────

describe('redisClient.saveDraft — happy path', () => {
  it('sets key with JSON-serialized value and 24h TTL', async () => {
    mockSet.mockResolvedValueOnce('OK')

    const { saveDraft } = await import('../../utils/redisClient')
    const data = { plate: 'AB1234', mileage: 50000 }
    await saveDraft('draft:INGRESO:SC-001:user1', data)

    expect(mockSet).toHaveBeenCalledOnce()
    const [key, value, ex, ttl] = mockSet.mock.calls[0] as [string, string, string, number]
    expect(key).toBe('draft:INGRESO:SC-001:user1')
    expect(JSON.parse(value)).toEqual(data)
    expect(ex).toBe('EX')
    expect(ttl).toBe(86400)
  })

  it('uses custom TTL when REDIS_DRAFT_TTL_SECONDS is set', async () => {
    vi.stubEnv('REDIS_DRAFT_TTL_SECONDS', '3600')
    mockSet.mockResolvedValueOnce('OK')

    const { saveDraft } = await import('../../utils/redisClient')
    await saveDraft('draft:CONTROL:SC-002:user2', { foo: 'bar' })

    const [, , , ttl] = mockSet.mock.calls[0] as [string, string, string, number]
    expect(ttl).toBe(3600)
  })
})

// ─── TASK 2b.5 — loadDraft ────────────────────────────────────────────────────

describe('redisClient.loadDraft', () => {
  it('returns parsed data when key exists', async () => {
    const stored = { plate: 'CD5678', mileage: 10000 }
    mockGet.mockResolvedValueOnce(JSON.stringify(stored))

    const { loadDraft } = await import('../../utils/redisClient')
    const result = await loadDraft('draft:INGRESO:SC-001:user1')

    expect(result).toEqual(stored)
  })

  it('returns null when key does not exist', async () => {
    mockGet.mockResolvedValueOnce(null)

    const { loadDraft } = await import('../../utils/redisClient')
    const result = await loadDraft('draft:INGRESO:SC-MISSING:user1')

    expect(result).toBeNull()
  })
})

// ─── TASK 2b.5 — deleteDraft ──────────────────────────────────────────────────

describe('redisClient.deleteDraft', () => {
  it('calls del with the given key', async () => {
    mockDel.mockResolvedValueOnce(1)

    const { deleteDraft } = await import('../../utils/redisClient')
    await deleteDraft('draft:INGRESO:SC-001:user1')

    expect(mockDel).toHaveBeenCalledOnce()
    expect(mockDel).toHaveBeenCalledWith('draft:INGRESO:SC-001:user1')
  })

  it('after deleteDraft, loadDraft returns null', async () => {
    mockDel.mockResolvedValueOnce(1)
    mockGet.mockResolvedValueOnce(null)

    const { deleteDraft, loadDraft } = await import('../../utils/redisClient')
    await deleteDraft('draft:INGRESO:SC-001:user1')
    const result = await loadDraft('draft:INGRESO:SC-001:user1')

    expect(result).toBeNull()
  })
})

// ─── TASK 2b.3 — fallback when Redis unavailable ──────────────────────────────

describe('redisClient — fallback when REDIS_URL missing', () => {
  beforeEach(() => {
    vi.stubEnv('REDIS_URL', '')
  })

  it('saveDraft does not throw when Redis unavailable', async () => {
    const { saveDraft } = await import('../../utils/redisClient')
    await expect(saveDraft('draft:k', { x: 1 })).resolves.toBeUndefined()
  })

  it('loadDraft returns null when Redis unavailable', async () => {
    const { loadDraft } = await import('../../utils/redisClient')
    const result = await loadDraft('draft:k')
    expect(result).toBeNull()
  })

  it('deleteDraft does not throw when Redis unavailable', async () => {
    const { deleteDraft } = await import('../../utils/redisClient')
    await expect(deleteDraft('draft:k')).resolves.toBeUndefined()
  })
})

// ─── TASK 2b.7 — JSON parse failure → graceful null ──────────────────────────

describe('redisClient — edge cases', () => {
  it('returns null when stored value is corrupt JSON', async () => {
    mockGet.mockResolvedValueOnce('NOT_VALID_JSON{{{')

    const { loadDraft } = await import('../../utils/redisClient')
    const result = await loadDraft('draft:INGRESO:SC-001:user1')

    expect(result).toBeNull()
  })

  it('returns null when Redis get throws', async () => {
    mockGet.mockRejectedValueOnce(new Error('connection refused'))

    const { loadDraft } = await import('../../utils/redisClient')
    const result = await loadDraft('draft:INGRESO:SC-001:user1')

    expect(result).toBeNull()
  })

  it('saveDraft does not throw when Redis set throws', async () => {
    mockSet.mockRejectedValueOnce(new Error('write error'))

    const { saveDraft } = await import('../../utils/redisClient')
    await expect(saveDraft('draft:k', { x: 1 })).resolves.toBeUndefined()
  })
})
