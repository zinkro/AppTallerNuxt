/**
 * TDD Phase 3.C — Task 2.4: entrega/draft.post.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * Mocks: redisClient
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as redisClient from '../../../../../server/utils/redisClient'
import {
  buildEntregaDraftId,
  handleDraftPost,
} from '../../../../../server/api/sbo9/entrega/draft.post'

// ─── Mocks (hoisted by Vitest) ────────────────────────────────────────────────
vi.mock('../../../../../server/utils/redisClient', () => ({
  saveDraft: vi.fn(),
}))

describe('entrega/draft.post — buildEntregaDraftId', () => {
  it('builds correct draft key from callId', () => {
    expect(buildEntregaDraftId('CALL-001')).toBe('draft:ENTREGA:CALL-001')
  })

  it('includes callId verbatim in key', () => {
    expect(buildEntregaDraftId('MY-CALL-XYZ')).toBe('draft:ENTREGA:MY-CALL-XYZ')
  })
})

describe('entrega/draft.post — handleDraftPost', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('Test 1: Save draft to Redis → 200 { draftId, timestamp }', async () => {
    vi.mocked(redisClient.saveDraft).mockResolvedValue(undefined)

    const result = await handleDraftPost({
      callId: 'CALL-001',
      formData: { deliveryNotes: 'todo ok' },
    })

    expect(result.draftId).toBe('draft:ENTREGA:CALL-001')
    expect(typeof result.timestamp).toBe('number')
    expect(redisClient.saveDraft).toHaveBeenCalledWith(
      'draft:ENTREGA:CALL-001:default-user',
      { formData: { deliveryNotes: 'todo ok' } },
    )
  })

  it('Test 2: Redis down → 200 (no-op fallback)', async () => {
    vi.mocked(redisClient.saveDraft).mockRejectedValue(new Error('Redis connection error'))

    const result = await handleDraftPost({
      callId: 'CALL-002',
      formData: {},
    })

    // Must still return valid response (graceful degradation)
    expect(result.draftId).toBe('draft:ENTREGA:CALL-002')
    expect(typeof result.timestamp).toBe('number')
  })

  it('Test 3: Missing callId → 400', async () => {
    await expect(handleDraftPost({ callId: '', formData: {} })).rejects.toMatchObject({
      statusCode: 400,
      message: 'Missing callId',
    })

    await expect(
      handleDraftPost({ callId: undefined as unknown as string, formData: {} }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Missing callId',
    })
  })

  it('Test 4: Concurrent saves (isolation)', async () => {
    vi.mocked(redisClient.saveDraft).mockResolvedValue(undefined)

    const [r1, r2] = await Promise.all([
      handleDraftPost({ callId: 'CALL-AAA', formData: { notes: 'A' } }),
      handleDraftPost({ callId: 'CALL-BBB', formData: { notes: 'B' } }),
    ])

    expect(r1.draftId).toBe('draft:ENTREGA:CALL-AAA')
    expect(r2.draftId).toBe('draft:ENTREGA:CALL-BBB')

    const calls = vi.mocked(redisClient.saveDraft).mock.calls
    expect(calls[0][0]).toBe('draft:ENTREGA:CALL-AAA:default-user')
    expect(calls[1][0]).toBe('draft:ENTREGA:CALL-BBB:default-user')
  })
})
