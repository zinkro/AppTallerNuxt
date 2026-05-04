import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useFormValidation } from '../../composables/useFormValidation'
import { stepSchemas } from '../../utils/ingresoFieldDefinitions'

describe('useFormValidation', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  // ─── Initialization ────────────────────────────────────────────────────────

  it('initializes with no errors', () => {
    const v = useFormValidation()
    expect(v.getAllErrors()).toEqual({})
  })

  it('isValid is true when there are no errors', () => {
    const v = useFormValidation()
    expect(v.isValid.value).toBe(true)
  })

  // ─── setFieldError / getFieldError ────────────────────────────────────────

  it('setFieldError stores error for a field', () => {
    const v = useFormValidation()
    v.setFieldError('aceptacionEmail', 'Invalid email format')
    expect(v.getFieldError('aceptacionEmail')).toBe('Invalid email format')
  })

  it('getFieldError returns undefined for unknown field', () => {
    const v = useFormValidation()
    expect(v.getFieldError('nonExistentField')).toBeUndefined()
  })

  // ─── clearFieldError ───────────────────────────────────────────────────────

  it('clearFieldError removes the error for a field', () => {
    const v = useFormValidation()
    v.setFieldError('aceptacionEmail', 'error')
    v.clearFieldError('aceptacionEmail')
    expect(v.getFieldError('aceptacionEmail')).toBeUndefined()
  })

  // ─── validateField ─────────────────────────────────────────────────────────

  it('validateField with valid email clears the error', async () => {
    const v = useFormValidation()
    v.setFieldError('aceptacionEmail', 'previous error')
    await v.validateField('aceptacionEmail', 'valid@email.com', stepSchemas[5])
    expect(v.getFieldError('aceptacionEmail')).toBeUndefined()
  })

  it('validateField with invalid email sets an error', async () => {
    const v = useFormValidation()
    await v.validateField('aceptacionEmail', 'not-valid', stepSchemas[5])
    expect(v.getFieldError('aceptacionEmail')).toBeDefined()
  })

  // ─── validateStep ──────────────────────────────────────────────────────────

  it('validateStep returns true when all step data is valid', async () => {
    const v = useFormValidation()
    const validStep2Data = {
      tableroCondicion: 5,
      tableroLimpieza: 5,
      tablerodanos: 3,
    }
    const isValid = await v.validateStep(2, validStep2Data, stepSchemas[2])
    expect(isValid).toBe(true)
  })

  it('validateStep returns false when step data is invalid', async () => {
    const v = useFormValidation()
    const invalidStep2Data = {
      tableroCondicion: 15, // > max 10
      tableroLimpieza: 5,
      tablerodanos: 3,
    }
    const isValid = await v.validateStep(2, invalidStep2Data, stepSchemas[2])
    expect(isValid).toBe(false)
  })

  it('validateStep sets errors when invalid', async () => {
    const v = useFormValidation()
    await v.validateStep(
      2,
      { tableroCondicion: 15, tableroLimpieza: 5, tablerodanos: 3 },
      stepSchemas[2],
    )
    expect(v.getFieldError('tableroCondicion')).toBeDefined()
  })

  it('validateStep clears previous errors when now valid', async () => {
    const v = useFormValidation()
    // First set an error
    await v.validateStep(
      2,
      { tableroCondicion: 15, tableroLimpieza: 5, tablerodanos: 3 },
      stepSchemas[2],
    )
    expect(v.getFieldError('tableroCondicion')).toBeDefined()
    // Now validate with valid data
    await v.validateStep(
      2,
      { tableroCondicion: 5, tableroLimpieza: 5, tablerodanos: 3 },
      stepSchemas[2],
    )
    expect(v.getFieldError('tableroCondicion')).toBeUndefined()
  })

  // ─── getAllErrors ──────────────────────────────────────────────────────────

  it('getAllErrors returns all current errors', () => {
    const v = useFormValidation()
    v.setFieldError('aceptacionEmail', 'Invalid email')
    v.setFieldError('tableroCondicion', 'Value too high')
    const errors = v.getAllErrors()
    expect(errors['aceptacionEmail']).toBe('Invalid email')
    expect(errors['tableroCondicion']).toBe('Value too high')
  })

  // ─── isValid reactive ──────────────────────────────────────────────────────

  it('isValid becomes false when an error is set', () => {
    const v = useFormValidation()
    v.setFieldError('aceptacionEmail', 'error')
    expect(v.isValid.value).toBe(false)
  })

  it('isValid returns to true after all errors are cleared', () => {
    const v = useFormValidation()
    v.setFieldError('aceptacionEmail', 'error')
    v.clearFieldError('aceptacionEmail')
    expect(v.isValid.value).toBe(true)
  })
})
