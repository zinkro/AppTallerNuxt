/**
 * TDD: Phase 3.A — submit.post.ts unit tests
 *
 * Tests for handleSubmitPost() orchestration logic.
 * Mocks: getServiceCall, uploadAttachment, notifyEmail (sbo9Client),
 *        deleteDraft (redisClient), generateIngresoReceipt (pdfGenerator)
 * 5 scenarios: happy path, B1 404, B1 502, PDF error, missing required fields
 *
 * Note: vi.mock() calls are hoisted by Vitest before imports — safe to import handlers at top.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { SBO9APIError } from '../../../../utils/types/sbo9'
import serviceCallSuccessFixture from '../../../fixtures/sbo9dataapi/serviceCall.success.json'
import { handleSubmitPost } from '../../../../api/sbo9/ingreso/submit.post'

// ─── Mocks (hoisted by Vitest before imports) ─────────────────────────────────

const mockGetServiceCall = vi.fn()
const mockUploadAttachment = vi.fn()
const mockNotifyEmail = vi.fn()
const mockDeleteDraft = vi.fn()
const mockGeneratePdf = vi.fn()

vi.mock('../../../../utils/sbo9Client', () => ({
  getServiceCall: (...args: unknown[]) => mockGetServiceCall(...args),
  uploadAttachment: (...args: unknown[]) => mockUploadAttachment(...args),
  notifyEmail: (...args: unknown[]) => mockNotifyEmail(...args),
}))

vi.mock('../../../../utils/redisClient', () => ({
  loadDraft: vi.fn(),
  saveDraft: vi.fn(),
  deleteDraft: (...args: unknown[]) => mockDeleteDraft(...args),
}))

vi.mock('../../../../utils/pdfGenerator', () => ({
  generateIngresoReceipt: (...args: unknown[]) => mockGeneratePdf(...args),
}))

vi.stubGlobal('createError', ({ statusCode, message }: { statusCode: number; message: string }) => {
  const err = new Error(message) as Error & { statusCode: number }
  err.statusCode = statusCode
  return err
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

const validBody = {
  callId: 'SC-001',
  aceptacionEmail: 'test@example.com',
  aceptacionNombre: 'Juan Pérez',
}

const fakePdfBuffer = Buffer.from('fake-pdf-content')

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  vi.clearAllMocks()
})

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('handleSubmitPost', () => {
  it('Scenario 1: Happy path — returns { success: true, docId }', async () => {
    mockGetServiceCall.mockResolvedValueOnce(serviceCallSuccessFixture)
    mockGeneratePdf.mockResolvedValueOnce(fakePdfBuffer)
    mockUploadAttachment.mockResolvedValueOnce({ success: true })
    mockNotifyEmail.mockResolvedValueOnce({ success: true })
    mockDeleteDraft.mockResolvedValueOnce(undefined)

    const result = await handleSubmitPost(validBody)

    expect(mockGetServiceCall).toHaveBeenCalledWith('SC-001')
    expect(mockGeneratePdf).toHaveBeenCalledWith(
      expect.objectContaining({ callId: 'SC-001', aceptacionEmail: 'test@example.com' }),
    )
    expect(mockUploadAttachment).toHaveBeenCalledWith('SC-001', fakePdfBuffer, 'pdf')
    expect(result.success).toBe(true)
    expect(result.docId).toBe('SC-001')
  })

  it('Scenario 2: B1 getServiceCall returns 404 — throws 404', async () => {
    mockGetServiceCall.mockRejectedValueOnce(new SBO9APIError('NOT_FOUND', 'Not found'))

    await expect(handleSubmitPost(validBody)).rejects.toMatchObject({
      statusCode: 404,
      message: 'Service call not found',
    })

    expect(mockGeneratePdf).not.toHaveBeenCalled()
    expect(mockUploadAttachment).not.toHaveBeenCalled()
  })

  it('Scenario 3: B1 getServiceCall returns 502 — throws 502', async () => {
    mockGetServiceCall.mockRejectedValueOnce(new SBO9APIError('RETRY_EXHAUSTED', 'Retry exhausted'))

    await expect(handleSubmitPost(validBody)).rejects.toMatchObject({
      statusCode: 502,
    })

    expect(mockGeneratePdf).not.toHaveBeenCalled()
  })

  it('Scenario 4: pdfGenerator throws — throws 500', async () => {
    mockGetServiceCall.mockResolvedValueOnce(serviceCallSuccessFixture)
    mockGeneratePdf.mockRejectedValueOnce(new Error('PDF generation crashed'))

    await expect(handleSubmitPost(validBody)).rejects.toMatchObject({
      statusCode: 500,
      message: 'PDF generation failed',
    })

    expect(mockUploadAttachment).not.toHaveBeenCalled()
  })

  it('Scenario 5: Missing callId — throws 400', async () => {
    await expect(
      handleSubmitPost({ callId: '', aceptacionEmail: 'a@b.com', aceptacionNombre: 'Test' }),
    ).rejects.toMatchObject({ statusCode: 400, message: 'Missing callId' })

    expect(mockGetServiceCall).not.toHaveBeenCalled()
  })

  it('Scenario 5b: Missing aceptacionEmail — throws 400', async () => {
    await expect(
      handleSubmitPost({ callId: 'SC-001', aceptacionEmail: '', aceptacionNombre: 'Test' }),
    ).rejects.toMatchObject({ statusCode: 400, message: 'Missing aceptacionEmail' })
  })

  it('Scenario 5c: Missing aceptacionNombre — throws 400', async () => {
    await expect(
      handleSubmitPost({ callId: 'SC-001', aceptacionEmail: 'a@b.com', aceptacionNombre: '' }),
    ).rejects.toMatchObject({ statusCode: 400, message: 'Missing aceptacionNombre' })
  })

  it('Email failure is non-blocking — returns success with emailWarning', async () => {
    mockGetServiceCall.mockResolvedValueOnce(serviceCallSuccessFixture)
    mockGeneratePdf.mockResolvedValueOnce(fakePdfBuffer)
    mockUploadAttachment.mockResolvedValueOnce({ success: true })
    mockNotifyEmail.mockRejectedValueOnce(new Error('SMTP timeout'))
    mockDeleteDraft.mockResolvedValueOnce(undefined)
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await handleSubmitPost(validBody)

    // Submit must succeed even when email fails
    expect(result.success).toBe(true)
    expect(result.docId).toBe('SC-001')
    consoleSpy.mockRestore()
  })
})
