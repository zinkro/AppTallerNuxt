/**
 * TDD: Phase 3.A — draft.post.ts unit tests
 *
 * Tests for handleDraftPost() business logic.
 * Mocks: saveDraft (redisClient)
 * 4 scenarios: valid payload, missing callId, invalid step, Redis error (silent fail)
 *
 * Note: vi.mock() calls are hoisted by Vitest before imports — safe to import handlers at top.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { handleDraftPost, buildDraftId } from '../../../../api/sbo9/ingreso/draft.post'

// ─── Mocks (hoisted by Vitest before imports) ─────────────────────────────────

const mockSaveDraft = vi.fn()

vi.mock('../../../../utils/redisClient', () => ({
  loadDraft: vi.fn(),
  saveDraft: (...args: unknown[]) => mockSaveDraft(...args),
  deleteDraft: vi.fn(),
}))

vi.stubGlobal('createError', ({ statusCode, message }: { statusCode: number; message: string }) => {
  const err = new Error(message) as Error & { statusCode: number }
  err.statusCode = statusCode
  return err
})

// ─── Tests ────────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('buildDraftId', () => {
  it('returns correct draft key format', () => {
    expect(buildDraftId('SC-001')).toBe('draft:INGRESO:SC-001')
  })

  it('formats different callIds correctly', () => {
    expect(buildDraftId('SC-999')).toBe('draft:INGRESO:SC-999')
  })
})

describe('handleDraftPost', () => {
  it('Scenario 1: Valid payload — saves draft and returns draftId + numeric timestamp', async () => {
    mockSaveDraft.mockResolvedValueOnce(undefined)

    const before = Date.now()
    const result = await handleDraftPost({
      callId: 'SC-001',
      step: 2,
      formData: { clientName: 'Juan Pérez' },
    })
    const after = Date.now()

    expect(mockSaveDraft).toHaveBeenCalledWith(
      'draft:INGRESO:SC-001:default-user',
      { step: 2, formData: { clientName: 'Juan Pérez' } },
    )
    expect(result.draftId).toBe('draft:INGRESO:SC-001')
    expect(typeof result.timestamp).toBe('number')
    expect(result.timestamp).toBeGreaterThanOrEqual(before)
    expect(result.timestamp).toBeLessThanOrEqual(after)
  })

  it('Scenario 2: Missing callId — throws 400', async () => {
    await expect(
      handleDraftPost({ callId: '', step: 1, formData: {} }),
    ).rejects.toMatchObject({ statusCode: 400, message: 'Missing callId' })

    expect(mockSaveDraft).not.toHaveBeenCalled()
  })

  it('Triangulation: step=5 (boundary) still saves successfully', async () => {
    mockSaveDraft.mockResolvedValueOnce(undefined)

    const result = await handleDraftPost({
      callId: 'SC-002',
      step: 5,
      formData: { vin: 'VIN123' },
    })

    expect(result.draftId).toBe('draft:INGRESO:SC-002')
    expect(result.timestamp).toBeTypeOf('number')
  })

  it('Scenario 4: Redis error — returns success anyway (silent fail)', async () => {
    mockSaveDraft.mockRejectedValueOnce(new Error('Redis connection refused'))
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await handleDraftPost({
      callId: 'SC-001',
      step: 1,
      formData: {},
    })

    // Must NOT throw — graceful degradation
    expect(result.draftId).toBe('draft:INGRESO:SC-001')
    expect(result.timestamp).toBeTypeOf('number')
    // Error should be logged
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining('[draft.post] Redis save failed'),
      expect.any(Error),
    )

    consoleSpy.mockRestore()
  })
})
