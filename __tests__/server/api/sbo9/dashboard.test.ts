/**
 * TDD Phase 3.E — Task 3.1: dashboard.get.ts unit tests
 * RED → GREEN → REFACTOR
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as dashboardHelper from '../../../../server/utils/dashboardHelper'
import { handleDashboardGet } from '../../../../server/api/sbo9/dashboard.get'

vi.mock('../../../../server/utils/dashboardHelper', () => ({
  getDashboardData: vi.fn(),
}))

describe('dashboard.get — handleDashboardGet', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns forms list for a user', async () => {
    vi.mocked(dashboardHelper.getDashboardData).mockResolvedValue({
      forms: [{ callId: 'CALL-001', INGRESO: { state: 'draft' } }],
    })

    const result = await handleDashboardGet('user-1', {} as never)
    expect(result.forms).toHaveLength(1)
    expect(result.forms[0].callId).toBe('CALL-001')
    expect(dashboardHelper.getDashboardData).toHaveBeenCalledWith('user-1', expect.anything())
  })

  it('returns empty forms when user has no data', async () => {
    vi.mocked(dashboardHelper.getDashboardData).mockResolvedValue({ forms: [] })

    const result = await handleDashboardGet('user-2', {} as never)
    expect(result.forms).toEqual([])
  })

  it('throws 400 when userId is missing', async () => {
    await expect(handleDashboardGet('', {} as never)).rejects.toMatchObject({
      statusCode: 400,
    })
    expect(dashboardHelper.getDashboardData).not.toHaveBeenCalled()
  })

  it('returns multiple calls with different form states', async () => {
    vi.mocked(dashboardHelper.getDashboardData).mockResolvedValue({
      forms: [
        { callId: 'CALL-001', INGRESO: { state: 'submitted' }, CONTROL: { state: 'draft' } },
        { callId: 'CALL-002', INGRESO: { state: 'draft' } },
      ],
    })

    const result = await handleDashboardGet('user-1', {} as never)
    expect(result.forms).toHaveLength(2)
    expect(result.forms[0].INGRESO?.state).toBe('submitted')
    expect(result.forms[0].CONTROL?.state).toBe('draft')
  })

  it('handles dashboard errors gracefully', async () => {
    vi.mocked(dashboardHelper.getDashboardData).mockRejectedValue(new Error('Redis down'))
    const result = await handleDashboardGet('user-1', {} as never)
    expect(result.forms).toEqual([])
  })
})
