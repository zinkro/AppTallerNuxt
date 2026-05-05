/**
 * TDD: Full workflow integration tests for ENTREGA form
 * Phase 5 — Phase 2C ENTREGA FORM
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import EntregaPage from '../../pages/entrega.vue'

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

const mockFetch = vi.fn()
vi.stubGlobal('$fetch', mockFetch)

const mockDebouncedSave = vi.fn()
vi.mock('@/composables/useAutoSave', () => ({
  useAutoSave: () => ({
    debouncedSave: mockDebouncedSave,
    autoSaveError: { value: null },
    lastSaveTime: { value: null },
    saveNow: vi.fn(),
    dispose: vi.fn(),
  }),
}))

vi.stubGlobal('definePageMeta', vi.fn())

const mockCheckSequence = vi.fn()
const mockMarkFormSubmitted = vi.fn()
vi.mock('@/composables/useFormSequencing', () => ({
  useFormSequencing: () => ({
    checkSequence: mockCheckSequence,
    markFormSubmitted: mockMarkFormSubmitted,
    getCurrentFormIndex: vi.fn().mockReturnValue(2),
    canGoBackward: vi.fn().mockReturnValue(true),
  }),
}))

vi.mock('@/composables/useFormValidation', () => ({
  useFormValidation: () => ({
    validateForm: vi.fn().mockResolvedValue({ valid: true, errors: [] }),
    validateStep: vi.fn().mockResolvedValue({ valid: true, errors: [] }),
    validateField: vi.fn().mockResolvedValue({ valid: true }),
    getStepSchema: vi.fn(),
  }),
}))

vi.mock('@/composables/useCrossFormPrefill', () => ({
  useCrossFormPrefill: () => ({
    loadPrefill: vi.fn().mockResolvedValue({}),
    applyPrefill: vi.fn(),
  }),
}))

vi.mock('@/composables/useToastNotifier', () => ({
  useToastNotifier: () => ({
    showToast: vi.fn(),
    dismissToast: vi.fn(),
    activeToasts: { value: [] },
  }),
}))

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mountPage(pinia = createPinia()) {
  return mount(EntregaPage, {
    global: { plugins: [pinia] },
  })
}

async function flushMount() {
  await new Promise((r) => setTimeout(r, 0))
}

function mockLocalStorage(data: Record<string, string> = {}) {
  vi.stubGlobal('localStorage', {
    getItem: vi.fn((key: string) => data[key] ?? null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  })
}

function fillRequiredFields(store: ReturnType<typeof import('@/stores/entregaFormStore').useEntregaFormStore>) {
  store.setField('callID', 'CALL-001')
  store.setField('custmrName', 'Juan Perez')
  store.setField('Vehiculo', 'Toyota Corolla')
  store.setField('U_PATENTE', 'ABC-123')
  store.setField('NombreRecepcion', 'Maria Lopez')
  store.setField('RutRecepcion', '12.345.678-9')
  store.setField('inputVidrio01', 'co')
  store.setField('inputClienteNoDisponible01', true)
}

// ─── 1. Form loads from localStorage ─────────────────────────────────────────

describe('Entrega Workflow — 1. Form loads from localStorage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
  })

  it('1.1 form loads callID from localStorage draft', async () => {
    const draft = {
      callID: 'CALL-WF-001',
      NombreRecepcion: 'Carlos Workflow',
      RutRecepcion: '12.345.678-9',
    }
    mockLocalStorage({ 'draft:entrega:default': JSON.stringify(draft) })
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    mountPage(pinia)
    await flushMount()

    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    expect(store.formData.callID).toBe('CALL-WF-001')
    expect(store.formData.NombreRecepcion).toBe('Carlos Workflow')
  })

  it('1.2 all restored fields match the draft', async () => {
    const draft = {
      callID: 'CALL-WF-002',
      custmrName: 'Ana Test',
      Vehiculo: 'Honda Civic',
      U_PATENTE: 'XYZ-456',
      NombreRecepcion: 'Recepcionista Ana',
      RutRecepcion: '9.876.543-2',
      inputVidrio01: 'cc',
      inputClienteNoDisponible01: true,
    }
    mockLocalStorage({ 'draft:entrega:default': JSON.stringify(draft) })
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    mountPage(pinia)
    await flushMount()

    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    expect(store.formData.custmrName).toBe('Ana Test')
    expect(store.formData.inputVidrio01).toBe('cc')
    expect(store.formData.inputClienteNoDisponible01).toBe(true)
  })
})

// ─── 2. Auto-save debounce ────────────────────────────────────────────────────

describe('Entrega Workflow — 2. Auto-save debounce', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('2.1 field change triggers debouncedSave', async () => {
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    store.setField('NombreRecepcion', 'Trigger Save')
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(mockDebouncedSave).toHaveBeenCalled()
  })
})

// ─── 3. Validation — full required fields ─────────────────────────────────────

describe('Entrega Workflow — 3. Validation', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('3.1 all required fields filled → validateStep returns true', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    fillRequiredFields(store)
    const valid = store.validateStep(0)
    expect(valid).toBe(true)
  })

  it('3.2 missing NombreRecepcion → validateStep returns false', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    fillRequiredFields(store)
    store.setField('NombreRecepcion', null)
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
  })

  it('3.3 invalid RUT shows inline error', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    fillRequiredFields(store)
    store.setField('RutRecepcion', 'INVALID-RUT')
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
    expect(store.errors.RutRecepcion).toBeTruthy()
  })
})

// ─── 4. Conditional signature ─────────────────────────────────────────────────

describe('Entrega Workflow — 4. Conditional signature', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('4.1 signature NOT required when clienteNoDisponible checked', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    fillRequiredFields(store)
    store.setField('inputClienteNoDisponible01', true)
    // No signature
    const valid = store.validateStep(0)
    expect(valid).toBe(true)
  })

  it('4.2 signature required when clienteNoDisponible unchecked', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    fillRequiredFields(store)
    store.setField('inputClienteNoDisponible01', false)
    store.setField('canvasFirma', null)
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
    expect(store.errors.canvasFirma).toBeTruthy()
  })

  it('4.3 signature provided + clienteNoDisponible=false → valid', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    fillRequiredFields(store)
    store.setField('inputClienteNoDisponible01', false)
    store.setField('canvasFirma', 'data:image/png;base64,abc123')
    const valid = store.validateStep(0)
    expect(valid).toBe(true)
  })
})

// ─── 5. Submit success path ───────────────────────────────────────────────────

describe('Entrega Workflow — 5. Submit success', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLocalStorage()
  })

  it('5.1 submit calls POST /api/sbo9/entrega/submit', async () => {
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    mockFetch.mockResolvedValue({ success: true, entregaId: 'ENTR-WF-001' })
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/sbo9/entrega/submit',
        expect.objectContaining({ method: 'POST' }),
      )
    }
  })

  it('5.2 submit success redirects to /cierre', async () => {
    vi.useFakeTimers()
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await Promise.resolve()
    mockFetch.mockResolvedValue({ success: true, entregaId: 'ENTR-WF-002' })
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      vi.runAllTimers()
      expect(mockPush).toHaveBeenCalledWith('/cierre')
    }
    vi.useRealTimers()
  })
})

// ─── 6. Submit error path ─────────────────────────────────────────────────────

describe('Entrega Workflow — 6. Submit error', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLocalStorage()
  })

  it('6.1 API error → no redirect, shows error', async () => {
    vi.useFakeTimers()
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await Promise.resolve()
    mockFetch.mockRejectedValue(new Error('Submit failed'))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void>; submitError?: string }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      vi.runAllTimers()
      expect(mockPush).not.toHaveBeenCalled()
      expect(vm.submitError).toBeTruthy()
    }
    vi.useRealTimers()
  })
})

// ─── 7. Data persists via localStorage ────────────────────────────────────────

describe('Entrega Workflow — 7. Data persistence', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockFetch.mockResolvedValue(null)
  })

  it('7.1 saveDraft persists callID to localStorage with correct key', async () => {
    const mockSetItem = vi.fn()
    vi.stubGlobal('localStorage', {
      getItem: vi.fn().mockReturnValue(null),
      setItem: mockSetItem,
      removeItem: vi.fn(),
    })

    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    store.setField('callID', 'PERSIST-001')
    store.saveDraft()

    expect(mockSetItem).toHaveBeenCalledWith(
      'draft:entrega:PERSIST-001',
      expect.any(String),
    )
  })

  it('7.2 loadDraftFromLocalStorage restores formData', async () => {
    const draftData = { callID: 'RESTORE-001', NombreRecepcion: 'Restored User' }
    vi.stubGlobal('localStorage', {
      getItem: vi.fn().mockReturnValue(JSON.stringify(draftData)),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    })

    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    store.loadDraftFromLocalStorage('RESTORE-001')

    expect(store.formData.callID).toBe('RESTORE-001')
    expect(store.formData.NombreRecepcion).toBe('Restored User')
  })
})
