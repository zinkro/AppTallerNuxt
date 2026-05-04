/**
 * Phase 3.D — CIERRE form validation helpers
 */

const MAX_NOTES_LENGTH = 500

/**
 * Validates notasCierre field for CIERRE form submission.
 * Throws H3 error (400) if empty or oversized.
 */
export function validateCierreNotes(notes: string): void {
  if (!notes || notes.trim().length === 0) {
    throw createError({ statusCode: 400, message: 'Las notas de cierre son requeridas' })
  }
  if (notes.length > MAX_NOTES_LENGTH) {
    throw createError({
      statusCode: 400,
      message: 'Las notas de cierre no pueden superar los 500 caracteres',
    })
  }
}
