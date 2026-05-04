/**
 * TDD Phase 3.A — Task 2.1: draft.get.ts unit tests
 * RED → GREEN → REFACTOR
 *
 * Mocks: sbo9Client, redisClient (no real HTTP/Redis)
 * Note: vi.mock() is hoisted by Vitest — placement after imports is safe.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as sbo9Client from '../../../../../server/utils/sbo9Client'
import * as redisClient from '../../../../../server/utils/redisClient'
import { SBO9APIError } from '../../../../../server/utils/types/sbo9'
import {
  mapServiceCallToFormData,
  handleDraftGet,
} from '../../../../../server/api/sbo9/ingreso/draft.get'

// ─── Mocks (hoisted by Vitest) ────────────────────────────────────────────────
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
  itemCode: 'ITEM-X',
  serialNumber: 'SN-001',
  color: 'Blanco',
  year: 2020,
  vin: 'VIN123',
}

describe('draft.get — mapServiceCallToFormData', () => {
  it('maps ServiceCall fields to INGRESO form shape', () => {
    const result = mapServiceCallToFormData(mockServiceCall)
    expect(result.callId).toBe('CALL-001')
    expect(result.clientName).toBe('Juan Pérez')
    expect(result.clientRut).toBe('12345678-9')
    expect(result.vehiclePlate).toBe('ABCD12')
    expect(result.vehicleModel).toBe('Toyota Yaris')
    expect(result.mileage).toBe(45000)
    expect(result.itemCode).toBe('ITEM-X')
    expect(result.color).toBe('Blanco')
    expect(result.year).toBe(2020)
    expect(result.vin).toBe('VIN123')
  })

  it('maps ServiceCall without optional fields (undefined values)', () => {
    const minimal = {
      callId: 'CALL-002',
      clientName: 'María',
      clientRut: '99999999-9',
      vehiclePlate: 'XX00',
      vehicleModel: 'Honda',
      mileage: 0,
      status: 'OPEN',
      createdAt: '2026-01-01T00:00:00.000Z',
    }
    const result = mapServiceCallToFormData(minimal)
    expect(result.callId).toBe('CALL-002')
    expect(result.itemCode).toBeUndefined()
    expect(result.vin).toBeUndefined()
  })
})

describe('draft.get — handleDraftGet', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('Test 1: Load from Redis draft → 200 with merged data', async () => {
    const redisDraft = { callId: 'CALL-001', step: 2, formData: { notes: 'test note' } }
    vi.mocked(redisClient.loadDraft).mockResolvedValue(redisDraft)

    const result = await handleDraftGet('CALL-001')

    expect(result.callId).toBe('CALL-001')
    expect(result.step).toBe(2)
    expect(result.formData).toEqual({ notes: 'test note' })
    // Should NOT call B1 when draft exists
    expect(sbo9Client.getServiceCall).not.toHaveBeenCalled()
  })

  it('Test 2: Load from B1 when no Redis draft → 200 with B1 fields mapped', async () => {
    vi.mocked(redisClient.loadDraft).mockResolvedValue(null)
    vi.mocked(sbo9Client.getServiceCall).mockResolvedValue(mockServiceCall)

    const result = await handleDraftGet('CALL-001')

    expect(result.callId).toBe('CALL-001')
    expect(result.clientName).toBe('Juan Pérez')
    expect(result.clientRut).toBe('12345678-9')
    expect(sbo9Client.getServiceCall).toHaveBeenCalledWith('CALL-001')
  })

  it('Test 3: B1 ServiceCall 404 → throws 404 "Service call not found"', async () => {
    vi.mocked(redisClient.loadDraft).mockResolvedValue(null)
    vi.mocked(sbo9Client.getServiceCall).mockRejectedValue(
      new SBO9APIError('NOT_FOUND', 'Service call not found'),
    )

    await expect(handleDraftGet('CALL-001')).rejects.toMatchObject({
      statusCode: 404,
      message: 'Service call not found',
    })
  })

  it('Test 4: B1 ServiceCall 502 → throws 502 "B1 service unavailable"', async () => {
    vi.mocked(redisClient.loadDraft).mockResolvedValue(null)
    vi.mocked(sbo9Client.getServiceCall).mockRejectedValue(
      new SBO9APIError('RETRY_EXHAUSTED', 'Exhausted 3 retries (502)'),
    )

    await expect(handleDraftGet('CALL-001')).rejects.toMatchObject({
      statusCode: 502,
      message: 'B1 service unavailable',
    })
  })

  it('Test 5: Missing callId → throws 400 "Missing callId"', async () => {
    await expect(handleDraftGet('')).rejects.toMatchObject({
      statusCode: 400,
      message: 'Missing callId',
    })

    await expect(handleDraftGet(undefined as unknown as string)).rejects.toMatchObject({
      statusCode: 400,
      message: 'Missing callId',
    })
  })
})
