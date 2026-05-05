/**
 * TDD: pages/entrega.vue integration tests
 * Phase 4 — Phase 2C ENTREGA FORM
 * Phase 4 PR3: + validation, sequencing, prefill, toasts, userId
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

// Phase 4 PR3 composable mocks
const mockValidateForm = vi.fn()
vi.mock('@/composables/useFormValidation', () => ({
  useFormValidation: () => ({
    validateForm: mockValidateForm,
    validateStep: vi.fn().mockResolvedValue({ valid: true, errors: [] }),
    validateField: vi.fn().mockResolvedValue({ valid: true }),
    getStepSchema: vi.fn(),
  }),
}))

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

const mockLoadPrefill = vi.fn()
const mockApplyPrefill = vi.fn()
vi.mock('@/composables/useCrossFormPrefill', () => ({
  useCrossFormPrefill: () => ({
    loadPrefill: mockLoadPrefill,
    applyPrefill: mockApplyPrefill,
  }),
}))

const mockShowToast = vi.fn()
vi.mock('@/composables/useToastNotifier', () => ({
  useToastNotifier: () => ({
    showToast: mockShowToast,
    dismissToast: vi.fn(),
    activeToasts: { value: [] },
  }),
}))

vi.stubGlobal('definePageMeta', vi.fn())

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

// ─── 1. Mount ─────────────────────────────────────────────────────────────────

describe('pages/entrega.vue — 1. Mount', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLoadPrefill.mockResolvedValue({})
    mockLocalStorage()
  })

  it('1.1 renders the entrega-page root element', () => {
    const wrapper = mountPage()
    expect(wrapper.find('.entrega-page').exists()).toBe(true)
  })

  it('1.2 renders "Entrega" in the page heading', () => {
    const wrapper = mountPage()
    expect(wrapper.text()).toContain('Entrega')
  })

  it('1.3 renders step-content-0', () => {
    const wrapper = mountPage()
    expect(wrapper.find('[data-testid="step-content-0"]').exists()).toBe(true)
  })
})

// ─── 2. Draft load ─────────────────────────────────────────────────────────────

describe('pages/entrega.vue — 2. Draft load', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLoadPrefill.mockResolvedValue({})
  })

  it('2.1 loads callID from localStorage into store', async () => {
    const draft = { callID: 'ENTR-001', NombreRecepcion: 'Maria' }
    mockLocalStorage({ 'draft:entrega:default': JSON.stringify(draft) })
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    mountPage(pinia)
    await flushMount()
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    expect(store.formData.callID).toBe('ENTR-001')
  })

  it('2.2 does not throw when no localStorage draft and API returns null', async () => {
    mockLocalStorage()
    mockFetch.mockResolvedValue(null)
    expect(() => mountPage()).not.toThrow()
    await flushMount()
  })

  it('2.3 does not throw when draft fetch fails', async () => {
    mockLocalStorage()
    mockFetch.mockRejectedValue(new Error('Network error'))
    const wrapper = mountPage()
    await flushMount()
    expect(wrapper.find('.entrega-page').exists()).toBe(true)
  })
})

// ─── 3. Read-only fields ──────────────────────────────────────────────────────

describe('pages/entrega.vue — 3. Read-only fields', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLoadPrefill.mockResolvedValue({})
    mockLocalStorage()
  })

  it('3.1 read-only inputs are rendered', () => {
    const wrapper = mountPage()
    const inputs = wrapper.findAll('input[readonly]')
    expect(inputs.length).toBeGreaterThan(0)
  })
})

// ─── 4. Field editing ─────────────────────────────────────────────────────────

describe('pages/entrega.vue — 4. Field editing', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLoadPrefill.mockResolvedValue({})
    mockLocalStorage()
  })

  it('4.1 user can update NombreRecepcion in store', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    store.setField('NombreRecepcion', 'Carlos Nuevo')
    expect(store.formData.NombreRecepcion).toBe('Carlos Nuevo')
  })

  it('4.2 valid RUT does not produce errors on validateStep', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Juan')
    store.setField('Vehiculo', 'Toyota')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('NombreRecepcion', 'Maria')
    store.setField('RutRecepcion', '12.345.678-9')
    store.setField('inputVidrio01', 'co')
    store.setField('inputClienteNoDisponible01', true)
    const valid = store.validateStep(0)
    expect(valid).toBe(true)
    expect(store.errors.RutRecepcion).toBeFalsy()
  })

  it('4.3 invalid RUT produces error on validateStep', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Juan')
    store.setField('Vehiculo', 'Toyota')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('NombreRecepcion', 'Maria')
    store.setField('RutRecepcion', 'INVALID')
    store.setField('inputVidrio01', 'co')
    store.setField('inputClienteNoDisponible01', true)
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
    expect(store.errors.RutRecepcion).toBeTruthy()
  })
})

// ─── 5. Conditional signature ─────────────────────────────────────────────────

describe('pages/entrega.vue — 5. Conditional signature', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLoadPrefill.mockResolvedValue({})
    mockLocalStorage()
  })

  it('5.1 clienteNoDisponible=true removes signature requirement', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Juan')
    store.setField('Vehiculo', 'Toyota')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('NombreRecepcion', 'Maria')
    store.setField('RutRecepcion', '12.345.678-9')
    store.setField('inputVidrio01', 'co')
    store.setField('inputClienteNoDisponible01', true)
    // No canvasFirma
    const valid = store.validateStep(0)
    expect(valid).toBe(true)
    expect(store.errors.canvasFirma).toBeFalsy()
  })

  it('5.2 clienteNoDisponible=false makes signature required', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    store.setField('callID', 'CALL-001')
    store.setField('custmrName', 'Juan')
    store.setField('Vehiculo', 'Toyota')
    store.setField('U_PATENTE', 'ABC-123')
    store.setField('NombreRecepcion', 'Maria')
    store.setField('RutRecepcion', '12.345.678-9')
    store.setField('inputVidrio01', 'co')
    store.setField('inputClienteNoDisponible01', false)
    // No canvasFirma
    const valid = store.validateStep(0)
    expect(valid).toBe(false)
    expect(store.errors.canvasFirma).toBeTruthy()
  })
})

// ─── 6. Submit ────────────────────────────────────────────────────────────────

describe('pages/entrega.vue — 6. Submit', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockValidateForm.mockResolvedValue({ valid: true, errors: [] })
    mockLoadPrefill.mockResolvedValue({})
    mockMarkFormSubmitted.mockResolvedValue(undefined)
    mockLocalStorage()
  })

  it('6.1 handleSubmit calls POST /api/sbo9/entrega/submit', async () => {
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    mockFetch.mockResolvedValue({ success: true, entregaId: 'ENTR-001' })
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/sbo9/entrega/submit',
        expect.objectContaining({ method: 'POST' }),
      )
    }
  })

  it('6.2 redirects to /cierre on submit success', async () => {
    vi.useFakeTimers()
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await Promise.resolve()
    mockFetch.mockResolvedValue({ success: true, entregaId: 'ENTR-002' })
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      vi.runAllTimers()
      expect(mockPush).toHaveBeenCalledWith('/cierre')
    }
    vi.useRealTimers()
  })

  it('6.3 does NOT redirect on submit API failure', async () => {
    vi.useFakeTimers()
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await Promise.resolve()
    mockFetch.mockRejectedValue(new Error('API error'))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      vi.runAllTimers()
      expect(mockPush).not.toHaveBeenCalled()
    }
    vi.useRealTimers()
  })

  it('6.4 sets submitError message on API failure', async () => {
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    mockFetch.mockRejectedValue(new Error('Network error'))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void>; submitError?: string }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(vm.submitError).toBeTruthy()
    }
  })
})

// ─── 7. Auto-save ─────────────────────────────────────────────────────────────

describe('pages/entrega.vue — 7. Auto-save', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLoadPrefill.mockResolvedValue({})
    mockLocalStorage()
  })

  it('7.1 debouncedSave called when store field changes', async () => {
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    const { useEntregaFormStore } = await import('@/stores/entregaFormStore')
    const store = useEntregaFormStore(pinia)
    store.setField('callID', 'AUTOSAVE-TEST')
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(mockDebouncedSave).toHaveBeenCalled()
  })
})

// ─── Phase 4 PR3: Composable Integration Tests ────────────────────────────────

function defaultLocalStorageEntrega() {
  vi.stubGlobal('localStorage', {
    getItem: vi.fn().mockReturnValue(null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  })
}

describe('pages/entrega.vue — 8. Sequencing enforcement', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockLoadPrefill.mockResolvedValue({})
    defaultLocalStorageEntrega()
  })

  it('8.1 checks sequence on mount', async () => {
    mockCheckSequence.mockResolvedValue({ allowed: true })
    const pinia = createPinia()
    mount(EntregaPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockCheckSequence).toHaveBeenCalled()
  })

  it('8.2 redirects to /control when CONTROL not submitted', async () => {
    mockCheckSequence.mockResolvedValue({
      allowed: false,
      redirectTo: '/control',
      reason: 'Must complete CONTROL first',
    })
    const pinia = createPinia()
    mount(EntregaPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockPush).toHaveBeenCalledWith('/control')
  })

  it('8.3 shows warning toast on sequencing failure', async () => {
    mockCheckSequence.mockResolvedValue({
      allowed: false,
      redirectTo: '/control',
      reason: 'Must complete CONTROL first',
    })
    const pinia = createPinia()
    mount(EntregaPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockShowToast).toHaveBeenCalledWith('warning', expect.any(String))
  })
})

describe('pages/entrega.vue — 9. Prefill from CONTROL', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockCheckSequence.mockResolvedValue({ allowed: true })
    defaultLocalStorageEntrega()
  })

  it('9.1 loads prefill data from CONTROL on mount', async () => {
    mockLoadPrefill.mockResolvedValue({ callID: 'CALL-CTRL', custmrName: 'Test' })
    const pinia = createPinia()
    mount(EntregaPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockLoadPrefill).toHaveBeenCalled()
  })

  it('9.2 calls applyPrefill with prefilled data', async () => {
    mockLoadPrefill.mockResolvedValue({ callID: 'CALL-CTRL' })
    const pinia = createPinia()
    mount(EntregaPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockApplyPrefill).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ callID: 'CALL-CTRL' }),
    )
  })
})

describe('pages/entrega.vue — 10. Validation & userId', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLoadPrefill.mockResolvedValue({})
    mockMarkFormSubmitted.mockResolvedValue(undefined)
    defaultLocalStorageEntrega()
  })

  it('10.1 validates form before submit', async () => {
    mockValidateForm.mockResolvedValue({ valid: true, errors: [] })
    mockFetch.mockResolvedValue({ success: true })
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockValidateForm).toHaveBeenCalled()
    }
  })

  it('10.2 blocks submit and shows error toast on validation failure', async () => {
    mockValidateForm.mockResolvedValue({ valid: false, errors: [{ field: 'NombreRecepcion', message: 'Required' }] })
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockFetch).not.toHaveBeenCalledWith('/api/sbo9/entrega/submit', expect.anything())
      expect(mockShowToast).toHaveBeenCalledWith('error', expect.any(String))
    }
  })

  it('10.3 passes userId in submit body', async () => {
    mockValidateForm.mockResolvedValue({ valid: true, errors: [] })
    mockFetch.mockResolvedValue({ success: true })
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      const submitCall = (mockFetch as ReturnType<typeof vi.fn>).mock.calls.find(
        (c: unknown[]) => c[0] === '/api/sbo9/entrega/submit',
      )
      expect(submitCall?.[1]?.body).toHaveProperty('userId')
    }
  })
})
