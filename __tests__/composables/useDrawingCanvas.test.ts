import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { ref } from 'vue'
import { useDrawingCanvas } from '../../composables/useDrawingCanvas'

// ─── Canvas Mock ──────────────────────────────────────────────────────────────

function createMockCanvas() {
  const ctx: Record<string, unknown> = {
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    strokeStyle: '',
    lineWidth: 0,
    lineCap: 'round',
    lineJoin: 'round',
  }
  const canvas = {
    getContext: vi.fn().mockReturnValue(ctx),
    toBlob: vi.fn((cb: (blob: Blob) => void) => cb(new Blob(['png'], { type: 'image/png' }))),
    width: 400,
    height: 300,
    getBoundingClientRect: vi.fn().mockReturnValue({ left: 0, top: 0, width: 400, height: 300 }),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as HTMLCanvasElement
  return { canvas, ctx }
}

// ─── ResizeObserver Mock ──────────────────────────────────────────────────────

const mockResizeObserverDisconnect = vi.fn()
const mockResizeObserverObserve = vi.fn()
class MockResizeObserver {
  observe = mockResizeObserverObserve
  disconnect = mockResizeObserverDisconnect
}
vi.stubGlobal('ResizeObserver', MockResizeObserver)

// ─── Image Mock ───────────────────────────────────────────────────────────────

class AutoImage {
  private _src = ''
  onload: (() => void) | null = null
  onerror: ((e: unknown) => void) | null = null
  get src() { return this._src }
  set src(value: string) {
    this._src = value
    if (this.onload) this.onload()
  }
}
vi.stubGlobal('Image', AutoImage)

// ─── Pointer Event factory ────────────────────────────────────────────────────

function makePointerEvent(type: string, x: number, y: number): PointerEvent {
  return new PointerEvent(type, { clientX: x, clientY: y, bubbles: true })
}

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('useDrawingCanvas', () => {
  let canvas: HTMLCanvasElement
  let ctx: Record<string, unknown>

  beforeEach(() => {
    vi.clearAllMocks()
    const mock = createMockCanvas()
    canvas = mock.canvas
    ctx = mock.ctx
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  // ─── Initialization ──────────────────────────────────────────────────────

  it('initializes with empty strokes and history', () => {
    const canvasRef = ref(canvas)
    const { strokes, history, isDrawing } = useDrawingCanvas(canvasRef)
    expect(strokes.value).toEqual([])
    expect(history.value).toEqual([])
    expect(isDrawing.value).toBe(false)
  })

  it('canUndo is false when no strokes', () => {
    const canvasRef = ref(canvas)
    const { canUndo } = useDrawingCanvas(canvasRef)
    expect(canUndo.value).toBe(false)
  })

  it('isEmpty is true when no strokes', () => {
    const canvasRef = ref(canvas)
    const { isEmpty } = useDrawingCanvas(canvasRef)
    expect(isEmpty.value).toBe(true)
  })

  // ─── Drawing ─────────────────────────────────────────────────────────────

  it('startDraw sets isDrawing=true and creates a new stroke', () => {
    const canvasRef = ref(canvas)
    const { isDrawing, strokes, startDraw } = useDrawingCanvas(canvasRef)
    startDraw(makePointerEvent('pointerdown', 10, 20))
    expect(isDrawing.value).toBe(true)
    expect(strokes.value).toHaveLength(1)
    expect(strokes.value[0].points).toHaveLength(1)
  })

  it('continueDraw adds points to current stroke', () => {
    const canvasRef = ref(canvas)
    const { strokes, startDraw, continueDraw } = useDrawingCanvas(canvasRef)
    startDraw(makePointerEvent('pointerdown', 10, 20))
    continueDraw(makePointerEvent('pointermove', 15, 25))
    continueDraw(makePointerEvent('pointermove', 20, 30))
    expect(strokes.value[0].points).toHaveLength(3)
  })

  it('continueDraw does nothing when not drawing', () => {
    const canvasRef = ref(canvas)
    const { strokes, continueDraw } = useDrawingCanvas(canvasRef)
    continueDraw(makePointerEvent('pointermove', 15, 25))
    expect(strokes.value).toHaveLength(0)
  })

  it('endDraw finalizes stroke and sets isDrawing=false', () => {
    const canvasRef = ref(canvas)
    const { isDrawing, history, startDraw, endDraw } = useDrawingCanvas(canvasRef)
    startDraw(makePointerEvent('pointerdown', 10, 20))
    endDraw()
    expect(isDrawing.value).toBe(false)
    expect(history.value).toHaveLength(1)
  })

  it('canUndo is true after completing a stroke', () => {
    const canvasRef = ref(canvas)
    const { canUndo, startDraw, endDraw } = useDrawingCanvas(canvasRef)
    startDraw(makePointerEvent('pointerdown', 10, 20))
    endDraw()
    expect(canUndo.value).toBe(true)
  })

  // ─── Undo ────────────────────────────────────────────────────────────────

  it('undo removes last stroke and pops history', () => {
    const canvasRef = ref(canvas)
    const { strokes, history, startDraw, endDraw, undo } = useDrawingCanvas(canvasRef)
    startDraw(makePointerEvent('pointerdown', 10, 20))
    endDraw()
    startDraw(makePointerEvent('pointerdown', 30, 40))
    endDraw()
    expect(history.value).toHaveLength(2)
    undo()
    expect(history.value).toHaveLength(1)
    expect(strokes.value).toHaveLength(1)
  })

  it('undo on empty history does nothing', () => {
    const canvasRef = ref(canvas)
    const { strokes, undo } = useDrawingCanvas(canvasRef)
    undo()
    expect(strokes.value).toHaveLength(0)
  })

  // ─── Clear ────────────────────────────────────────────────────────────────

  it('clear resets strokes and history', () => {
    const canvasRef = ref(canvas)
    const { strokes, history, startDraw, endDraw, clear } = useDrawingCanvas(canvasRef)
    startDraw(makePointerEvent('pointerdown', 10, 20))
    endDraw()
    clear()
    expect(strokes.value).toHaveLength(0)
    expect(history.value).toHaveLength(0)
  })

  it('clear calls clearRect on canvas context', () => {
    const canvasRef = ref(canvas)
    const { startDraw, endDraw, clear } = useDrawingCanvas(canvasRef)
    startDraw(makePointerEvent('pointerdown', 10, 20))
    endDraw()
    clear()
    expect(ctx.clearRect).toHaveBeenCalled()
  })

  // ─── Color and Thickness ────────────────────────────────────────────────

  it('setColor changes active stroke color', () => {
    const canvasRef = ref(canvas)
    const { strokes, startDraw, setColor } = useDrawingCanvas(canvasRef)
    setColor('#ff0000')
    startDraw(makePointerEvent('pointerdown', 10, 20))
    expect(strokes.value[0].color).toBe('#ff0000')
  })

  it('setThickness changes active stroke thickness', () => {
    const canvasRef = ref(canvas)
    const { strokes, startDraw, setThickness } = useDrawingCanvas(canvasRef)
    setThickness(5)
    startDraw(makePointerEvent('pointerdown', 10, 20))
    expect(strokes.value[0].thickness).toBe(5)
  })

  // ─── Export ──────────────────────────────────────────────────────────────

  it('exportBlob returns a PNG Blob', async () => {
    const canvasRef = ref(canvas)
    const { exportBlob } = useDrawingCanvas(canvasRef)
    const blob = await exportBlob()
    expect(blob).toBeInstanceOf(Blob)
    expect(blob?.type).toBe('image/png')
  })

  // ─── ResizeObserver ──────────────────────────────────────────────────────

  it('dispose disconnects ResizeObserver', () => {
    const canvasRef = ref(canvas)
    const { dispose } = useDrawingCanvas(canvasRef)
    dispose()
    expect(mockResizeObserverDisconnect).toHaveBeenCalled()
  })

  // ─── Background image ────────────────────────────────────────────────────

  it('loadImage resolves without error for valid URL', async () => {
    const canvasRef = ref(canvas)
    const { loadImage } = useDrawingCanvas(canvasRef)
    await expect(loadImage('https://example.com/bg.jpg')).resolves.toBeUndefined()
  })
})
