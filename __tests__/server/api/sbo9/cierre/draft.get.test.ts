/**
 * TDD Phase 3.D — Task 2.1: cierre/draft.get.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * Mocks: sbo9Client, redisClient
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as sbo9Client from '../../../../../server/utils/sbo9Client'
import * as redisClient from '../../../../../server/utils/redisClient'
import { SBO9APIError } from '../../../../../server/utils/types/sbo9'
import { handleDraftGet } from '../../../../../server/api/sbo9/cierre/draft.get'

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
}

describe('cierre/draft.get — handleDraftGet', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('Test 1: Load from Redis draft (happy path)', async () => {
    const redisDraft = { callId: 'CALL-001', notasCierre: 'draft notas' }
    vi.mocked(redisClient.loadDraft).mockResolvedValue(redisDraft)

    const result = await handleDraftGet('CALL-001')

    expect(result.callId).toBe('CALL-001')
    expect(result.notasCierre).toBe('draft notas')
    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 2: Load from B1 when no Redis draft', async () => {
    vi.mocked(redisClient.loadDraft).mockResolvedValue(null)
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)

    const result = await handleDraftGet('CALL-001')

    expect(result.callId).toBe('CALL-001')
    expect(result.clientName).toBe('Juan Pérez')
    expect(sbo9Client.getServiceCall).toHaveBeenCalledWith('CALL-001')
  })

  it('Test 3: B1 404 → 404 response', async () => {
    vi.mocked(redisClient.loadDraft).mockResolvedValue(null)
    vi.mocked(sbo9Client.getServiceCall).mockRejectedValue(
      new SBO9APIError('NOT_FOUND', 'Not found'),
    )

    await expect(handleDraftGet('CALL-001')).rejects.toMatchObject({
      statusCode: 404,
      message: 'Service call not found',
    })
  })

  it('Test 4: Missing callId query param → 400', async () => {
    await expect(handleDraftGet('')).rejects.toMatchObject({
      statusCode: 400,
      message: 'Missing callId',
    })
  })
})
