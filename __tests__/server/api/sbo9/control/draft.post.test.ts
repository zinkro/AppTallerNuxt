/**
 * TDD Phase 3.B — Task 2.4: control/draft.post.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * Mocks: redisClient
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as redisClient from '../../../../../server/utils/redisClient'
import { handleDraftPost, buildDraftId } from '../../../../../server/api/sbo9/control/draft.post'

// ─── Mocks ────────────────────────────────────────────────────────────────────
vi.mock('../../../../../server/utils/redisClient', () => ({
  saveDraft: vi.fn(),
}))

describe('control/draft.post — buildDraftId', () => {
  it('returns "draft:CONTROL:{callId}" format', () => {
    expect(buildDraftId('CALL-001')).toBe('draft:CONTROL:CALL-001')
  })
})

describe('control/draft.post — handleDraftPost', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('Test 1: Happy path → saves to Redis and returns { draftId, timestamp: number }', async () => {
    vi.mocked(redisClient.saveDraft).mockResolvedValue(undefined)

    const result = await handleDraftPost({
      callId: 'CALL-001',
      step: 2,
      formData: { inputControl01: 'check' },
    })

    expect(result.draftId).toBe('draft:CONTROL:CALL-001')
    expect(typeof result.timestamp).toBe('number')
    expect(result.timestamp).toBeGreaterThan(0)
    expect(redisClient.saveDraft).toHaveBeenCalledWith(
      'draft:CONTROL:CALL-001:default-user',
      expect.objectContaining({ step: 2 }),
    )
  })

  it('Test 2: Redis down → silently continues, returns 200 anyway', async () => {
    vi.mocked(redisClient.saveDraft).mockRejectedValue(new Error('Connection refused'))
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await handleDraftPost({
      callId: 'CALL-001',
      step: 1,
      formData: {},
    })

    // Must still succeed
    expect(result.draftId).toBe('draft:CONTROL:CALL-001')
    expect(typeof result.timestamp).toBe('number')
    // Error should have been logged
    expect(consoleSpy).toHaveBeenCalled()

    consoleSpy.mockRestore()
  })

  it('Test 3: Missing callId → throws 400 "Missing callId"', async () => {
    await expect(
      handleDraftPost({ callId: '', step: 1, formData: {} }),
    ).rejects.toMatchObject({ statusCode: 400, message: 'Missing callId' })

    expect(redisClient.saveDraft).not.toHaveBeenCalled()
  })

  it('Test 4: timestamp in response is a number (not string/Date)', async () => {
    vi.mocked(redisClient.saveDraft).mockResolvedValue(undefined)

    const before = Date.now()
    const result = await handleDraftPost({ callId: 'CALL-002', step: 1, formData: {} })
    const after = Date.now()

    expect(result.timestamp).toBeGreaterThanOrEqual(before)
    expect(result.timestamp).toBeLessThanOrEqual(after)
    expect(result.timestamp).not.toBeNaN()
  })
})
