/**
 * TDD Phase 3.D — Task 2.4: cierre/draft.post.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * Mocks: redisClient
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as redisClient from '../../../../../server/utils/redisClient'
import { handleDraftPost } from '../../../../../server/api/sbo9/cierre/draft.post'

// ─── Mocks ────────────────────────────────────────────────────────────────────
vi.mock('../../../../../server/utils/redisClient', () => ({
  saveDraft: vi.fn(),
}))

describe('cierre/draft.post — handleDraftPost', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('Test 1: Save draft to Redis → 200 { draftId, timestamp }', async () => {
    vi.mocked(redisClient.saveDraft).mockResolvedValue(undefined)

    const result = await handleDraftPost({ callId: 'CALL-001', formData: { notasCierre: 'ok' } })

    expect(result.draftId).toContain('CALL-001')
    expect(typeof result.timestamp).toBe('number')
    expect(redisClient.saveDraft).toHaveBeenCalled()
  })

  it('Test 2: Redis down → 200 (graceful no-op fallback)', async () => {
    vi.mocked(redisClient.saveDraft).mockRejectedValue(new Error('Redis connection refused'))

    const result = await handleDraftPost({ callId: 'CALL-002', formData: {} })

    // Must still return success — Redis failure is non-blocking
    expect(result.draftId).toContain('CALL-002')
    expect(typeof result.timestamp).toBe('number')
  })

  it('Test 3: Missing callId → 400', async () => {
    await expect(handleDraftPost({ callId: '', formData: {} })).rejects.toMatchObject({
      statusCode: 400,
      message: 'Missing callId',
    })
  })
})
