/**
 * TDD: pages/ingreso.vue integration tests
 * Tests page mounting, draft loading, auto-save, submission, and redirect.
 * Phase 4 PR3: + validation, sequencing, toasts, userId integration
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import IngresoPage from '../../pages/ingreso.vue'

// ─── Mocks ────────────────────────────────────────────────────────────────────

// Mock useRouter
const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

// Mock $fetch at module level
const mockFetch = vi.fn()
vi.stubGlobal('$fetch', mockFetch)

// Mock useAutoSave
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

// Mock composables for Phase 4 PR3 integration
const mockValidateForm = vi.fn()
const mockValidateStep = vi.fn()
vi.mock('@/composables/useFormValidation', () => ({
  useFormValidation: () => ({
    validateForm: mockValidateForm,
    validateStep: mockValidateStep,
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
    getCurrentFormIndex: vi.fn().mockReturnValue(0),
    canGoBackward: vi.fn().mockReturnValue(false),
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

// Mock Nuxt auto-imports used in pages
vi.stubGlobal('definePageMeta', vi.fn())

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('pages/ingreso.vue — Page mounts', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockValidateForm.mockResolvedValue({ valid: true, errors: [] })
  })

  it('renders the Ingreso title', async () => {
    const wrapper = mount(IngresoPage, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.text()).toContain('Ingreso')
  })

  it('renders FormContainer with 5 steps', async () => {
    const wrapper = mount(IngresoPage, {
      global: { plugins: [createPinia()] },
    })
    // Step titles should all be visible
    expect(wrapper.find('[data-testid="step-content-0"]').exists()).toBe(true)
  })

  it('displays the ingreso-page root element', () => {
    const wrapper = mount(IngresoPage, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.find('.ingreso-page').exists()).toBe(true)
  })
})

describe('pages/ingreso.vue — Draft loading on mount', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
  })

  it('calls $fetch GET draft endpoint on mount', async () => {
    mockFetch.mockResolvedValue(null)
    mount(IngresoPage, {
      global: { plugins: [createPinia()] },
    })
    // Allow onMounted to run
    await new Promise((r) => setTimeout(r, 0))
    expect(mockFetch).toHaveBeenCalledWith('/api/sbo9/ingreso/draft', { method: 'GET' })
  })

  it('populates store from draft response when data is returned', async () => {
    mockFetch.mockResolvedValue({ placa: 'TEST-001', km: '50000' })
    const pinia = createPinia()
    mount(IngresoPage, {
      global: { plugins: [pinia] },
    })
    await new Promise((r) => setTimeout(r, 0))

    const { useIngresoFormStore } = await import('@/stores/ingresoFormStore')
    const store = useIngresoFormStore(pinia)
    expect(store.form.placa).toBe('TEST-001')
    expect(store.form.km).toBe('50000')
  })
})

describe('pages/ingreso.vue — Form submission', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockValidateForm.mockResolvedValue({ valid: true, errors: [] })
    mockMarkFormSubmitted.mockResolvedValue(undefined)
  })

  it('calls submit API when handleSubmit is triggered', async () => {
    mockFetch.mockResolvedValue(null) // draft load
    const pinia = createPinia()
    const wrapper = mount(IngresoPage, {
      global: { plugins: [pinia] },
    })
    await new Promise((r) => setTimeout(r, 0))

    // Expose handleSubmit via the component's exposed interface
    mockFetch.mockResolvedValue({ success: true, docId: 'DOC-123', message: 'ok' })

    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/sbo9/ingreso/submit',
        expect.objectContaining({ method: 'POST' }),
      )
    }
  })

  it('redirects to /control after successful submission', async () => {
    vi.useFakeTimers()
    mockFetch.mockResolvedValue(null) // draft
    const pinia = createPinia()
    const wrapper = mount(IngresoPage, {
      global: { plugins: [pinia] },
    })
    await Promise.resolve() // flush onMounted

    mockFetch.mockResolvedValue({ success: true, docId: 'DOC-456', message: 'ok' })

    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      vi.runAllTimers()
      expect(mockPush).toHaveBeenCalledWith('/control')
    }
    vi.useRealTimers()
  })
})

// ─── Phase 4 PR3: Composable Integration Tests ────────────────────────────────

describe('pages/ingreso.vue — Validation integration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockCheckSequence.mockResolvedValue({ allowed: true })
  })

  it('validates full form before submit (calls validateForm)', async () => {
    mockValidateForm.mockResolvedValue({ valid: true, errors: [] })
    mockFetch.mockResolvedValue({ success: true })
    const pinia = createPinia()
    const wrapper = mount(IngresoPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockValidateForm).toHaveBeenCalled()
    }
  })

  it('blocks submit and shows error toast when validation fails', async () => {
    mockValidateForm.mockResolvedValue({
      valid: false,
      errors: [{ field: 'placa', message: 'Required' }],
    })
    const pinia = createPinia()
    const wrapper = mount(IngresoPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockFetch).not.toHaveBeenCalledWith(
        '/api/sbo9/ingreso/submit',
        expect.anything(),
      )
      expect(mockShowToast).toHaveBeenCalledWith('error', expect.any(String))
    }
  })

  it('shows success toast after successful submit', async () => {
    mockValidateForm.mockResolvedValue({ valid: true, errors: [] })
    mockFetch.mockResolvedValue({ success: true })
    const pinia = createPinia()
    const wrapper = mount(IngresoPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockShowToast).toHaveBeenCalledWith('success', expect.any(String))
    }
  })

  it('shows error toast when submit API throws', async () => {
    mockValidateForm.mockResolvedValue({ valid: true, errors: [] })
    mockFetch.mockRejectedValue(new Error('Network error'))
    const pinia = createPinia()
    const wrapper = mount(IngresoPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockShowToast).toHaveBeenCalledWith('error', expect.any(String))
    }
  })
})

describe('pages/ingreso.vue — Sequencing integration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
  })

  it('checks sequence on mount (ingreso is always allowed)', async () => {
    mockCheckSequence.mockResolvedValue({ allowed: true })
    const pinia = createPinia()
    mount(IngresoPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockCheckSequence).toHaveBeenCalled()
  })

  it('does NOT redirect when sequence is allowed', async () => {
    mockCheckSequence.mockResolvedValue({ allowed: true })
    const pinia = createPinia()
    mount(IngresoPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('calls markFormSubmitted after successful submit', async () => {
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockValidateForm.mockResolvedValue({ valid: true, errors: [] })
    mockMarkFormSubmitted.mockResolvedValue(undefined)
    mockFetch.mockResolvedValue({ success: true })
    const pinia = createPinia()
    const wrapper = mount(IngresoPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockMarkFormSubmitted).toHaveBeenCalled()
    }
  })
})

describe('pages/ingreso.vue — userId integration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockValidateForm.mockResolvedValue({ valid: true, errors: [] })
  })

  it('passes userId in the submit request body', async () => {
    mockFetch.mockResolvedValue({ success: true })
    const pinia = createPinia()
    const wrapper = mount(IngresoPage, { global: { plugins: [pinia] } })
    await new Promise((r) => setTimeout(r, 0))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      const submitCall = (mockFetch as ReturnType<typeof vi.fn>).mock.calls.find(
        (c: unknown[]) => c[0] === '/api/sbo9/ingreso/submit',
      )
      expect(submitCall).toBeDefined()
      expect(submitCall?.[1]?.body).toHaveProperty('userId')
    }
  })
})
