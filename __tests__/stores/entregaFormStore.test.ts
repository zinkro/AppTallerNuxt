/**
 * TDD: entregaFormStore tests
 * Phase 2 — Phase 2C ENTREGA FORM
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

describe('entregaFormStore — initialization', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('initializes formData with all 13 fields as null/false', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    expect(store.formData.callID).toBeNull()
    expect(store.formData.NombreRecepcion).toBeNull()
    expect(store.formData.RutRecepcion).toBeNull()
    expect(store.formData.canvasFirma).toBeNull()
    expect(store.formData.inputClienteNoDisponible01).toBe(false)
  })

  it('initializes currentStep as 0', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    expect(store.currentStep).toBe(0)
  })

  it('initializes isSubmitting as false', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    expect(store.isSubmitting).toBe(false)
  })

  it('initializes errors as empty object', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    expect(store.errors).toEqual({})
  })
})

describe('entregaFormStore — setField', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('setField updates NombreRecepcion', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.setField('NombreRecepcion', 'Maria Lopez')
    expect(store.formData.NombreRecepcion).toBe('Maria Lopez')
  })

  it('setField updates callID', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.setField('callID', 'CALL-999')
    expect(store.formData.callID).toBe('CALL-999')
  })

  it('setField updates boolean field inputClienteNoDisponible01', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.setField('inputClienteNoDisponible01', true)
    expect(store.formData.inputClienteNoDisponible01).toBe(true)
  })
})

describe('entregaFormStore — validateStep', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('validateStep(0) returns false when required fields are empty', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
    expect(Object.keys(store.errors).length).toBeGreaterThan(0)
  })

  it('validateStep(0) returns false when NombreRecepcion is missing', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Juan')
    store.setField('Vehiculo', 'Toyota')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('RutRecepcion', '12.345.678-9')
    store.setField('inputVidrio01', 'co')
    store.setField('inputClienteNoDisponible01', false)
    store.setField('canvasFirma', 'data:image/png;base64,abc')
    // NombreRecepcion left empty
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
  })

  it('validateStep(0) returns false when RUT is invalid', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Juan')
    store.setField('Vehiculo', 'Toyota')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('NombreRecepcion', 'Maria')
    store.setField('RutRecepcion', '12345678') // invalid
    store.setField('inputVidrio01', 'co')
    store.setField('inputClienteNoDisponible01', false)
    store.setField('canvasFirma', 'data:image/png;base64,abc')
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
    expect(store.errors.RutRecepcion).toBeTruthy()
  })

  it('conditional: signature optional when clienteNoDisponible is true', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Juan')
    store.setField('Vehiculo', 'Toyota')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('NombreRecepcion', 'Maria')
    store.setField('RutRecepcion', '12.345.678-9')
    store.setField('inputVidrio01', 'co')
    store.setField('inputClienteNoDisponible01', true)
    // No signature — should still pass
    const valid = store.validateStep(0)
    expect(valid).toBe(true)
  })

  it('conditional: signature required when clienteNoDisponible is false', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Juan')
    store.setField('Vehiculo', 'Toyota')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('NombreRecepcion', 'Maria')
    store.setField('RutRecepcion', '12.345.678-9')
    store.setField('inputVidrio01', 'co')
    store.setField('inputClienteNoDisponible01', false)
    // No signature
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
    expect(store.errors.canvasFirma).toBeTruthy()
  })
})

describe('entregaFormStore — loadDraft / saveDraft / clearDraft', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('loadDraft hydrates formData from draft payload', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.loadDraft({
      formData: { callID: 'CALL-999', NombreRecepcion: 'Draft User' },
      draftId: 'entrega-abc123',
      savedAt: '2026-05-04T10:00:00.000Z',
    })
    expect(store.formData.callID).toBe('CALL-999')
    expect(store.formData.NombreRecepcion).toBe('Draft User')
  })

  it('saveDraft persists to localStorage with correct key', async () => {
    const mockSetItem = vi.fn()
    vi.stubGlobal('localStorage', {
      getItem: vi.fn().mockReturnValue(null),
      setItem: mockSetItem,
      removeItem: vi.fn(),
    })

    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.setField('callID', 'CALL-DRAFT-01')
    store.saveDraft()

    expect(mockSetItem).toHaveBeenCalledWith(
      'draft:entrega:CALL-DRAFT-01',
      expect.any(String),
    )
  })

  it('loadDraft from localStorage restores callID', async () => {
    const draftData = { callID: 'CALL-LS-01', NombreRecepcion: 'LocalUser' }
    vi.stubGlobal('localStorage', {
      getItem: vi.fn().mockReturnValue(JSON.stringify(draftData)),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    })

    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.loadDraftFromLocalStorage('CALL-LS-01')

    expect(store.formData.callID).toBe('CALL-LS-01')
    expect(store.formData.NombreRecepcion).toBe('LocalUser')
  })

  it('clearDraft resets formData to defaults', async () => {
    const { useEntregaFormStore } = await import('../../stores/entregaFormStore')
    const store = useEntregaFormStore()
    store.setField('callID', 'CALL-001')
    store.setField('NombreRecepcion', 'Someone')
    store.clearDraft()
    expect(store.formData.callID).toBeNull()
    expect(store.formData.NombreRecepcion).toBeNull()
  })
})
