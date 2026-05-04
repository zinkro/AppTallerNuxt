/**
 * TDD Phase 3.E — Task 2.1-2.4: INGRESO submit sequencing tests
 * INGRESO is always allowed but should mark itself as submitted
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as sbo9Client from '../../../../../server/utils/sbo9Client'
import * as redisClient from '../../../../../server/utils/redisClient'
import * as pdfGenerator from '../../../../../server/utils/pdfGenerator'
import * as formSequencer from '../../../../../server/utils/formSequencer'
import { handleSubmitPost } from '../../../../../server/api/sbo9/ingreso/submit.post'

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
vi.mock('../../../../../server/utils/formSequencer', () => ({
  canSubmitForm: vi.fn(),
  markFormSubmitted: vi.fn(),
  FORM_SEQUENCE: { INGRESO: null, CONTROL: 'INGRESO', ENTREGA: 'CONTROL', CIERRE: 'ENTREGA' },
}))

const validBody = {
  callId: 'CALL-001',
  aceptacionEmail: 'cliente@test.cl',
  aceptacionNombre: 'Juan Pérez',
}

describe('ingreso/submit.post — sequencing', () => {
  beforeEach(() => vi.clearAllMocks())

  it('INGRESO is always allowed (no prerequisite check blocks it)', async () => {
    vi.mocked(formSequencer.canSubmitForm).mockResolvedValue({ allowed: true })
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue({
      callId: 'CALL-001', clientName: 'Juan', clientRut: '12345678-9',
      vehiclePlate: 'AB12', vehicleModel: 'Toyota', mileage: 1000,
      status: 'OPEN', createdAt: '2026-01-01',
    })
    vi.mocked(pdfGenerator.generateIngresoReceipt).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })
    vi.mocked(redisClient.deleteDraft).mockResolvedValue(undefined)
    vi.mocked(formSequencer.markFormSubmitted).mockResolvedValue(undefined)

    const result = await handleSubmitPost(validBody, 'user-1', {} as never)
    expect(result.success).toBe(true)
  })

  it('marks INGRESO as submitted after success', async () => {
    vi.mocked(formSequencer.canSubmitForm).mockResolvedValue({ allowed: true })
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue({
      callId: 'CALL-001', clientName: 'Juan', clientRut: '12345678-9',
      vehiclePlate: 'AB12', vehicleModel: 'Toyota', mileage: 1000,
      status: 'OPEN', createdAt: '2026-01-01',
    })
    vi.mocked(pdfGenerator.generateIngresoReceipt).mockResolvedValue(Buffer.from('pdf'))
    vi.mocked(sbo9Client.uploadAttachment).mockResolvedValue({ success: true })
    vi.mocked(sbo9Client.notifyEmail).mockResolvedValue({ success: true })
    vi.mocked(redisClient.deleteDraft).mockResolvedValue(undefined)
    vi.mocked(formSequencer.markFormSubmitted).mockResolvedValue(undefined)

    await handleSubmitPost(validBody, 'user-1', {} as never)
    expect(formSequencer.markFormSubmitted).toHaveBeenCalledWith('INGRESO', 'CALL-001', 'user-1', expect.anything())
  })
})
