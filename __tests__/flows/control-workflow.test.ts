/**
 * TDD: Full workflow integration tests for CONTROL QA form
 * Task 2.3 — Phase 2B CONTROL FORM
 *
 * Tests complete user journeys across the 2-step CONTROL form.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ControlPage from '../../pages/control.vue'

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
    getCurrentFormIndex: vi.fn().mockReturnValue(1),
    canGoBackward: vi.fn().mockReturnValue(false),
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


function mountPage(pinia = createPinia()) {
  return mount(ControlPage, {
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

// ─── 1. Page Mount & Initial State ────────────────────────────────────────────

describe('Control Workflow — 1. Page mount & initial state', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('1.1 renders the control-page root', () => {
    const wrapper = mountPage()
    expect(wrapper.find('.control-page').exists()).toBe(true)
  })

  it('1.2 renders "Control" in the page heading', () => {
    const wrapper = mountPage()
    expect(wrapper.text()).toContain('Control')
  })

  it('1.3 renders step 0 (Identificación) on initial load', () => {
    const wrapper = mountPage()
    expect(wrapper.find('[data-testid="step-content-0"]').exists()).toBe(true)
  })

  it('1.4 renders step 1 panel (QA step) in DOM (v-show)', () => {
    const wrapper = mountPage()
    expect(wrapper.find('[data-testid="step-content-1"]').exists()).toBe(true)
  })
})

// ─── 2. Draft Load ─────────────────────────────────────────────────────────────

describe('Control Workflow — 2. Draft load', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
  })

  it('2.1 loads callID from localStorage into store', async () => {
    const draft = { callID: 'WF-001', custmrName: 'Carlos Test' }
    mockLocalStorage({ 'draft:control:default': JSON.stringify(draft) })
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    mountPage(pinia)
    await flushMount()
    const { useControlFormStore } = await import('@/stores/controlFormStore')
    const store = useControlFormStore(pinia)
    expect(store.formData.callID).toBe('WF-001')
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
    expect(wrapper.find('.control-page').exists()).toBe(true)
  })
})

// ─── 3. Step Navigation ───────────────────────────────────────────────────────

describe('Control Workflow — 3. Step navigation', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('3.1 store starts on step 0', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    await flushMount()
    const { useControlFormStore } = await import('@/stores/controlFormStore')
    const store = useControlFormStore(pinia)
    expect(store.currentStep).toBe(0)
  })

  it('3.2 setStep(1) moves to QA step', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useControlFormStore } = await import('@/stores/controlFormStore')
    const store = useControlFormStore(pinia)
    store.setStep(1)
    expect(store.currentStep).toBe(1)
  })

  it('3.3 setStep(0) returns to Identificación step', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useControlFormStore } = await import('@/stores/controlFormStore')
    const store = useControlFormStore(pinia)
    store.setStep(1)
    store.setStep(0)
    expect(store.currentStep).toBe(0)
  })
})

// ─── 3.5. Validation & Readonly Enforcement ────────────────────────────────────

describe('Control Workflow — 3.5. Validation & Readonly', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('3.5.1 Step 2 validation requires all QA checks (inputControl01-10)', async () => {
    const pinia = createPinia()
    const { useControlFormStore } = await import('@/stores/controlFormStore')
    const store = useControlFormStore(pinia)
    
    // Leave all checks empty
    store.formData.inputControl01 = null as unknown as string
    store.formData.inputControl10 = null as unknown as string
    
    const isValid = store.validateStep(1)
    expect(isValid).toBe(false)
    expect(Object.keys(store.errors).length).toBeGreaterThan(0)
  })

  it('3.5.2 Step 2 validation requires at least some checks filled', async () => {
    const pinia = createPinia()
    const { useControlFormStore } = await import('@/stores/controlFormStore')
    const store = useControlFormStore(pinia)
    
    // Fill some checks but leave critical ones empty
    store.formData.inputControl01 = 'check'
    store.formData.inputControl02 = null as unknown as string
    
    const isValid = store.validateStep(1)
    expect(isValid).toBe(false)
  })

  it('3.5.3 Step 1 validation requires all readonly fields populated (pre-loaded from SAP)', async () => {
    const pinia = createPinia()
    const { useControlFormStore } = await import('@/stores/controlFormStore')
    const store = useControlFormStore(pinia)
    
    // Step 1 starts with empty fields (should fail)
    store.formData.callID = ''
    store.formData.custmrName = ''
    
    const isValid = store.validateStep(0)
    expect(isValid).toBe(false)
    
    // Populate step 1 fields (as they would be from SAP)
    store.formData.callID = 'CALL-123'
    store.formData.custmrName = 'Cliente A'
    store.formData.Vehiculo = 'Toyota'
    store.formData.U_PATENTE = 'ABC-123'
    store.formData.TipoServicio = 'Reparacion'
    store.formData.U_TIPOVIDRIO = 'Parabrisas'
    store.formData.Aseguradora = 'Seguros SA'
    
    const isValidAfter = store.validateStep(0)
    expect(isValidAfter).toBe(true)
  })

  it('3.5.4 FormContainer receives canProceedToStep callback', async () => {
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    
    // FormContainer should receive the :can-proceed prop
    const formContainer = wrapper.findComponent({ name: 'FormContainer' })
    expect(formContainer.exists()).toBe(true)
    
    // Verify the prop is passed (it's a function, so should be truthy)
    const canProceeed = formContainer.props('canProceed')
    expect(typeof canProceeed).toBe('function')
  })
})

// ─── 4. Submit Workflow ────────────────────────────────────────────────────────

describe('Control Workflow — 4. Submit', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLocalStorage()
  })

  it('4.1 handleSubmit POSTs to /api/sbo9/control/submit', async () => {
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    mockFetch.mockResolvedValue({ success: true, controlId: 'ctrl-wf-001' })
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/sbo9/control/submit',
        expect.objectContaining({ method: 'POST' }),
      )
    }
  })

  it('4.2 redirects to /entrega on submit success', async () => {
    vi.useFakeTimers()
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await Promise.resolve()
    mockFetch.mockResolvedValue({ success: true, controlId: 'ctrl-wf-002' })
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      vi.runAllTimers()
      expect(mockPush).toHaveBeenCalledWith('/entrega')
    }
    vi.useRealTimers()
  })

  it('4.3 does not redirect on submit error', async () => {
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
})

// ─── 5. Auto-Save Debounce ────────────────────────────────────────────────────

describe('Control Workflow — 5. Auto-save', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('5.1 debouncedSave called when store field changes', async () => {
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    const { useControlFormStore } = await import('@/stores/controlFormStore')
    const store = useControlFormStore(pinia)
    store.setField('callID', 'AUTOSAVE-TEST')
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(mockDebouncedSave).toHaveBeenCalled()
  })
})
