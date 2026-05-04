/**
 * TDD Phase 3.B — Task 2.7: control/submit.post.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * Mocks: sbo9Client, redisClient, pdfGenerator
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as sbo9Client from '../../../../../server/utils/sbo9Client'
import * as redisClient from '../../../../../server/utils/redisClient'
import * as pdfGenerator from '../../../../../server/utils/pdfGenerator'
import { SBO9APIError } from '../../../../../server/utils/types/sbo9'
import { handleSubmitPost } from '../../../../../server/api/sbo9/control/submit.post'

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
  generateControlReport: vi.fn(),
}))

// ─── Mock readMultipartFormData (Nuxt H3 global) ──────────────────────────────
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

const validFormData = {
  callId: 'CALL-001',
  inputControl01: 'check',
  inputControl02: 'check',
  inputControl03: 'ninguno',
  inputControl04: 'check',
  inputControl05: 'check',
  inputControl06: 'ninguno',
  inputControl07: 'check',
  inputControl08: 'check',
  inputControl09: 'ninguno',
  inputControl10: 'si',
  foto: {
    mimetype: 'image/jpeg',
    size: 1024 * 1024, // 1MB
    data: Buffer.from('fake-photo'),
  },
}

describe('control/submit.post — handleSubmitPost', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(redisClient.deleteDraft).mockResolvedValue(undefined)
  })

  it('Test 1: Happy path (valid form + valid photo) → 200 { success: true, docId }', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateControlReport).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })

    const result = await handleSubmitPost(validFormData)

    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
    expect(sbo9Client.getServiceCall).toHaveBeenCalledWith('CALL-001')
    expect(pdfGenerator.generateControlReport).toHaveBeenCalled()
    // PDF upload (blocking) + photo upload (soft)
    expect(sbo9Client.uploadAttachment).toHaveBeenCalledTimes(2)
  })

  it('Test 2: Invalid MIME (PDF photo) → 400 "Invalid photo format"', async () => {
    const body = {
      ...validFormData,
      foto: { mimetype: 'application/pdf', size: 1024, data: Buffer.from('fake') },
    }

    await expect(handleSubmitPost(body)).rejects.toMatchObject({
      statusCode: 400,
    })

    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 3: Photo > 5MB → 413 "Photo too large"', async () => {
    const body = {
      ...validFormData,
      foto: { mimetype: 'image/jpeg', size: 6 * 1024 * 1024, data: Buffer.from('big') },
    }

    await expect(handleSubmitPost(body)).rejects.toMatchObject({
      statusCode: 413,
    })

    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 4: B1 getServiceCall 404 → 404 (BLOCKING)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockRejectedValue(
      new SBO9APIError('NOT_FOUND', 'Not found'),
    )

    await expect(handleSubmitPost(validFormData)).rejects.toMatchObject({
      statusCode: 404,
    })

    expect(pdfGenerator.generateControlReport).not.toHaveBeenCalled()
  })

  it('Test 5: PDF upload to B1 fails → 502 (BLOCKING)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateControlReport).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockRejectedValue(
      new SBO9APIError('RETRY_EXHAUSTED', 'Upload failed'),
    )

    await expect(handleSubmitPost(validFormData)).rejects.toMatchObject({
      statusCode: 502,
    })
  })

  it('Test 6: Photo upload fails → 200 with photoUploaded: false (SOFT error)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateControlReport).mockResolvedValue(Buffer.from('pdf'))
    // First call (PDF upload) succeeds, second call (photo) fails
    vi.mocked(sbo9Client.uploadAttachment)
      .mockResolvedValueOnce({ success: true })
      .mockRejectedValueOnce(new Error('Photo upload failed'))
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })

    const result = await handleSubmitPost(validFormData)

    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
    expect(result.photoUploaded).toBe(false)
  })

  it('Test 7: Email fails → 200 with emailWarning (SOFT error)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateControlReport).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockRejectedValue(new Error('SMTP down'))

    const result = await handleSubmitPost(validFormData)

    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
    expect(result.emailWarning).toBe(true)
  })
})
