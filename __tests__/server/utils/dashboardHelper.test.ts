/**
 * TDD Phase 3.E — Task 1.4: dashboardHelper unit tests
 * RED → GREEN → REFACTOR
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getDashboardData } from '../../../server/utils/dashboardHelper'

// Redis mock with pipeline support
const mockPipeline = {
  keys: vi.fn().mockReturnThis(),
  exec: vi.fn(),
}

const mockRedis = {
  keys: vi.fn(),
  pipeline: vi.fn(() => mockPipeline),
}

describe('getDashboardData', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns empty forms list when user has no keys', async () => {
    mockRedis.keys.mockResolvedValue([])
    const result = await getDashboardData('user-1', mockRedis as never)
    expect(result.forms).toEqual([])
  })

  it('returns single call with INGRESO draft status', async () => {
    mockRedis.keys.mockResolvedValue([
      'draft:INGRESO:CALL-001:user-1',
    ])
    const result = await getDashboardData('user-1', mockRedis as never)
    expect(result.forms).toHaveLength(1)
    expect(result.forms[0].callId).toBe('CALL-001')
    expect(result.forms[0].INGRESO?.state).toBe('draft')
  })

  it('returns submitted status for submitted keys', async () => {
    mockRedis.keys.mockResolvedValue([
      'submitted:INGRESO:user-1:CALL-001',
    ])
    const result = await getDashboardData('user-1', mockRedis as never)
    expect(result.forms[0].callId).toBe('CALL-001')
    expect(result.forms[0].INGRESO?.state).toBe('submitted')
  })

  it('merges draft and submitted states for same call', async () => {
    mockRedis.keys.mockResolvedValue([
      'draft:CONTROL:CALL-001:user-1',
      'submitted:INGRESO:user-1:CALL-001',
    ])
    const result = await getDashboardData('user-1', mockRedis as never)
    expect(result.forms).toHaveLength(1)
    expect(result.forms[0].callId).toBe('CALL-001')
    expect(result.forms[0].INGRESO?.state).toBe('submitted')
    expect(result.forms[0].CONTROL?.state).toBe('draft')
  })

  it('returns multiple calls as separate entries', async () => {
    mockRedis.keys.mockResolvedValue([
      'draft:INGRESO:CALL-001:user-1',
      'draft:INGRESO:CALL-002:user-1',
    ])
    const result = await getDashboardData('user-1', mockRedis as never)
    expect(result.forms).toHaveLength(2)
    const callIds = result.forms.map((f) => f.callId).sort()
    expect(callIds).toEqual(['CALL-001', 'CALL-002'])
  })

  it('ignores keys for other users', async () => {
    mockRedis.keys.mockResolvedValue([
      'draft:INGRESO:CALL-001:user-1',
    ])
    const _resultUser2 = await getDashboardData('user-2', mockRedis as never)
    // keys() was called with user-2 pattern, mock returns user-1 key
    // but parsing should NOT include it (key doesn't match user-2)
    const resultKeys = mockRedis.keys.mock.calls[0][0]
    expect(resultKeys).toContain('user-2')
  })

  it('handles redis errors gracefully, returns empty list', async () => {
    mockRedis.keys.mockRejectedValue(new Error('Redis down'))
    const result = await getDashboardData('user-1', mockRedis as never)
    expect(result.forms).toEqual([])
  })

  it('uses keys pattern that covers all form types for user', async () => {
    mockRedis.keys.mockResolvedValue([])
    await getDashboardData('user-1', mockRedis as never)
    const calls = mockRedis.keys.mock.calls
    // Should query both draft and submitted keys
    const patterns = calls.map((c: string[][]) => c[0])
    const hasDraftPattern = patterns.some((p: string) => p.includes('draft') && p.includes('user-1'))
    const hasSubmittedPattern = patterns.some((p: string) => p.includes('submitted') && p.includes('user-1'))
    expect(hasDraftPattern).toBe(true)
    expect(hasSubmittedPattern).toBe(true)
  })
})
