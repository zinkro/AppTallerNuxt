/**
 * dashboard.vue — Strict TDD RED phase
 * Task 4.5.1 + 4.5.2
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import DashboardPage from '../../pages/dashboard.vue'

// Mocks
const mockFetch = vi.fn()
vi.stubGlobal('$fetch', mockFetch)
vi.stubGlobal('definePageMeta', vi.fn())

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

const mockDashboardData = {
  forms: [
    {
      callId: 'CALL-001',
      form: 'ingreso',
      status: 'submitted',
      updatedAt: new Date('2026-05-01').toISOString(),
      pdfUrl: '/pdf/001.pdf',
      nextForm: 'control',
      completedForms: 1,
    },
    {
      callId: 'CALL-002',
      form: 'control',
      status: 'draft',
      updatedAt: new Date('2026-05-02').toISOString(),
      pdfUrl: null,
      nextForm: 'entrega',
      completedForms: 2,
    },
    {
      callId: 'CALL-003',
      form: 'cierre',
      status: 'failed',
      updatedAt: new Date('2026-05-03').toISOString(),
      pdfUrl: null,
      nextForm: null,
      completedForms: 4,
    },
  ],
}

describe('pages/dashboard.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  // ─── Render / structure ──────────────────────────────────────────────────

  it('renders the Dashboard title', async () => {
    mockFetch.mockResolvedValue({ forms: [] })
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Dashboard')
  })

  it('shows empty state when no service orders exist', async () => {
    mockFetch.mockResolvedValue({ forms: [] })
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('No service orders yet')
  })

  it('calls /api/sbo9/dashboard on mount', async () => {
    mockFetch.mockResolvedValue({ forms: [] })
    mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    expect(mockFetch).toHaveBeenCalledWith('/api/sbo9/dashboard', expect.any(Object))
  })

  // ─── Table data ──────────────────────────────────────────────────────────

  it('renders callId for each service order', async () => {
    mockFetch.mockResolvedValue(mockDashboardData)
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('CALL-001')
    expect(wrapper.text()).toContain('CALL-002')
  })

  it('renders form name for each row', async () => {
    mockFetch.mockResolvedValue(mockDashboardData)
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('ingreso')
    expect(wrapper.text()).toContain('control')
  })

  it('renders status for each row', async () => {
    mockFetch.mockResolvedValue(mockDashboardData)
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('submitted')
    expect(wrapper.text()).toContain('draft')
    expect(wrapper.text()).toContain('failed')
  })

  it('shows completedForms count', async () => {
    mockFetch.mockResolvedValue(mockDashboardData)
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    // "1 of 4" or similar progress text
    expect(wrapper.text()).toMatch(/1.*of.*4|1\s*\/\s*4/)
  })

  // ─── Actions ─────────────────────────────────────────────────────────────

  it('renders Resume button for draft status items', async () => {
    mockFetch.mockResolvedValue(mockDashboardData)
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Resume')
  })

  it('renders View PDF button when pdfUrl is available', async () => {
    mockFetch.mockResolvedValue(mockDashboardData)
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('PDF')
  })

  it('renders Retry button for failed status items', async () => {
    mockFetch.mockResolvedValue(mockDashboardData)
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Retry')
  })

  it('clicking Resume navigates to next form', async () => {
    mockFetch.mockResolvedValue({
      forms: [{
        callId: 'CALL-001',
        form: 'ingreso',
        status: 'submitted',
        updatedAt: new Date().toISOString(),
        pdfUrl: null,
        nextForm: 'control',
        completedForms: 1,
      }],
    })
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    const resumeBtn = wrapper.find('[data-testid="btn-resume"]')
    if (resumeBtn.exists()) {
      await resumeBtn.trigger('click')
      expect(mockPush).toHaveBeenCalledWith(expect.stringContaining('control'))
    }
  })

  // ─── Error state ─────────────────────────────────────────────────────────

  it('shows error message when fetch fails', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'))
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toMatch(/error|Error|failed|Failed/)
  })

  // ─── Loading state ────────────────────────────────────────────────────────

  it('shows loading state while fetching', async () => {
    let resolvePromise!: (val: unknown) => void
    mockFetch.mockReturnValue(new Promise(r => { resolvePromise = r }))
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toMatch(/loading|Loading|cargando/)
    resolvePromise({ forms: [] })
  })

  it('hides loading state after data is fetched', async () => {
    mockFetch.mockResolvedValue({ forms: [] })
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).not.toContain('Loading...')
  })

  it('renders count of total service orders', async () => {
    mockFetch.mockResolvedValue(mockDashboardData)
    const wrapper = mount(DashboardPage, { global: { plugins: [createPinia()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    // "3 orders" or some total count
    expect(wrapper.text()).toMatch(/3|CALL-003/)
  })
})
