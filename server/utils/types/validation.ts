/**
 * Phase 4 PR1 — Validation types
 */

export type FormStep = 0 | 1 | 2 | 3 | 4

export type ValidationRule = (value: unknown) => { valid: boolean; message?: string }

export type FieldError = { field: string; message: string }

export type ValidationResult = { valid: boolean; errors: FieldError[] }

export type ValidationContext = {
  form: 'ingreso' | 'control' | 'entrega' | 'cierre'
  step: FormStep
  data: Record<string, unknown>
}
