/**
 * TDD Phase 3.A — Task 2.7: submit.post.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * Mocks: sbo9Client, redisClient, pdfGenerator
 * Note: vi.mock() is hoisted by Vitest — placement after imports is safe.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as sbo9Client from '../../../../../server/utils/sbo9Client'
import * as redisClient from '../../../../../server/utils/redisClient'
import * as pdfGenerator from '../../../../../server/utils/pdfGenerator'
import { SBO9APIError } from '../../../../../server/utils/types/sbo9'
import { handleSubmitPost } from '../../../../../server/api/sbo9/ingreso/submit.post'

// ─── Mocks (hoisted by Vitest) ────────────────────────────────────────────────
vi.mock('../../../../../server/utils/sbo9Client', () => ({
  getServiceCall: vi.fn(),
  uploadAttachment: vi.fn(),
  notifyEmail: vi.fn(),
}))

vi.mock('../../../../../server/utils/redisClient', () => ({
  deleteDraft: vi.fn(),
}))

vi.mock('../../../../../server/utils/pdfGenerator', () => ({
  generateIngresoReceipt: vi.fn(),
}))

const mockServiceCall = {
  callId: 'CALL-001',
  clientName: 'Juan Pérez',
  clientRut: '12345678-9',
  vehiclePlate: 'ABCD12',
  vehicleModel: 'Toyota Yaris',
  mileage: 45000,
  status: 'OPEN',
  createdAt: '2026-01-01T00:00:00.000Z',
}

const validBody = {
  callId: 'CALL-001',
  aceptacionEmail: 'cliente@test.cl',
  aceptacionNombre: 'Juan Pérez',
  clientRut: '12345678-9',
  vehiclePlate: 'ABCD12',
}

describe('submit.post — handleSubmitPost', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('Test 1: Happy path → 200 { success: true, docId: callId }', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateIngresoReceipt).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })
    vi.mocked(redisClient.deleteDraft).mockResolvedValue(undefined)

    const result = await handleSubmitPost(validBody)

    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
    expect(sbo9Client.getServiceCall).toHaveBeenCalledWith('CALL-001')
    expect(pdfGenerator.generateIngresoReceipt).toHaveBeenCalled()
    expect(sbo9Client.uploadAttachment).toHaveBeenCalledWith('CALL-001', expect.any(Buffer), 'pdf')
  })

  it('Test 2: B1 ServiceCall 404 → 404 "Service call not found" (blocking)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockRejectedValue(
      new SBO9APIError('NOT_FOUND', 'Service call not found'),
    )

    await expect(handleSubmitPost(validBody)).rejects.toMatchObject({
      statusCode: 404,
      message: 'Service call not found',
    })

    // Ensure PDF was NOT generated (blocking stop)
    expect(pdfGenerator.generateIngresoReceipt).not.toHaveBeenCalled()
  })

  it('Test 3: B1 ServiceCall 502 → 502 "B1 service unavailable" (blocking)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockRejectedValue(
      new SBO9APIError('RETRY_EXHAUSTED', 'Exhausted 3 retries (502)'),
    )

    await expect(handleSubmitPost(validBody)).rejects.toMatchObject({
      statusCode: 502,
      message: 'B1 service unavailable',
    })
  })

  it('Test 4: PDF generation fails → 500 "PDF generation failed"', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateIngresoReceipt).mockRejectedValue(new Error('PDF lib crashed'))

    await expect(handleSubmitPost(validBody)).rejects.toMatchObject({
      statusCode: 500,
      message: 'PDF generation failed',
    })

    expect(sbo9Client.uploadAttachment).not.toHaveBeenCalled()
  })

  it('Test 5: Email notification fails → 200 with emailWarning flag (non-blocking)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateIngresoReceipt).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockRejectedValue(new Error('SMTP unavailable'))
    vi.mocked(redisClient.deleteDraft).mockResolvedValue(undefined)

    const result = await handleSubmitPost(validBody)

    // Must still succeed
    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
    expect(result.emailWarning).toBe(true)
  })

  it('Test 6: Missing required field aceptacionEmail → 400 validation error', async () => {
    const body = { ...validBody, aceptacionEmail: '' }

    await expect(handleSubmitPost(body)).rejects.toMatchObject({
      statusCode: 400,
    })

    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 7: Missing required field aceptacionNombre → 400 validation error', async () => {
    const body = { ...validBody, aceptacionNombre: '   ' } // whitespace only

    await expect(handleSubmitPost(body)).rejects.toMatchObject({
      statusCode: 400,
    })
  })
})
