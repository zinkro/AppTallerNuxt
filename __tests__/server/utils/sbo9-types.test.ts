/**
 * TDD Phase 3.E — Task 4.1: sbo9 type extensions tests
 */
import { describe, it, expect } from 'vitest'
import type { FormType, FormState, FormStatus, DashboardEntry } from '../../../server/utils/types/sbo9'

describe('sbo9 type exports', () => {
  it('FormType includes all four form names', () => {
    const forms: FormType[] = ['INGRESO', 'CONTROL', 'ENTREGA', 'CIERRE']
    expect(forms).toHaveLength(4)
  })

  it('FormStatus shape is correct', () => {
    const status: FormStatus = { state: 'draft' }
    expect(status.state).toBe('draft')

    const withModified: FormStatus = { state: 'submitted', lastModified: '2026-01-01' }
    expect(withModified.lastModified).toBe('2026-01-01')
  })
})
