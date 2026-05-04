/**
 * TDD: Phase 3.A — draft.get.ts unit tests
 *
 * Tests for handleDraftGet() and mapServiceCallToFormData() pure helpers.
 * Mocks: loadDraft (redisClient), getServiceCall (sbo9Client)
 * 5 scenarios: Redis hit, B1 200, B1 404, B1 502, missing callId
 *
 * Note: vi.mock() calls are hoisted by Vitest before imports — safe to import handlers at top.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { SBO9APIError } from '../../../../utils/types/sbo9'
import type { ServiceCall } from '../../../../utils/types/sbo9'
import serviceCallSuccessFixture from '../../../fixtures/sbo9dataapi/serviceCall.success.json'
import { handleDraftGet, mapServiceCallToFormData } from '../../../../api/sbo9/ingreso/draft.get'

// ─── Mocks (hoisted by Vitest before imports) ─────────────────────────────────

const mockLoadDraft = vi.fn()
const mockGetServiceCall = vi.fn()

vi.mock('../../../../utils/redisClient', () => ({
  loadDraft: (...args: unknown[]) => mockLoadDraft(...args),
  saveDraft: vi.fn(),
  deleteDraft: vi.fn(),
}))

vi.mock('../../../../utils/sbo9Client', () => ({
  getServiceCall: (...args: unknown[]) => mockGetServiceCall(...args),
  uploadAttachment: vi.fn(),
  notifyEmail: vi.fn(),
}))

// Stub createError (Nuxt global) for the test environment
vi.stubGlobal('createError', ({ statusCode, message }: { statusCode: number; message: string }) => {
  const err = new Error(message) as Error & { statusCode: number }
  err.statusCode = statusCode
  return err
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

const makeServiceCall = (partial: Partial<ServiceCall> = {}): ServiceCall => ({
  callId: 'SC-001',
  clientName: 'Juan Pérez',
  clientRut: '12.345.678-9',
  vehiclePlate: 'AB1234',
  vehicleModel: 'Chevrolet Spark',
  mileage: 45000,
  status: 'Open',
  createdAt: '2026-05-01T10:00:00Z',
  ...partial,
})

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  vi.clearAllMocks()
})

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('mapServiceCallToFormData', () => {
  it('maps ServiceCall fields including optional Phase 3.A extensions', () => {
    const sc = makeServiceCall({ itemCode: 'WS100', serialNumber: 'SN-999', color: 'rojo', year: 2020, vin: 'VIN001' })
    const result = mapServiceCallToFormData(sc)
    expect(result.callId).toBe('SC-001')
    expect(result.clientName).toBe('Juan Pérez')
    expect(result.itemCode).toBe('WS100')
    expect(result.serialNumber).toBe('SN-999')
    expect(result.color).toBe('rojo')
    expect(result.year).toBe(2020)
    expect(result.vin).toBe('VIN001')
  })

  it('maps ServiceCall without optional fields (undefined values)', () => {
    const sc = makeServiceCall()
    const result = mapServiceCallToFormData(sc)
    expect(result.callId).toBe('SC-001')
    expect(result.itemCode).toBeUndefined()
    expect(result.vin).toBeUndefined()
  })
})

describe('handleDraftGet', () => {
  it('Scenario 1: Redis hit — returns draft from Redis directly', async () => {
    const redisDraft = {
      callId: 'SC-001',
      step: 2,
      formData: { clientName: 'Juan Pérez' },
      clientName: 'Juan Pérez',
      vehiclePlate: 'AB1234',
    }
    mockLoadDraft.mockResolvedValueOnce(redisDraft)

    const result = await handleDraftGet('SC-001')

    expect(mockLoadDraft).toHaveBeenCalledWith('draft:INGRESO:SC-001:default-user')
    expect(mockGetServiceCall).not.toHaveBeenCalled()
    expect(result).toEqual(redisDraft)
  })

  it('Scenario 2: Redis miss → B1 200 — returns mapped ServiceCall', async () => {
    mockLoadDraft.mockResolvedValueOnce(null)
    const sc = makeServiceCall({ itemCode: 'WS001' })
    mockGetServiceCall.mockResolvedValueOnce(sc)

    const result = await handleDraftGet('SC-001')

    expect(mockLoadDraft).toHaveBeenCalledWith('draft:INGRESO:SC-001:default-user')
    expect(mockGetServiceCall).toHaveBeenCalledWith('SC-001')
    expect(result).toMatchObject({ callId: 'SC-001', clientName: 'Juan Pérez', itemCode: 'WS001' })
  })

  it('Scenario 3: Redis miss → B1 404 — throws 404 createError', async () => {
    mockLoadDraft.mockResolvedValueOnce(null)
    mockGetServiceCall.mockRejectedValueOnce(new SBO9APIError('NOT_FOUND', 'Not found'))

    await expect(handleDraftGet('SC-001')).rejects.toMatchObject({
      statusCode: 404,
      message: 'Service call not found',
    })
  })

  it('Scenario 4: Redis miss → B1 502 — throws 502 createError', async () => {
    mockLoadDraft.mockResolvedValueOnce(null)
    mockGetServiceCall.mockRejectedValueOnce(new SBO9APIError('RETRY_EXHAUSTED', 'Retry exhausted'))

    await expect(handleDraftGet('SC-001')).rejects.toMatchObject({
      statusCode: 502,
    })
  })

  it('Scenario 5: Missing callId — throws 400 createError', async () => {
    await expect(handleDraftGet('')).rejects.toMatchObject({
      statusCode: 400,
      message: 'Missing callId',
    })

    expect(mockLoadDraft).not.toHaveBeenCalled()
    expect(mockGetServiceCall).not.toHaveBeenCalled()
  })

  it('Triangulation: Redis miss, fixture-based B1 call returns correct shape', async () => {
    mockLoadDraft.mockResolvedValueOnce(undefined)
    mockGetServiceCall.mockResolvedValueOnce(serviceCallSuccessFixture)

    const result = await handleDraftGet('SC-001')

    expect(result.vehiclePlate).toBe('AB1234')
    expect(result.vehicleModel).toBe('Chevrolet Spark')
    expect(result.mileage).toBe(45000)
  })
})
