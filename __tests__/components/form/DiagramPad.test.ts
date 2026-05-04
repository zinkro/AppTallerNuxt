import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import DiagramPad from '../../../components/form/DiagramPad.vue'

// ─── Mocks — vi.mock() is hoisted by Vitest so it runs before imports ─────────

const mockUndo = vi.fn()
const mockClear = vi.fn()
const mockExportBlob = vi.fn().mockResolvedValue(new Blob(['img'], { type: 'image/png' }))
const mockLoadImage = vi.fn().mockResolvedValue(undefined)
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
    loadImage: mockLoadImage,
    dispose: mockDispose,
    strokes: ref([]),
  }),
}))

class MockResizeObserver {
  observe = vi.fn()
  disconnect = vi.fn()
}
vi.stubGlobal('ResizeObserver', MockResizeObserver)

describe('DiagramPad', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    canUndo.value = false
    isEmpty.value = true
  })

  it('renders canvas element', () => {
    const wrapper = mount(DiagramPad, {
      props: { modelValue: null, label: 'Body diagram' },
    })
    expect(wrapper.find('canvas').exists()).toBe(true)
  })

  it('renders label when provided', () => {
    const wrapper = mount(DiagramPad, {
      props: { modelValue: null, label: 'Injury diagram' },
    })
    expect(wrapper.find('label').text()).toBe('Injury diagram')
  })

  it('calls loadImage when bgImage prop is provided', async () => {
    mount(DiagramPad, {
      props: { modelValue: null, bgImage: 'https://example.com/bg.png' },
    })
    await new Promise(r => setTimeout(r, 0))
    expect(mockLoadImage).toHaveBeenCalledWith('https://example.com/bg.png')
  })

  it('undo button is disabled when canUndo is false', () => {
    canUndo.value = false
    const wrapper = mount(DiagramPad, {
      props: { modelValue: null },
    })
    const undoBtn = wrapper.findAll('button').find(b => b.text() === 'Undo')
    expect(undoBtn?.attributes('disabled')).toBeDefined()
  })

  it('undo button is enabled when canUndo is true', () => {
    canUndo.value = true
    const wrapper = mount(DiagramPad, {
      props: { modelValue: null },
    })
    const undoBtn = wrapper.findAll('button').find(b => b.text() === 'Undo')
    expect(undoBtn?.attributes('disabled')).toBeUndefined()
  })

  it('clicking Undo calls canvas.undo()', async () => {
    canUndo.value = true
    const wrapper = mount(DiagramPad, {
      props: { modelValue: null },
    })
    const undoBtn = wrapper.findAll('button').find(b => b.text() === 'Undo')
    await undoBtn?.trigger('click')
    expect(mockUndo).toHaveBeenCalled()
  })

  it('clicking Clear calls canvas.clear()', async () => {
    const wrapper = mount(DiagramPad, {
      props: { modelValue: null },
    })
    const clearBtn = wrapper.findAll('button').find(b => b.text() === 'Clear')
    await clearBtn?.trigger('click')
    expect(mockClear).toHaveBeenCalled()
  })

  it('clicking Save calls exportBlob and emits update:modelValue', async () => {
    const wrapper = mount(DiagramPad, {
      props: { modelValue: null },
    })
    const saveBtn = wrapper.findAll('button').find(b => b.text() === 'Save')
    await saveBtn?.trigger('click')
    await new Promise(r => setTimeout(r, 0))
    expect(mockExportBlob).toHaveBeenCalled()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const blob = wrapper.emitted('update:modelValue')?.[0]?.[0]
    expect(blob).toBeInstanceOf(Blob)
  })

  it('mousedown on canvas calls startDraw', async () => {
    const wrapper = mount(DiagramPad, {
      props: { modelValue: null },
    })
    await wrapper.find('canvas').trigger('mousedown', { clientX: 10, clientY: 20 })
    expect(mockStartDraw).toHaveBeenCalled()
  })

  it('mousemove on canvas calls continueDraw', async () => {
    const wrapper = mount(DiagramPad, {
      props: { modelValue: null },
    })
    await wrapper.find('canvas').trigger('mousemove', { clientX: 15, clientY: 25 })
    expect(mockContinueDraw).toHaveBeenCalled()
  })
})
