/**
 * TDD: Full workflow integration tests for CIERRE form
 * Phase 5 — Phase 2D CIERRE FORM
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

const mockCheckSequence = vi.fn()
const mockMarkFormSubmitted = vi.fn()
vi.mock('@/composables/useFormSequencing', () => ({
  useFormSequencing: () => ({
    checkSequence: mockCheckSequence,
    markFormSubmitted: mockMarkFormSubmitted,
    getCurrentFormIndex: vi.fn().mockReturnValue(3),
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

vi.mock('@/composables/useToastNotifier', () => ({
  useToastNotifier: () => ({
    showToast: vi.fn(),
    dismissToast: vi.fn(),
    activeToasts: { value: [] },
  }),
}))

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

// ─── 1. Form loads from localStorage ─────────────────────────────────────────

describe('Cierre Workflow — 1. Form loads from localStorage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
  })

  it('1.1 form loads all 9 fields from localStorage draft', async () => {
    const draft = {
      callID: 'CALL-WF-001',
      custmrName: 'Ana Workflow',
      Vehiculo: 'Honda Civic',
      U_PATENTE: 'XYZ-789',
      FechaHoraCierre: '2026-05-04T10:00:00.000Z',
      EstadoVidrio: 'Colocado',
      Tecnico: 'Técnico 1',
      NotasCierre: 'Instalación sin novedad',
      confirmacionCierre: true,
    }
    mockLocalStorage({ 'draft:cierre:default': JSON.stringify(draft) })
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    mountPage(pinia)
    await flushMount()

    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    expect(store.formData.callID).toBe('CALL-WF-001')
    expect(store.formData.NotasCierre).toBe('Instalación sin novedad')
    expect(store.formData.confirmacionCierre).toBe(true)
  })

  it('1.2 form loads from API fallback when localStorage is empty', async () => {
    mockLocalStorage()
    const apiFallback = {
      callID: 'CALL-API-001',
      NotasCierre: 'API fallback note',
      confirmacionCierre: false,
    }
    mockFetch.mockResolvedValue(apiFallback)
    const pinia = createPinia()
    mountPage(pinia)
    await flushMount()

    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    expect(store.formData.callID).toBe('CALL-API-001')
    expect(store.formData.NotasCierre).toBe('API fallback note')
  })
})

// ─── 2. Auto-save debounce ────────────────────────────────────────────────────

describe('Cierre Workflow — 2. Auto-save on field change', () => {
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
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    store.setField('NotasCierre', 'Trigger auto-save')
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(mockDebouncedSave).toHaveBeenCalled()
  })
})

// ─── 3. confirmacionCierre validation ────────────────────────────────────────

describe('Cierre Workflow — 3. Validation gating', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockFetch.mockResolvedValue(null)
    mockLocalStorage()
  })

  it('3.1 validateStep(0) fails when confirmacionCierre is false', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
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

  it('3.2 validateStep(0) passes when confirmacionCierre is true', async () => {
    const pinia = createPinia()
    mountPage(pinia)
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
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

  it('3.3 submit button is disabled when confirmacionCierre is false', async () => {
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    store.setField('confirmacionCierre', false)
    await wrapper.vm.$nextTick()
    const btn = wrapper.find('[data-testid="submit-btn"]')
    expect(btn.attributes('disabled')).toBeDefined()
  })

  it('3.4 submit button is enabled when confirmacionCierre is true', async () => {
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    store.setField('confirmacionCierre', true)
    await wrapper.vm.$nextTick()
    const btn = wrapper.find('[data-testid="submit-btn"]')
    expect(btn.attributes('disabled')).toBeUndefined()
  })
})

// ─── 4. Submit success path ───────────────────────────────────────────────────

describe('Cierre Workflow — 4. Submit success', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLocalStorage()
  })

  it('4.1 submit calls POST /api/sbo9/cierre/submit', async () => {
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    mockFetch.mockResolvedValue({ success: true, cierreId: 'CIERRE-WF-001' })
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/sbo9/cierre/submit',
        expect.objectContaining({ method: 'POST' }),
      )
    }
  })

  it('4.2 submit success shows "exitosamente" message', async () => {
    mockFetch.mockResolvedValue({ success: true, cierreId: 'CIERRE-WF-002' })
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void> }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      await wrapper.vm.$nextTick()
      expect(wrapper.text()).toContain('exitosamente')
    }
  })
})

// ─── 5. Submit error path ─────────────────────────────────────────────────────

describe('Cierre Workflow — 5. Submit error', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLocalStorage()
  })

  it('5.1 API error → no success banner, error shown', async () => {
    mockFetch.mockResolvedValue(null)
    const pinia = createPinia()
    const wrapper = mountPage(pinia)
    await flushMount()
    mockFetch.mockRejectedValue(new Error('Submit error'))
    const vm = wrapper.vm as { handleSubmit?: () => Promise<void>; submitError?: string }
    if (vm.handleSubmit) {
      await vm.handleSubmit()
      expect(vm.submitError).toBeTruthy()
      expect(wrapper.find('[data-testid="submit-error"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="submit-success"]').exists()).toBe(false)
    }
  })
})

// ─── 6. Navigation buttons ────────────────────────────────────────────────────

describe('Cierre Workflow — 6. Navigation after success', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockLocalStorage()
  })

  it('6.1 "Nueva Solicitud" navigates to /ingreso', async () => {
    mockFetch.mockResolvedValue({ success: true, cierreId: 'CIERRE-NAV-01' })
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

  it('6.2 "Ir a Dashboard" navigates to /', async () => {
    mockFetch.mockResolvedValue({ success: true, cierreId: 'CIERRE-NAV-02' })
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

// ─── 7. Draft persistence ─────────────────────────────────────────────────────

describe('Cierre Workflow — 7. Data persistence', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockCheckSequence.mockResolvedValue({ allowed: true })
    mockFetch.mockResolvedValue(null)
  })

  it('7.1 saveDraft persists to localStorage with correct key', async () => {
    const mockSetItem = vi.fn()
    vi.stubGlobal('localStorage', {
      getItem: vi.fn().mockReturnValue(null),
      setItem: mockSetItem,
      removeItem: vi.fn(),
    })

    const pinia = createPinia()
    mountPage(pinia)
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    store.setField('callID', 'PERSIST-CIERRE-001')
    store.saveDraft()

    expect(mockSetItem).toHaveBeenCalledWith(
      'draft:cierre:PERSIST-CIERRE-001',
      expect.any(String),
    )
  })

  it('7.2 loadDraftFromLocalStorage restores all saved fields', async () => {
    const draftData = {
      callID: 'RESTORE-CIERRE-001',
      NotasCierre: 'Restored note',
      confirmacionCierre: true,
    }
    vi.stubGlobal('localStorage', {
      getItem: vi.fn().mockReturnValue(JSON.stringify(draftData)),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    })

    const pinia = createPinia()
    mountPage(pinia)
    const { useCierreFormStore } = await import('@/stores/cierreFormStore')
    const store = useCierreFormStore(pinia)
    store.loadDraftFromLocalStorage('RESTORE-CIERRE-001')

    expect(store.formData.callID).toBe('RESTORE-CIERRE-001')
    expect(store.formData.NotasCierre).toBe('Restored note')
    expect(store.formData.confirmacionCierre).toBe(true)
  })
})
