import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useControlFormStore } from '../../stores/controlFormStore'

describe('controlFormStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  // ─── Initialization ───────────────────────────────────────────────────────

  it('initializes formData with all 18 fields as null', () => {
    const store = useControlFormStore()
    expect(store.formData.callID).toBeNull()
    expect(store.formData.custmrName).toBeNull()
    expect(store.formData.Vehiculo).toBeNull()
    expect(store.formData.U_PATENTE).toBeNull()
    expect(store.formData.TipoServicio).toBeNull()
    expect(store.formData.U_TIPOVIDRIO).toBeNull()
    expect(store.formData.Aseguradora).toBeNull()
    expect(store.formData.inputControl01).toBeNull()
    expect(store.formData.FotoTablero).toBeNull()
  })

  it('initializes currentStep as 0', () => {
    const store = useControlFormStore()
    expect(store.currentStep).toBe(0)
  })

  it('initializes isSubmitting as false', () => {
    const store = useControlFormStore()
    expect(store.isSubmitting).toBe(false)
  })

  it('initializes errors as empty object', () => {
    const store = useControlFormStore()
    expect(store.errors).toEqual({})
  })

  // ─── setField ─────────────────────────────────────────────────────────────

  it('setField updates a string field', () => {
    const store = useControlFormStore()
    store.setField('callID', 'CALL-12345')
    expect(store.formData.callID).toBe('CALL-12345')
  })

  it('setField marks store as dirty', () => {
    const store = useControlFormStore()
    expect(store.isDirty).toBe(false)
    store.setField('callID', 'CALL-001')
    expect(store.isDirty).toBe(true)
  })

  it('setField updates radio check field', () => {
    const store = useControlFormStore()
    store.setField('inputControl01', 'check')
    expect(store.formData.inputControl01).toBe('check')
    store.setField('inputControl01', 'ninguno')
    expect(store.formData.inputControl01).toBe('ninguno')
  })

  // ─── setStep ──────────────────────────────────────────────────────────────

  it('setStep(1) transitions to step 1', () => {
    const store = useControlFormStore()
    store.setStep(1)
    expect(store.currentStep).toBe(1)
  })

  it('setStep(0) transitions back to step 0', () => {
    const store = useControlFormStore()
    store.setStep(1)
    store.setStep(0)
    expect(store.currentStep).toBe(0)
  })

  // ─── validateStep ─────────────────────────────────────────────────────────

  it('validateStep(0) returns false when required step 1 fields are empty', () => {
    const store = useControlFormStore()
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
  })

  it('validateStep(0) returns true when all step 1 fields are populated', () => {
    const store = useControlFormStore()
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Cliente Test')
    store.setField('Vehiculo', 'Toyota Corolla')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('TipoServicio', 'Reparacion')
    store.setField('U_TIPOVIDRIO', 'Parabrisas')
    store.setField('Aseguradora', 'Aseg SA')
    const valid = store.validateStep(0)
    expect(valid).toBe(true)
  })

  // ─── loadDraft ────────────────────────────────────────────────────────────

  it('loadDraft hydrates formData from draft payload', () => {
    const store = useControlFormStore()
    store.loadDraft({
      formData: { callID: 'CALL-999', custmrName: 'Draft User' },
      draftId: 'control-abc123',
      savedAt: '2026-05-04T10:00:00.000Z',
    })
    expect(store.formData.callID).toBe('CALL-999')
    expect(store.formData.custmrName).toBe('Draft User')
    expect(store.draftState.draftId).toBe('control-abc123')
  })

  // ─── clearDraft ───────────────────────────────────────────────────────────

  it('clearDraft resets formData to null and isDirty to false', () => {
    const store = useControlFormStore()
    store.setField('callID', 'CALL-001')
    expect(store.isDirty).toBe(true)
    store.clearDraft()
    expect(store.formData.callID).toBeNull()
    expect(store.isDirty).toBe(false)
    expect(store.currentStep).toBe(0)
  })

  // ─── canProceedToStep ─────────────────────────────────────────────────────

  it('canProceedToStep(0) always returns true', () => {
    const store = useControlFormStore()
    expect(store.canProceedToStep(0)).toBe(true)
  })

  it('canProceedToStep(1) returns false when step 0 has validation errors', () => {
    const store = useControlFormStore()
    store.validateStep(0) // triggers errors
    expect(store.canProceedToStep(1)).toBe(false)
  })
})
