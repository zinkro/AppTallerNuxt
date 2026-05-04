import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import FirmaPad from '../../../components/form/FirmaPad.vue'

// ─── Mocks ───────────────────────────────────────────────────────────────────

const mockUndo = vi.fn()
const mockClear = vi.fn()
const mockExportBlob = vi.fn().mockResolvedValue(new Blob(['sig'], { type: 'image/png' }))
const mockStartDraw = vi.fn()
const mockContinueDraw = vi.fn()
const mockEndDraw = vi.fn()
const mockDispose = vi.fn()
const canUndo = ref(false)
const isEmpty = ref(true)

vi.mock('@/composables/useDrawingCanvas', () => ({
  useDrawingCanvas: () => ({
    canUndo,
    isEmpty,
    startDraw: mockStartDraw,
    continueDraw: mockContinueDraw,
    endDraw: mockEndDraw,
    undo: mockUndo,
    clear: mockClear,
    exportBlob: mockExportBlob,
    loadImage: vi.fn(),
    dispose: mockDispose,
    strokes: ref([]),
  }),
}))

class MockResizeObserver {
  observe = vi.fn()
  disconnect = vi.fn()
}
vi.stubGlobal('ResizeObserver', MockResizeObserver)

describe('FirmaPad', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    canUndo.value = false
    isEmpty.value = true
  })

  it('renders canvas element', () => {
    const wrapper = mount(FirmaPad, {
      props: { modelValue: null },
    })
    expect(wrapper.find('canvas').exists()).toBe(true)
  })

  it('renders label when provided', () => {
    const wrapper = mount(FirmaPad, {
      props: { modelValue: null, label: 'Firma del cliente' },
    })
    expect(wrapper.find('label').text()).toBe('Firma del cliente')
  })

  it('shows required error when isEmpty is true and error prop set', () => {
    isEmpty.value = true
    const wrapper = mount(FirmaPad, {
      props: { modelValue: null, error: 'Firma requerida' },
    })
    expect(wrapper.find('.text-error').text()).toBe('Firma requerida')
  })

  it('undo button is disabled when canUndo is false', () => {
    canUndo.value = false
    const wrapper = mount(FirmaPad, { props: { modelValue: null } })
    const undoBtn = wrapper.findAll('button').find(b => b.text() === 'Undo')
    expect(undoBtn?.attributes('disabled')).toBeDefined()
  })

  it('clicking Undo calls canvas.undo()', async () => {
    canUndo.value = true
    const wrapper = mount(FirmaPad, { props: { modelValue: null } })
    const undoBtn = wrapper.findAll('button').find(b => b.text() === 'Undo')
    await undoBtn?.trigger('click')
    expect(mockUndo).toHaveBeenCalled()
  })

  it('clicking Clear calls canvas.clear()', async () => {
    const wrapper = mount(FirmaPad, { props: { modelValue: null } })
    const clearBtn = wrapper.findAll('button').find(b => b.text() === 'Clear')
    await clearBtn?.trigger('click')
    expect(mockClear).toHaveBeenCalled()
  })

  it('clicking Save exports blob and emits update:modelValue', async () => {
    const wrapper = mount(FirmaPad, { props: { modelValue: null } })
    const saveBtn = wrapper.findAll('button').find(b => b.text() === 'Save')
    await saveBtn?.trigger('click')
    await new Promise(r => setTimeout(r, 0))
    expect(mockExportBlob).toHaveBeenCalled()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted?.[0]?.[0]).toBeInstanceOf(Blob)
  })
})
