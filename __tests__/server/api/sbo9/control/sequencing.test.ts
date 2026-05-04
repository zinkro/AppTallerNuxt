/**
 * TDD Phase 3.E — Task 2.5-2.8: CONTROL submit sequencing tests
 * Verify that CONTROL is blocked when INGRESO not submitted
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as sbo9Client from '../../../../../server/utils/sbo9Client'
import * as redisClient from '../../../../../server/utils/redisClient'
import * as pdfGenerator from '../../../../../server/utils/pdfGenerator'
import * as formSequencer from '../../../../../server/utils/formSequencer'
import { handleSubmitPost } from '../../../../../server/api/sbo9/control/submit.post'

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
vi.mock('../../../../../server/utils/formSequencer', () => ({
  canSubmitForm: vi.fn(),
  markFormSubmitted: vi.fn(),
  FORM_SEQUENCE: { INGRESO: null, CONTROL: 'INGRESO', ENTREGA: 'CONTROL', CIERRE: 'ENTREGA' },
}))

const validBody = {
  callId: 'CALL-001',
  inputControl01: 'ok',
  inputControl02: 'ok',
  inputControl03: 'ok',
  inputControl04: 'ok',
  inputControl05: 'ok',
  inputControl06: 'ok',
  inputControl07: 'ok',
  inputControl08: 'ok',
  inputControl09: 'ok',
  inputControl10: 'ok',
}

describe('control/submit.post — sequencing', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 422 when INGRESO not submitted', async () => {
    vi.mocked(formSequencer.canSubmitForm).mockResolvedValue({
      allowed: false,
      blockingForm: 'INGRESO',
    })

    await expect(
      handleSubmitPost(validBody, 'user-1', {} as never),
    ).rejects.toMatchObject({
      statusCode: 422,
    })

    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('proceeds normally when INGRESO is submitted', async () => {
    vi.mocked(formSequencer.canSubmitForm).mockResolvedValue({ allowed: true })
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue({
      callId: 'CALL-001',
      clientName: 'Juan',
      clientRut: '12345678-9',
      vehiclePlate: 'AB12',
      vehicleModel: 'Toyota',
      mileage: 1000,
      status: 'OPEN',
      createdAt: '2026-01-01',
    })
    vi.mocked(pdfGenerator.generateControlReport).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })
    vi.mocked(redisClient.deleteDraft).mockResolvedValue(undefined)
    vi.mocked(formSequencer.markFormSubmitted).mockResolvedValue(undefined)

    const result = await handleSubmitPost(validBody, 'user-1', {} as never)
    expect(result.success).toBe(true)
  })

  it('marks CONTROL as submitted after success', async () => {
    vi.mocked(formSequencer.canSubmitForm).mockResolvedValue({ allowed: true })
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue({
      callId: 'CALL-001',
      clientName: 'Juan',
      clientRut: '12345678-9',
      vehiclePlate: 'AB12',
      vehicleModel: 'Toyota',
      mileage: 1000,
      status: 'OPEN',
      createdAt: '2026-01-01',
    })
    vi.mocked(pdfGenerator.generateControlReport).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })
    vi.mocked(redisClient.deleteDraft).mockResolvedValue(undefined)
    vi.mocked(formSequencer.markFormSubmitted).mockResolvedValue(undefined)

    await handleSubmitPost(validBody, 'user-1', {} as never)
    expect(formSequencer.markFormSubmitted).toHaveBeenCalledWith('CONTROL', 'CALL-001', 'user-1', expect.anything())
  })
})
