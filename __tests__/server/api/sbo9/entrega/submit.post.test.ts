/**
 * TDD Phase 3.C — Task 2.7: entrega/submit.post.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * 7 tests covering happy path, validation, B1 errors, soft errors
 * Mocks: sbo9Client, redisClient, pdfGenerator
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as sbo9Client from '../../../../../server/utils/sbo9Client'
import * as redisClient from '../../../../../server/utils/redisClient'
import * as pdfGenerator from '../../../../../server/utils/pdfGenerator'
import { SBO9APIError } from '../../../../../server/utils/types/sbo9'
import { handleSubmitPost } from '../../../../../server/api/sbo9/entrega/submit.post'

// ─── Mocks ────────────────────────────────────────────────────────────────────
vi.mock('../../../../../server/utils/sbo9Client', () => ({
  getServiceCall: vi.fn(),
  uploadAttachment: vi.fn(),
  notifyEmail: vi.fn(),
}))

vi.mock('../../../../../server/utils/redisClient', () => ({
  deleteDraft: vi.fn(),
}))

vi.mock('../../../../../server/utils/pdfGenerator', () => ({
  generateEntregaReceipt: vi.fn(),
}))

vi.stubGlobal('readMultipartFormData', vi.fn())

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

const validSignature = {
  mimetype: 'image/png',
  size: 500 * 1024, // 500KB
  data: Buffer.from('fake-signature'),
}

const validBody = {
  callId: 'CALL-001',
  deliveryNotes: 'Vehículo entregado sin novedades',
  FirmaCliente: validSignature,
}

describe('entrega/submit.post — handleSubmitPost', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(redisClient.deleteDraft).mockResolvedValue(undefined)
  })

  it('Test 1: Happy path (valid deliveryNotes, valid signature) → 200', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateEntregaReceipt).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })

    const result = await handleSubmitPost(validBody)

    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
    expect(sbo9Client.getServiceCall).toHaveBeenCalledWith('CALL-001')
    expect(pdfGenerator.generateEntregaReceipt).toHaveBeenCalled()
    // PDF upload (blocking) + signature upload (soft)
    expect(sbo9Client.uploadAttachment).toHaveBeenCalledTimes(2)
  })

  it('Test 2: Invalid MIME (PDF signature) → 400', async () => {
    const body = {
      ...validBody,
      FirmaCliente: { mimetype: 'application/pdf', size: 100, data: Buffer.from('x') },
    }

    await expect(handleSubmitPost(body)).rejects.toMatchObject({ statusCode: 400 })
    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 3: Signature > 2MB → 413', async () => {
    const body = {
      ...validBody,
      FirmaCliente: { mimetype: 'image/jpeg', size: 3 * 1024 * 1024, data: Buffer.from('big') },
    }

    await expect(handleSubmitPost(body)).rejects.toMatchObject({ statusCode: 413 })
    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 4: B1 404 → 404 (blocking)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockRejectedValue(
      new SBO9APIError('NOT_FOUND', 'Not found'),
    )

    await expect(handleSubmitPost(validBody)).rejects.toMatchObject({ statusCode: 404 })
    expect(pdfGenerator.generateEntregaReceipt).not.toHaveBeenCalled()
  })

  it('Test 5: B1 502 on PDF upload → 502 (blocking)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateEntregaReceipt).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockRejectedValue(
      new SBO9APIError('RETRY_EXHAUSTED', 'Upload failed'),
    )

    await expect(handleSubmitPost(validBody)).rejects.toMatchObject({ statusCode: 502 })
  })

  it('Test 6: Signature upload fails (502) → 200 with signatureWarning (soft)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateEntregaReceipt).mockResolvedValue(Buffer.from('pdf'))
    // First call (PDF upload) succeeds, second call (signature) fails
    vi.mocked(sbo9Client.uploadAttachment)
      .mockResolvedValueOnce({ success: true })
      .mockRejectedValueOnce(new Error('Signature upload failed'))
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })

    const result = await handleSubmitPost(validBody)

    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
    expect(result.signatureWarning).toBe(true)
  })

  it('Test 7: Email fails → 200 with emailWarning (soft)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateEntregaReceipt).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockRejectedValue(new Error('SMTP down'))

    const result = await handleSubmitPost(validBody)

    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
    expect(result.emailWarning).toBe(true)
  })
})
