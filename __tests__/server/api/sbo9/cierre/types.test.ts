/**
 * TDD Phase 3.D — Task 1.1: CierreSubmitResponse type conformance
 * RED → GREEN → REFACTOR
 */
import { describe, it, expect } from 'vitest'
import type { CierreSubmitResponse } from '../../../../../server/utils/types/sbo9'

describe('CierreSubmitResponse — type conformance', () => {
  it('accepts minimal valid response (success + docId)', () => {
    const res: CierreSubmitResponse = { success: true, docId: 'CALL-001' }
    expect(res.success).toBe(true)
    expect(res.docId).toBe('CALL-001')
  })

  it('accepts response with optional emailWarning', () => {
    const res: CierreSubmitResponse = { success: true, docId: 'CALL-002', emailWarning: true }
    expect(res.emailWarning).toBe(true)
  })
})
