/**
 * TDD Phase 3.D — Task 1.2: validateCierreNotes helper
 * RED → GREEN → REFACTOR
 */
import { describe, it, expect } from 'vitest'
import { validateCierreNotes } from '../../../../../server/utils/helpers/cierreValidation'

describe('validateCierreNotes', () => {
  it('Valid notes (short) — does not throw', () => {
    expect(() => validateCierreNotes('Reparación completada correctamente.')).not.toThrow()
  })

  it('Valid notes (exactly 500 chars) — does not throw', () => {
    const notes = 'A'.repeat(500)
    expect(() => validateCierreNotes(notes)).not.toThrow()
  })

  it('Empty notes — throws 400', () => {
    expect(() => validateCierreNotes('')).toThrowError(
      expect.objectContaining({ statusCode: 400, message: 'Las notas de cierre son requeridas' }),
    )
  })

  it('Whitespace-only notes — throws 400', () => {
    expect(() => validateCierreNotes('   ')).toThrowError(
      expect.objectContaining({ statusCode: 400, message: 'Las notas de cierre son requeridas' }),
    )
  })

  it('Notes > 500 chars — throws 400', () => {
    const oversized = 'A'.repeat(501)
    expect(() => validateCierreNotes(oversized)).toThrowError(
      expect.objectContaining({
        statusCode: 400,
        message: 'Las notas de cierre no pueden superar los 500 caracteres',
      }),
    )
  })
})
