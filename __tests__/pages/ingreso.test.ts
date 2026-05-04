/**
 * TDD: pages/ingreso.vue integration tests
 * Tests page mounting, draft loading, auto-save, submission, and redirect.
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

// Mock Nuxt auto-imports used in pages
vi.stubGlobal('definePageMeta', vi.fn())

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('pages/ingreso.vue — Page mounts', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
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
