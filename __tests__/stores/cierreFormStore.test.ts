/**
 * TDD: cierreFormStore tests
 * Phase 2 — Phase 2D CIERRE FORM
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

describe('cierreFormStore — initialization', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('initializes formData with all 9 fields as null/false', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    expect(store.formData.callID).toBeNull()
    expect(store.formData.custmrName).toBeNull()
    expect(store.formData.NotasCierre).toBeNull()
    expect(store.formData.confirmacionCierre).toBe(false)
  })

  it('initializes currentStep as 0', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    expect(store.currentStep).toBe(0)
  })

  it('initializes isSubmitting as false', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    expect(store.isSubmitting).toBe(false)
  })

  it('initializes errors as empty object', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    expect(store.errors).toEqual({})
  })
})

describe('cierreFormStore — setField', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('setField updates NotasCierre', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    store.setField('NotasCierre', 'Instalación exitosa')
    expect(store.formData.NotasCierre).toBe('Instalación exitosa')
  })

  it('setField updates confirmacionCierre boolean', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    store.setField('confirmacionCierre', true)
    expect(store.formData.confirmacionCierre).toBe(true)
  })

  it('setField updates callID', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    store.setField('callID', 'CALL-777')
    expect(store.formData.callID).toBe('CALL-777')
  })
})

describe('cierreFormStore — validateStep', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('validateStep(0) returns false when confirmacionCierre is false', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Juan')
    store.setField('Vehiculo', 'Toyota')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('FechaHoraCierre', '2026-05-04T10:00:00.000Z')
    store.setField('EstadoVidrio', 'Colocado')
    store.setField('Tecnico', 'Pedro')
    store.setField('confirmacionCierre', false)
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
    expect(store.errors.confirmacionCierre).toBeTruthy()
  })

  it('validateStep(0) returns true when confirmacionCierre is true', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Juan')
    store.setField('Vehiculo', 'Toyota')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('FechaHoraCierre', '2026-05-04T10:00:00.000Z')
    store.setField('EstadoVidrio', 'Colocado')
    store.setField('Tecnico', 'Pedro')
    store.setField('confirmacionCierre', true)
    const valid = store.validateStep(0)
    expect(valid).toBe(true)
  })

  it('validateStep(0) returns false when all fields are empty', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
    expect(Object.keys(store.errors).length).toBeGreaterThan(0)
  })
})

describe('cierreFormStore — loadDraft / saveDraft / clearDraft', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('loadDraft hydrates formData from draft payload', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    store.loadDraft({
      formData: { callID: 'CALL-999', NotasCierre: 'Draft note' },
      draftId: 'cierre-abc123',
      savedAt: '2026-05-04T10:00:00.000Z',
    })
    expect(store.formData.callID).toBe('CALL-999')
    expect(store.formData.NotasCierre).toBe('Draft note')
  })

  it('saveDraft persists to localStorage with correct key', async () => {
    const mockSetItem = vi.fn()
    vi.stubGlobal('localStorage', {
      getItem: vi.fn().mockReturnValue(null),
      setItem: mockSetItem,
      removeItem: vi.fn(),
    })

    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    store.setField('callID', 'CALL-DRAFT-01')
    store.saveDraft()

    expect(mockSetItem).toHaveBeenCalledWith(
      'draft:cierre:CALL-DRAFT-01',
      expect.any(String),
    )
  })

  it('loadDraftFromLocalStorage restores fields from localStorage', async () => {
    const draftData = { callID: 'CALL-LS-01', NotasCierre: 'Notas guardadas', confirmacionCierre: true }
    vi.stubGlobal('localStorage', {
      getItem: vi.fn().mockReturnValue(JSON.stringify(draftData)),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    })

    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    store.loadDraftFromLocalStorage('CALL-LS-01')

    expect(store.formData.callID).toBe('CALL-LS-01')
    expect(store.formData.NotasCierre).toBe('Notas guardadas')
    expect(store.formData.confirmacionCierre).toBe(true)
  })

  it('clearDraft resets formData to defaults', async () => {
    const { useCierreFormStore } = await import('../../stores/cierreFormStore')
    const store = useCierreFormStore()
    store.setField('callID', 'CALL-001')
    store.setField('NotasCierre', 'Some note')
    store.setField('confirmacionCierre', true)
    store.clearDraft()
    expect(store.formData.callID).toBeNull()
    expect(store.formData.NotasCierre).toBeNull()
    expect(store.formData.confirmacionCierre).toBe(false)
  })
})
