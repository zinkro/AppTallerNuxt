/**
 * Phase 4 PR1 — Validation Types & useFormValidation composable tests
 * TDD: RED first — these reference code that does NOT exist yet
 */
import { describe, it, expect } from 'vitest'

// ─── Task 4.0.1 — Validation Types ───────────────────────────────────────────
import type {
  FormStep,
  ValidationRule,
  FieldError,
  ValidationResult,
  ValidationContext,
} from '../../server/utils/types/validation'

// ─── Task 4.0.2 — Toast Types ────────────────────────────────────────────────
import type { ToastType, Toast, ToastOptions } from '../../server/utils/types/toast'

// ─── Task 4.0.3 — Sequencing Types ───────────────────────────────────────────
import type {
  FormState as Phase4FormState,
  SequenceState,
  SequenceTransition,
} from '../../server/utils/types/sequencing'

// ─── Task 4.1.2-4.1.3 — useFormValidation composable (extended) ───────────────
import { useFormValidation } from '../../composables/useFormValidation'

// =============================================================================
// Task 4.0.1 — Validation types (compile-time + runtime assertions)
// =============================================================================

describe('Validation types (4.0.1)', () => {
  it('FormStep accepts values 0-4', () => {
    const step: FormStep = 0
    expect(step).toBe(0)
    const step4: FormStep = 4
    expect(step4).toBe(4)
  })

  it('FieldError has field and message properties', () => {
    const err: FieldError = { field: 'clientName', message: 'Required' }
    expect(err.field).toBe('clientName')
    expect(err.message).toBe('Required')
  })

  it('ValidationResult carries valid flag and errors array', () => {
    const result: ValidationResult = { valid: false, errors: [{ field: 'x', message: 'bad' }] }
    expect(result.valid).toBe(false)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0].field).toBe('x')
  })

  it('ValidationResult valid=true has empty errors', () => {
    const result: ValidationResult = { valid: true, errors: [] }
    expect(result.valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('ValidationContext carries form, step, and data', () => {
    const ctx: ValidationContext = { form: 'ingreso', step: 1, data: { callId: 'abc' } }
    expect(ctx.form).toBe('ingreso')
    expect(ctx.step).toBe(1)
    expect(ctx.data['callId']).toBe('abc')
  })

  it('ValidationRule returns {valid, message} shape', () => {
    const rule: ValidationRule = (v) => ({ valid: typeof v === 'string', message: 'must be string' })
    expect(rule('hello')).toEqual({ valid: true, message: 'must be string' })
    expect(rule(42)).toEqual({ valid: false, message: 'must be string' })
  })

  it('ValidationContext accepts all 4 form names', () => {
    const forms: Array<ValidationContext['form']> = ['ingreso', 'control', 'entrega', 'cierre']
    expect(forms).toHaveLength(4)
  })
})

// =============================================================================
// Task 4.0.2 — Toast types
// =============================================================================

describe('Toast types (4.0.2)', () => {
  it('ToastType accepts 4 variants', () => {
    const types: ToastType[] = ['success', 'error', 'warning', 'info']
    expect(types).toHaveLength(4)
  })

  it('Toast has id, type, message, and optional duration', () => {
    const toast: Toast = { id: 'abc123', type: 'success', message: 'Saved!' }
    expect(toast.id).toBe('abc123')
    expect(toast.type).toBe('success')
    expect(toast.message).toBe('Saved!')
    expect(toast.duration).toBeUndefined()
  })

  it('Toast with duration is valid', () => {
    const toast: Toast = { id: 't1', type: 'error', message: 'Failed', duration: 5000 }
    expect(toast.duration).toBe(5000)
  })

  it('ToastOptions can carry duration and onClose', () => {
    let closed = false
    const opts: ToastOptions = { duration: 3000, onClose: () => { closed = true } }
    opts.onClose?.()
    expect(closed).toBe(true)
    expect(opts.duration).toBe(3000)
  })

  it('ToastOptions fields are all optional', () => {
    const opts: ToastOptions = {}
    expect(opts.duration).toBeUndefined()
    expect(opts.onClose).toBeUndefined()
  })
})

// =============================================================================
// Task 4.0.3 — Sequencing types
// =============================================================================

describe('Sequencing types (4.0.3)', () => {
  it('Phase4FormState accepts 4 values', () => {
    const states: Phase4FormState[] = ['not_started', 'draft', 'submitted', 'failed']
    expect(states).toHaveLength(4)
  })

  it('SequenceState maps all 4 forms to FormState', () => {
    const seq: SequenceState = {
      ingreso: 'not_started',
      control: 'not_started',
      entrega: 'not_started',
      cierre: 'not_started',
    }
    expect(seq.ingreso).toBe('not_started')
    expect(seq.cierre).toBe('not_started')
  })

  it('SequenceState allows mixed states', () => {
    const seq: SequenceState = {
      ingreso: 'submitted',
      control: 'draft',
      entrega: 'not_started',
      cierre: 'failed',
    }
    expect(seq.ingreso).toBe('submitted')
    expect(seq.entrega).toBe('not_started')
  })

  it('SequenceTransition has from, to, and action', () => {
    const t: SequenceTransition = { from: 'draft', to: 'submitted', action: 'submit' }
    expect(t.from).toBe('draft')
    expect(t.to).toBe('submitted')
    expect(t.action).toBe('submit')
  })

  it('SequenceTransition action accepts all 4 variants', () => {
    const actions: SequenceTransition['action'][] = ['save_draft', 'submit', 'load_draft', 'retry']
    expect(actions).toHaveLength(4)
  })
})

// =============================================================================
// Task 4.1.2-4.1.3 — useFormValidation extended (per-form composable)
// =============================================================================

describe('useFormValidation — per-form composable (4.1.2)', () => {
  it('useFormValidation("ingreso") returns validateForm', () => {
    const v = useFormValidation('ingreso')
    expect(typeof v.validateForm).toBe('function')
  })

  it('useFormValidation("control") returns validateStep', () => {
    const v = useFormValidation('control')
    expect(typeof v.validateStep).toBe('function')
  })

  it('useFormValidation("entrega") returns validateField', () => {
    const v = useFormValidation('entrega')
    expect(typeof v.validateField).toBe('function')
  })

  it('useFormValidation("cierre") returns getStepSchema', () => {
    const v = useFormValidation('cierre')
    expect(typeof v.getStepSchema).toBe('function')
  })

  it('getStepSchema(0) for ingreso returns a schema', () => {
    const v = useFormValidation('ingreso')
    const schema = v.getStepSchema(0)
    expect(schema).toBeDefined()
    expect(typeof schema.safeParse).toBe('function')
  })

  it('getStepSchema returns schema for each step 0-4 (ingreso has 5 steps)', () => {
    const v = useFormValidation('ingreso')
    for (let i = 0 as FormStep; i <= 4; i++) {
      const schema = v.getStepSchema(i as FormStep)
      expect(schema).toBeDefined()
    }
  })

  it('validateForm ingreso with missing required fields returns invalid', async () => {
    const v = useFormValidation('ingreso')
    const result = await v.validateForm({})
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('validateForm ingreso with valid minimal data returns valid', async () => {
    const v = useFormValidation('ingreso')
    const validData = {
      callId: 'SC-001',
      clientName: 'Juan Pérez',
      clientRut: '12345678-9',
      vehiclePlate: 'ABCD12',
      vehicleModel: 'Toyota Corolla',
      mileage: 50000,
      aceptacionEmail: 'juan@example.com',
      aceptacionFirma: 'data:image/png;base64,abc',
    }
    const result = await v.validateForm(validData)
    expect(result.valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('validateStep 0 for ingreso validates step 0 fields only', async () => {
    const v = useFormValidation('ingreso')
    const step0Data = {
      callId: 'SC-001',
      clientName: 'Juan Pérez',
      clientRut: '12345678-9',
      vehiclePlate: 'ABCD12',
      vehicleModel: 'Toyota Corolla',
      mileage: 50000,
    }
    const result = await v.validateStep(0, step0Data)
    expect(result.valid).toBe(true)
  })

  it('validateStep 0 for ingreso returns errors for missing required fields', async () => {
    const v = useFormValidation('ingreso')
    const result = await v.validateStep(0, { callId: '' })
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.field === 'callId' || e.field === 'clientName')).toBe(true)
  })

  it('validateField checks a single field against its schema', async () => {
    const v = useFormValidation('ingreso')
    const result = await v.validateField('aceptacionEmail', 'bad-email')
    expect(result.valid).toBe(false)
    expect(result.message).toBeDefined()
  })

  it('validateField returns valid for a correct email', async () => {
    const v = useFormValidation('ingreso')
    const result = await v.validateField('aceptacionEmail', 'test@test.com')
    expect(result.valid).toBe(true)
  })

  it('validateStep for control step 0 works', async () => {
    const v = useFormValidation('control')
    const result = await v.validateStep(0, {})
    expect(result.valid).toBe(false)
  })

  it('validateStep for entrega step 0 works', async () => {
    const v = useFormValidation('entrega')
    const result = await v.validateStep(0, {})
    expect(result.valid).toBe(false)
  })

  it('validateStep for cierre step 0 works', async () => {
    const v = useFormValidation('cierre')
    const result = await v.validateStep(0, {})
    expect(result.valid).toBe(false)
  })

  it('validateStep collects multiple errors (triangulate)', async () => {
    const v = useFormValidation('ingreso')
    const result = await v.validateStep(0, { callId: '', clientName: '', vehiclePlate: '' })
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(1)
  })

  it('validateForm returns specific field error for bad email', async () => {
    const v = useFormValidation('ingreso')
    const data = {
      callId: 'SC-001',
      clientName: 'Juan',
      clientRut: '12345678-9',
      vehiclePlate: 'AB12',
      vehicleModel: 'Toyota',
      mileage: 1000,
      aceptacionEmail: 'not-email',
      aceptacionFirma: 'sig',
    }
    const result = await v.validateForm(data)
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.field === 'aceptacionEmail')).toBe(true)
  })

  it('getStepSchema for control returns step 1 schema', () => {
    const v = useFormValidation('control')
    const schema = v.getStepSchema(1)
    expect(schema).toBeDefined()
    const r = schema.safeParse({ controlNotes: 'ok' })
    expect(r.success).toBe(true)
  })

  it('getStepSchema for entrega step 1 validates signature fields', () => {
    const v = useFormValidation('entrega')
    const schema = v.getStepSchema(1)
    const r = schema.safeParse({ entregaFirma: 'sig', entregaEmail: 'a@b.com' })
    expect(r.success).toBe(true)
  })

  it('validateField for unknown field returns valid (no crash)', async () => {
    const v = useFormValidation('ingreso')
    const result = await v.validateField('nonExistentField', 'anything')
    expect(result.valid).toBe(true)
  })

  it('validateStep for ingreso step 4 validates acceptance fields', async () => {
    const v = useFormValidation('ingreso')
    const result = await v.validateStep(4, {
      aceptacionEmail: 'a@b.com',
      aceptacionFirma: 'sig',
    })
    expect(result.valid).toBe(true)
  })

  it('errors contain field names matching schema keys', async () => {
    const v = useFormValidation('control')
    const result = await v.validateStep(0, { callId: '', technicianId: '' })
    expect(result.errors.some(e => e.field === 'callId' || e.field === 'technicianId')).toBe(true)
  })
})
