/**
 * TDD Phase 3.A — Task 2.4: draft.post.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * Mocks: redisClient (no real Redis)
 * Note: vi.mock() is hoisted by Vitest — placement after imports is safe.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as redisClient from '../../../../../server/utils/redisClient'
import {
  buildDraftId,
  handleDraftPost,
} from '../../../../../server/api/sbo9/ingreso/draft.post'

// ─── Mocks (hoisted by Vitest) ────────────────────────────────────────────────
vi.mock('../../../../../server/utils/redisClient', () => ({
  saveDraft: vi.fn(),
}))

describe('draft.post — buildDraftId', () => {
  it('builds correct draft key from callId', () => {
    expect(buildDraftId('CALL-001')).toBe('draft:INGRESO:CALL-001')
  })

  it('includes callId verbatim in key', () => {
    expect(buildDraftId('MY-CALL-XYZ')).toBe('draft:INGRESO:MY-CALL-XYZ')
  })
})

describe('draft.post — handleDraftPost', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('Test 1: Save draft to Redis → 200 { draftId, timestamp }', async () => {
    vi.mocked(redisClient.saveDraft).mockResolvedValue(undefined)

    const result = await handleDraftPost({
      callId: 'CALL-001',
      step: 1,
      formData: { clientName: 'Juan' },
    })

    expect(result.draftId).toBe('draft:INGRESO:CALL-001')
    expect(typeof result.timestamp).toBe('number')
    expect(redisClient.saveDraft).toHaveBeenCalledWith(
      'draft:INGRESO:CALL-001:default-user',
      { step: 1, formData: { clientName: 'Juan' } },
    )
  })

  it('Test 2: Redis down (throws) → 200 silently, still returns response', async () => {
    vi.mocked(redisClient.saveDraft).mockRejectedValue(new Error('Redis connection error'))

    const result = await handleDraftPost({
      callId: 'CALL-002',
      step: 2,
      formData: {},
    })

    // Must still return valid response (graceful degradation)
    expect(result.draftId).toBe('draft:INGRESO:CALL-002')
    expect(typeof result.timestamp).toBe('number')
  })

  it('Test 3: Missing callId in body → 400 "Missing callId"', async () => {
    await expect(handleDraftPost({ callId: '', step: 1, formData: {} })).rejects.toMatchObject({
      statusCode: 400,
      message: 'Missing callId',
    })

    await expect(
      handleDraftPost({ callId: undefined as unknown as string, step: 1, formData: {} }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Missing callId',
    })
  })

  it('Test 4: Concurrent saves with different callIds maintain isolation', async () => {
    vi.mocked(redisClient.saveDraft).mockResolvedValue(undefined)

    const [r1, r2] = await Promise.all([
      handleDraftPost({ callId: 'CALL-AAA', step: 1, formData: { name: 'A' } }),
      handleDraftPost({ callId: 'CALL-BBB', step: 2, formData: { name: 'B' } }),
    ])

    expect(r1.draftId).toBe('draft:INGRESO:CALL-AAA')
    expect(r2.draftId).toBe('draft:INGRESO:CALL-BBB')

    const calls = vi.mocked(redisClient.saveDraft).mock.calls
    expect(calls[0][0]).toBe('draft:INGRESO:CALL-AAA:default-user')
    expect(calls[1][0]).toBe('draft:INGRESO:CALL-BBB:default-user')
  })
})
