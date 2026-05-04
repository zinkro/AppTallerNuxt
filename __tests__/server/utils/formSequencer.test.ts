/**
 * TDD Phase 3.E — Task 1.2: formSequencer utility unit tests
 * RED → GREEN → REFACTOR
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { canSubmitForm, FORM_SEQUENCE } from '../../../server/utils/formSequencer'

// Mock redis-like interface
const mockRedis = {
  get: vi.fn(),
  set: vi.fn(),
}

describe('FORM_SEQUENCE', () => {
  it('defines correct prerequisite for each form', () => {
    expect(FORM_SEQUENCE.INGRESO).toBeNull()
    expect(FORM_SEQUENCE.CONTROL).toBe('INGRESO')
    expect(FORM_SEQUENCE.ENTREGA).toBe('CONTROL')
    expect(FORM_SEQUENCE.CIERRE).toBe('ENTREGA')
  })
})

describe('canSubmitForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('INGRESO is always allowed (no prerequisites)', async () => {
    const result = await canSubmitForm('INGRESO', 'CALL-001', 'user-1', mockRedis as never)
    expect(result.allowed).toBe(true)
    expect(result.blockingForm).toBeUndefined()
  })

  it('CONTROL blocked when INGRESO not submitted', async () => {
    mockRedis.get.mockResolvedValue(null)
    const result = await canSubmitForm('CONTROL', 'CALL-001', 'user-1', mockRedis as never)
    expect(result.allowed).toBe(false)
    expect(result.blockingForm).toBe('INGRESO')
  })

  it('CONTROL allowed when INGRESO is submitted', async () => {
    mockRedis.get.mockResolvedValue('1')
    const result = await canSubmitForm('CONTROL', 'CALL-001', 'user-1', mockRedis as never)
    expect(result.allowed).toBe(true)
    expect(result.blockingForm).toBeUndefined()
  })

  it('ENTREGA blocked when CONTROL not submitted', async () => {
    mockRedis.get.mockResolvedValue(null)
    const result = await canSubmitForm('ENTREGA', 'CALL-001', 'user-1', mockRedis as never)
    expect(result.allowed).toBe(false)
    expect(result.blockingForm).toBe('CONTROL')
  })

  it('ENTREGA allowed when CONTROL is submitted', async () => {
    mockRedis.get.mockResolvedValue('1')
    const result = await canSubmitForm('ENTREGA', 'CALL-001', 'user-1', mockRedis as never)
    expect(result.allowed).toBe(true)
  })

  it('CIERRE blocked when ENTREGA not submitted', async () => {
    mockRedis.get.mockResolvedValue(null)
    const result = await canSubmitForm('CIERRE', 'CALL-001', 'user-1', mockRedis as never)
    expect(result.allowed).toBe(false)
    expect(result.blockingForm).toBe('ENTREGA')
  })

  it('CIERRE allowed when ENTREGA is submitted', async () => {
    mockRedis.get.mockResolvedValue('1')
    const result = await canSubmitForm('CIERRE', 'CALL-001', 'user-1', mockRedis as never)
    expect(result.allowed).toBe(true)
  })

  it('checks key with correct pattern submitted:{FORM}:{userId}:{callId}', async () => {
    mockRedis.get.mockResolvedValue('1')
    await canSubmitForm('CONTROL', 'CALL-001', 'user-1', mockRedis as never)
    expect(mockRedis.get).toHaveBeenCalledWith('submitted:INGRESO:user-1:CALL-001')
  })

  it('handles redis errors gracefully (blocks submission)', async () => {
    mockRedis.get.mockRejectedValue(new Error('Redis down'))
    const result = await canSubmitForm('CONTROL', 'CALL-001', 'user-1', mockRedis as never)
    expect(result.allowed).toBe(false)
  })

  it('different users are isolated (different keys)', async () => {
    mockRedis.get.mockImplementation((key: string) => {
      if (key === 'submitted:INGRESO:user-A:CALL-001') return Promise.resolve('1')
      return Promise.resolve(null)
    })
    const resultA = await canSubmitForm('CONTROL', 'CALL-001', 'user-A', mockRedis as never)
    const resultB = await canSubmitForm('CONTROL', 'CALL-001', 'user-B', mockRedis as never)
    expect(resultA.allowed).toBe(true)
    expect(resultB.allowed).toBe(false)
  })
})
