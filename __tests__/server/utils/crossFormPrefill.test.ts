/**
 * TDD Phase 3.E — Task 1.3: crossFormPrefill utility unit tests
 * RED → GREEN → REFACTOR
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { savePrefillData, getPrefillData } from '../../../server/utils/crossFormPrefill'

const mockRedis = {
  get: vi.fn(),
  set: vi.fn(),
}

describe('savePrefillData', () => {
  beforeEach(() => vi.clearAllMocks())

  it('saves prefill data under correct key', async () => {
    mockRedis.set.mockResolvedValue('OK')
    await savePrefillData('CALL-001', 'user-1', 'INGRESO', { clientName: 'Juan' }, mockRedis as never)
    expect(mockRedis.set).toHaveBeenCalledWith(
      'prefill:user-1:CALL-001',
      expect.any(String),
      'EX',
      expect.any(Number),
    )
  })

  it('merges new INGRESO data with existing prefill data', async () => {
    const existing = JSON.stringify({ controlQA: { q1: 'yes' } })
    mockRedis.get.mockResolvedValue(existing)
    mockRedis.set.mockResolvedValue('OK')

    await savePrefillData('CALL-001', 'user-1', 'INGRESO', { clientName: 'Juan' }, mockRedis as never)

    const setArg = mockRedis.set.mock.calls[0][1]
    const saved = JSON.parse(setArg)
    expect(saved.ingresoCustomer).toEqual({ clientName: 'Juan' })
    expect(saved.controlQA).toEqual({ q1: 'yes' })
  })

  it('saves CONTROL QA data under controlQA key', async () => {
    mockRedis.get.mockResolvedValue(null)
    mockRedis.set.mockResolvedValue('OK')

    await savePrefillData('CALL-001', 'user-1', 'CONTROL', { q1: 'pass' }, mockRedis as never)

    const setArg = mockRedis.set.mock.calls[0][1]
    const saved = JSON.parse(setArg)
    expect(saved.controlQA).toEqual({ q1: 'pass' })
  })
})

describe('getPrefillData', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns null when no prefill data exists', async () => {
    mockRedis.get.mockResolvedValue(null)
    const result = await getPrefillData('CALL-001', 'user-1', mockRedis as never)
    expect(result).toBeNull()
  })

  it('returns parsed prefill data', async () => {
    const data = { ingresoCustomer: { clientName: 'Juan' }, ingresoVehicle: { plate: 'AB12' } }
    mockRedis.get.mockResolvedValue(JSON.stringify(data))
    const result = await getPrefillData('CALL-001', 'user-1', mockRedis as never)
    expect(result).toEqual(data)
  })

  it('uses correct key pattern prefill:{userId}:{callId}', async () => {
    mockRedis.get.mockResolvedValue(null)
    await getPrefillData('CALL-001', 'user-1', mockRedis as never)
    expect(mockRedis.get).toHaveBeenCalledWith('prefill:user-1:CALL-001')
  })
})
