import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useIngresoFormStore } from '../../stores/ingresoFormStore'

describe('ingresoFormStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  // ─── Initialization ───────────────────────────────────────────────────────

  it('initializes with empty form state', () => {
    const store = useIngresoFormStore()
    expect(store.form.docEntry).toBe('')
    expect(store.form.aceptacionEmail).toBe('')
    expect(store.form.tableroCondicion).toBe(0)
    expect(store.currentStep).toBe(0)
    expect(store.isDirty).toBe(false)
    expect(store.autoSaveError).toBeNull()
  })

  it('initializes validationErrors as empty record', () => {
    const store = useIngresoFormStore()
    expect(store.validationErrors).toEqual({})
  })

  it('initializes touchedFields as empty set', () => {
    const store = useIngresoFormStore()
    expect(store.touchedFields.size).toBe(0)
  })

  // ─── setField ─────────────────────────────────────────────────────────────

  it('setField updates a top-level field', () => {
    const store = useIngresoFormStore()
    store.setField('docEntry', 'DOC-123')
    expect(store.form.docEntry).toBe('DOC-123')
  })

  it('setField marks form as dirty', () => {
    const store = useIngresoFormStore()
    store.setField('docEntry', 'DOC-123')
    expect(store.isDirty).toBe(true)
  })

  it('setField updates tableroCondicion (number field)', () => {
    const store = useIngresoFormStore()
    store.setField('tableroCondicion', 7)
    expect(store.form.tableroCondicion).toBe(7)
  })

  it('setField updates accesorioComentarios by key', () => {
    const store = useIngresoFormStore()
    store.setField('accesorioComentarios.rueda_repuesto', 'buena condicion')
    expect(store.form.accesorioComentarios['rueda_repuesto']).toBe('buena condicion')
  })

  it('setField marks touched field', () => {
    const store = useIngresoFormStore()
    store.setField('docEntry', 'X')
    expect(store.touchedFields.has('docEntry')).toBe(true)
  })

  // ─── Validation errors ────────────────────────────────────────────────────

  it('setValidationError stores error for field', () => {
    const store = useIngresoFormStore()
    store.setValidationError('aceptacionEmail', 'Invalid email format')
    expect(store.validationErrors['aceptacionEmail']).toBe('Invalid email format')
  })

  it('clearValidationError removes error for field', () => {
    const store = useIngresoFormStore()
    store.setValidationError('aceptacionEmail', 'Invalid email format')
    store.clearValidationError('aceptacionEmail')
    expect(store.validationErrors['aceptacionEmail']).toBeUndefined()
  })

  // ─── autoSaveError ────────────────────────────────────────────────────────

  it('setAutoSaveError sets the error message', () => {
    const store = useIngresoFormStore()
    store.setAutoSaveError('Draft save failed, retry manually')
    expect(store.autoSaveError).toBe('Draft save failed, retry manually')
  })

  it('clearAutoSaveError clears the error message', () => {
    const store = useIngresoFormStore()
    store.setAutoSaveError('error')
    store.clearAutoSaveError()
    expect(store.autoSaveError).toBeNull()
  })

  // ─── resetForm ────────────────────────────────────────────────────────────

  it('resetForm clears all fields and dirty state', () => {
    const store = useIngresoFormStore()
    store.setField('docEntry', 'DOC-123')
    store.setField('aceptacionEmail', 'test@test.com')
    store.resetForm()
    expect(store.form.docEntry).toBe('')
    expect(store.form.aceptacionEmail).toBe('')
    expect(store.isDirty).toBe(false)
    expect(store.touchedFields.size).toBe(0)
    expect(store.validationErrors).toEqual({})
  })

  // ─── canProceedToStep ─────────────────────────────────────────────────────

  it('canProceedToStep(0) always returns true', () => {
    const store = useIngresoFormStore()
    expect(store.canProceedToStep(0)).toBe(true)
  })

  it('canProceedToStep(1) returns false when step 0 has errors', () => {
    const store = useIngresoFormStore()
    store.stepErrors[0] = true
    expect(store.canProceedToStep(1)).toBe(false)
  })

  it('canProceedToStep(1) returns true when step 0 has no errors', () => {
    const store = useIngresoFormStore()
    store.stepErrors[0] = false
    expect(store.canProceedToStep(1)).toBe(true)
  })
})
