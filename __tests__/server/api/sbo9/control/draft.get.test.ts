/**
 * TDD Phase 3.B — Task 2.1: control/draft.get.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * Mocks: sbo9Client, redisClient
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as sbo9Client from '../../../../../server/utils/sbo9Client'
import * as redisClient from '../../../../../server/utils/redisClient'
import { SBO9APIError } from '../../../../../server/utils/types/sbo9'
import {
  handleDraftGet,
  mapServiceCallToFormData,
} from '../../../../../server/api/sbo9/control/draft.get'

// ─── Mocks ────────────────────────────────────────────────────────────────────
vi.mock('../../../../../server/utils/sbo9Client', () => ({
  getServiceCall: vi.fn(),
}))

vi.mock('../../../../../server/utils/redisClient', () => ({
  loadDraft: vi.fn(),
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
  insurer: 'HDI Seguros',
}

describe('control/draft.get — mapServiceCallToFormData', () => {
  it('maps ServiceCall fields including insurer to CONTROL form shape', () => {
    const result = mapServiceCallToFormData(mockServiceCall)
    expect(result.callId).toBe('CALL-001')
    expect(result.clientName).toBe('Juan Pérez')
    expect(result.vehiclePlate).toBe('ABCD12')
    expect(result.insurer).toBe('HDI Seguros')
  })

  it('maps ServiceCall without insurer — insurer is undefined', () => {
    const sc = { ...mockServiceCall }
    delete (sc as Record<string, unknown>).insurer
    const result = mapServiceCallToFormData(sc)
    expect(result.callId).toBe('CALL-001')
    expect(result.insurer).toBeUndefined()
  })
})

describe('control/draft.get — handleDraftGet', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('Test 1: Redis hit → returns cached draft, skips B1', async () => {
    const redisDraft = { callId: 'CALL-001', step: 1, formData: { inputControl01: 'check' } }
    vi.mocked(redisClient.loadDraft).mockResolvedValue(redisDraft)

    const result = await handleDraftGet('CALL-001')

    expect(result.callId).toBe('CALL-001')
    expect(result.step).toBe(1)
    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 2: Redis miss → falls back to B1, maps to form data', async () => {
    vi.mocked(redisClient.loadDraft).mockResolvedValue(null)
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)

    const result = await handleDraftGet('CALL-001')

    expect(result.callId).toBe('CALL-001')
    expect(result.clientName).toBe('Juan Pérez')
    expect(sbo9Client.getServiceCall).toHaveBeenCalledWith('CALL-001')
  })

  it('Test 3: Missing callId → throws 400 "Missing callId"', async () => {
    await expect(handleDraftGet('')).rejects.toMatchObject({
      statusCode: 400,
      message: 'Missing callId',
    })
    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 4: B1 404 → throws 404 "Service call not found"', async () => {
    vi.mocked(redisClient.loadDraft).mockResolvedValue(null)
    vi.mocked(sbo9Client.getServiceCall).mockRejectedValue(
      new SBO9APIError('NOT_FOUND', 'Not found'),
    )

    await expect(handleDraftGet('CALL-001')).rejects.toMatchObject({
      statusCode: 404,
      message: 'Service call not found',
    })
  })

  it('Test 5: B1 502 → throws 502 "B1 service unavailable"', async () => {
    vi.mocked(redisClient.loadDraft).mockResolvedValue(null)
    vi.mocked(sbo9Client.getServiceCall).mockRejectedValue(
      new SBO9APIError('RETRY_EXHAUSTED', 'Exhausted retries'),
    )

    await expect(handleDraftGet('CALL-001')).rejects.toMatchObject({
      statusCode: 502,
      message: 'B1 service unavailable',
    })
  })
})
