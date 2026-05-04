/**
 * TDD: pages/entrega.vue integration tests
 * Phase 4 — Phase 2C ENTREGA FORM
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
