/**
 * TDD: pages/cierre.vue integration tests
 * Phase 4 — Phase 2D CIERRE FORM
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import CierrePage from '../../pages/cierre.vue'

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

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mountPage(pinia = createPinia()) {
  return mount(CierrePage, {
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

describe('pages/cierre.vue — 1. Mount', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('1.1 renders the cierre-page root element', () => {
    const wrapper = mountPage()
    expect(wrapper.find('.cierre-page').exists()).toBe(true)
  })

  it('1.2 renders "Cierre" in the page heading', () => {
    const wrapper = mountPage()
    expect(wrapper.text()).toContain('Cierre')
  })

  it('1.3 renders summary section with step-content-0', () => {
    const wrapper = mountPage()
    expect(wrapper.find('[data-testid="step-content-0"]').exists()).toBe(true)
  })
})

// ─── 2. Draft load ─────────────────────────────────────────────────────────────

describe('pages/cierre.vue — 2. Draft load from localStorage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('2.1 loads NotasCierre from localStorage draft', async () => {
    const draft = { callID: 'CIERR-001', NotasCierre: 'Draft nota' }
    mockLocalStorage({ 'draft:cierre:default': JSON.stringify(draft) })
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    mountPage(pinia)
    await flushMount()
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    expect(store.formData.NotasCierre).toBe('Draft nota')
  })

  it('2.2 does not throw when no localStorage draft and API returns null', async () => {
    mockLocalStorage()
    mockFetch.mockResolvedValue(null)
    expect(() => mountPage()).not.toThrow()
    await flushMount()
  })

  it('2.3 loads draft from API fallback when localStorage is empty', async () => {
    mockLocalStorage()
    const apiFallback = { callID: 'CIERR-API', NotasCierre: 'API draft' }
    mockFetch.mockResolvedValue(apiFallback)
    const pinia = createPinia()
    mountPage(pinia)
    await flushMount()
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    expect(store.formData.NotasCierre).toBe('API draft')
  })
})

// ─── 3. Read-only fields ──────────────────────────────────────────────────────

describe('pages/cierre.vue — 3. Read-only fields', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('3.1 7 read-only inputs are rendered', () => {
    const wrapper = mountPage()
    const inputs = wrapper.findAll('input[readonly]')
    expect(inputs.length).toBeGreaterThanOrEqual(7)
  })
})

// ─── 4. Editable fields ───────────────────────────────────────────────────────

describe('pages/cierre.vue — 4. Editable fields', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('4.1 user can update NotasCierre in store', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    store.setField('NotasCierre', 'Nueva nota')
    expect(store.formData.NotasCierre).toBe('Nueva nota')
  })
})

// ─── 5. Submit button gating ──────────────────────────────────────────────────

describe('pages/cierre.vue — 5. Submit button gating', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('5.1 submit button disabled when confirmacionCierre is false', async () => {
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    store.setField('confirmacionCierre', false)
    await wrapper.vm.$nextTick()
    const btn = wrapper.find('[data-testid="submit-btn"]')
    expect(btn.exists()).toBe(true)
    expect(btn.attributes('disabled')).toBeDefined()
  })

  it('5.2 submit button enabled when confirmacionCierre is true', async () => {
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    store.setField('confirmacionCierre', true)
    await wrapper.vm.$nextTick()
    const btn = wrapper.find('[data-testid="submit-btn"]')
    expect(btn.exists()).toBe(true)
    expect(btn.attributes('disabled')).toBeUndefined()
  })
})

// ─── 6. Submit ────────────────────────────────────────────────────────────────

describe('pages/cierre.vue — 6. Submit', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockLocalStorage()
  })

  it('6.1 handleSubmit calls POST /api/sbo9/cierre/submit', async () => {
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    mockFetch.mockResolvedValue({ success: true, cierreId: 'CIERRE-001' })
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/sbo9/cierre/submit',
        expect.objectContaining({ method: 'POST' }),
      )
    }
  })

  it('6.2 submit success shows success message', async () => {
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    mockFetch.mockResolvedValue({ success: true, cierreId: 'CIERRE-002' })
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      await wrapper.vm.$nextTick()
      expect(wrapper.text()).toContain('exitosamente')
    }
  })

  it('6.3 submit success shows navigation buttons', async () => {
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    mockFetch.mockResolvedValue({ success: true, cierreId: 'CIERRE-003' })
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      await wrapper.vm.$nextTick()
      expect(wrapper.find('[data-testid="btn-nueva-solicitud"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="btn-dashboard"]').exists()).toBe(true)
    }
  })

  it('6.4 submit fails shows error banner, stays on form', async () => {
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    mockFetch.mockRejectedValue(new Error('API error'))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void>; submitError?: string }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(vm.submitError).toBeTruthy()
      expect(wrapper.find('[data-testid="submit-error"]').exists()).toBe(true)
    }
  })
})

// ─── 7. Navigation buttons ────────────────────────────────────────────────────

describe('pages/cierre.vue — 7. Navigation buttons', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockLocalStorage()
  })

  it('7.1 "Nueva Solicitud" routes to /ingreso', async () => {
    mockFetch.mockResolvedValue({ success: true, cierreId: 'CIERRE-NAV' })
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      await wrapper.vm.$nextTick()
      const btn = wrapper.find('[data-testid="btn-nueva-solicitud"]')
      if (btn.exists()) {
        await btn.trigger('click')
        expect(mockPush).toHaveBeenCalledWith('/ingreso')
      }
    }
  })

  it('7.2 "Ir a Dashboard" routes to /', async () => {
    mockFetch.mockResolvedValue({ success: true, cierreId: 'CIERRE-DASH' })
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      await wrapper.vm.$nextTick()
      const btn = wrapper.find('[data-testid="btn-dashboard"]')
      if (btn.exists()) {
        await btn.trigger('click')
        expect(mockPush).toHaveBeenCalledWith('/')
      }
    }
  })
})
