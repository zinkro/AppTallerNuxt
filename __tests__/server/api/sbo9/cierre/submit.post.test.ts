/**
 * TDD Phase 3.D — Task 2.7: cierre/submit.post.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * 6 tests covering happy path, notes validation, B1 errors, soft errors
 * Mocks: sbo9Client, redisClient, pdfGenerator
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as sbo9Client from '../../../../../server/utils/sbo9Client'
import * as redisClient from '../../../../../server/utils/redisClient'
import * as pdfGenerator from '../../../../../server/utils/pdfGenerator'
import { SBO9APIError } from '../../../../../server/utils/types/sbo9'
import { handleSubmitPost } from '../../../../../server/api/sbo9/cierre/submit.post'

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
  generateCierreReport: vi.fn(),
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
  notasCierre: 'Vehículo entregado sin daños adicionales.',
}

describe('cierre/submit.post — handleSubmitPost', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(redisClient.deleteDraft).mockResolvedValue(undefined)
  })

  it('Test 1: Happy path (valid notes) → success: true, docId', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateCierreReport).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })

    const result = await handleSubmitPost(validBody)

    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
    expect(sbo9Client.getServiceCall).toHaveBeenCalledWith('CALL-001')
    expect(pdfGenerator.generateCierreReport).toHaveBeenCalled()
    expect(sbo9Client.uploadAttachment).toHaveBeenCalledTimes(1)
  })

  it('Test 2: Empty notes → 400 (blocking)', async () => {
    const body = { ...validBody, notasCierre: '' }

    await expect(handleSubmitPost(body)).rejects.toMatchObject({ statusCode: 400 })
    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 3: Notes > 500 chars → 400 (blocking)', async () => {
    const body = { ...validBody, notasCierre: 'A'.repeat(501) }

    await expect(handleSubmitPost(body)).rejects.toMatchObject({ statusCode: 400 })
    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 4: B1 404 → 404 (blocking)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockRejectedValue(
      new SBO9APIError('NOT_FOUND', 'Not found'),
    )

    await expect(handleSubmitPost(validBody)).rejects.toMatchObject({ statusCode: 404 })
    expect(pdfGenerator.generateCierreReport).not.toHaveBeenCalled()
  })

  it('Test 5: Email fails → 200 with emailWarning (soft)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateCierreReport).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockRejectedValue(new Error('SMTP down'))

    const result = await handleSubmitPost(validBody)

    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
    expect(result.emailWarning).toBe(true)
  })

  it('Test 6: Redis deleteDraft fails → still returns 200 (fire-and-forget)', async () => {
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)
    vi.mocked(pdfGenerator.generateCierreReport).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })
    vi.mocked(redisClient.deleteDraft).mockRejectedValue(new Error('Redis down'))

    const result = await handleSubmitPost(validBody)

    expect(result.success).toBe(true)
    expect(result.docId).toBe('CALL-001')
  })
})
