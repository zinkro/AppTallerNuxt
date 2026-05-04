import { ref, computed, type Ref } from 'vue'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Stroke {
  points: { x: number; y: number }[]
  color: string
  thickness: number
}

export interface UseDrawingCanvasOptions {
  bgImage?: string
  color?: string
  thickness?: number
  autoResize?: boolean
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getRelativePoint(
  e: PointerEvent | MouseEvent,
  canvas: HTMLCanvasElement
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect()
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  }
}

function redraw(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  strokes: Stroke[],
  bgImg: HTMLImageElement | null
): void {
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height)
  }
  for (const stroke of strokes) {
    if (stroke.points.length < 1) continue
    ctx.beginPath()
    ctx.strokeStyle = stroke.color
    ctx.lineWidth = stroke.thickness
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y)
    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y)
    }
    ctx.stroke()
  }
}

// ─── Composable ───────────────────────────────────────────────────────────────

export function useDrawingCanvas(
  canvasRef: Ref<HTMLCanvasElement | null>,
  options: UseDrawingCanvasOptions = {}
) {
  const strokes = ref<Stroke[]>([])
  const history = ref<Stroke[][]>([])
  const isDrawing = ref(false)
  const bgImage = ref<HTMLImageElement | null>(null)

  let activeColor = options.color ?? '#000000'
  let activeThickness = options.thickness ?? 2

  const canUndo = computed(() => strokes.value.length > 0)
  const isEmpty = computed(() => strokes.value.length === 0)

  // ─── Context accessor ───────────────────────────────────────────────────

  function getCtx(): CanvasRenderingContext2D | null {
    return canvasRef.value?.getContext('2d') ?? null
  }

  // ─── ResizeObserver ─────────────────────────────────────────────────────

  let resizeObserver: ResizeObserver | null = null

  if (options.autoResize !== false && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      const ctx = getCtx()
      if (ctx && canvasRef.value) {
        redraw(ctx, canvasRef.value, strokes.value, bgImage.value)
      }
    })
    if (canvasRef.value) {
      resizeObserver.observe(canvasRef.value)
    }
  }

  // ─── Drawing events ──────────────────────────────────────────────────────

  function startDraw(e: PointerEvent | MouseEvent): void {
    const canvas = canvasRef.value
    if (!canvas) return
    isDrawing.value = true
    const pt = getRelativePoint(e, canvas)
    strokes.value.push({
      points: [pt],
      color: activeColor,
      thickness: activeThickness,
    })
  }

  function continueDraw(e: PointerEvent | MouseEvent): void {
    if (!isDrawing.value) return
    const canvas = canvasRef.value
    if (!canvas) return
    const current = strokes.value[strokes.value.length - 1]
    if (!current) return
    const pt = getRelativePoint(e, canvas)
    current.points.push(pt)
    const ctx = getCtx()
    if (ctx) {
      redraw(ctx, canvas, strokes.value, bgImage.value)
    }
  }

  function endDraw(): void {
    if (!isDrawing.value) return
    isDrawing.value = false
    // push snapshot of strokes for undo
    history.value.push([...strokes.value.map((s) => ({ ...s, points: [...s.points] }))])
  }

  // ─── Undo ────────────────────────────────────────────────────────────────

  function undo(): void {
    if (history.value.length === 0) return
    history.value.pop()
    if (history.value.length === 0) {
      strokes.value = []
    } else {
      const prev = history.value[history.value.length - 1]
      strokes.value = prev.map((s) => ({ ...s, points: [...s.points] }))
    }
    const ctx = getCtx()
    const canvas = canvasRef.value
    if (ctx && canvas) {
      redraw(ctx, canvas, strokes.value, bgImage.value)
    }
  }

  // ─── Clear ───────────────────────────────────────────────────────────────

  function clear(): void {
    strokes.value = []
    history.value = []
    const ctx = getCtx()
    const canvas = canvasRef.value
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (bgImage.value) {
        ctx.drawImage(bgImage.value, 0, 0, canvas.width, canvas.height)
      }
    }
  }

  // ─── Export ──────────────────────────────────────────────────────────────

  function exportBlob(): Promise<Blob | null> {
    return new Promise((resolve) => {
      const canvas = canvasRef.value
      if (!canvas) return resolve(null)
      canvas.toBlob((blob) => resolve(blob), 'image/png')
    })
  }

  // ─── Load background image ───────────────────────────────────────────────

  function loadImage(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        bgImage.value = img
        const ctx = getCtx()
        const canvas = canvasRef.value
        if (ctx && canvas) {
          redraw(ctx, canvas, strokes.value, bgImage.value)
        }
        resolve()
      }
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`))
      img.src = url
    })
  }

  // ─── Color / Thickness setters ───────────────────────────────────────────

  function setColor(color: string): void {
    activeColor = color
  }

  function setThickness(thickness: number): void {
    activeThickness = thickness
  }

  // ─── Dispose ─────────────────────────────────────────────────────────────

  function dispose(): void {
    resizeObserver?.disconnect()
    resizeObserver = null
  }

  return {
    strokes,
    history,
    isDrawing,
    bgImage,
    canUndo,
    isEmpty,
    startDraw,
    continueDraw,
    endDraw,
    undo,
    clear,
    exportBlob,
    loadImage,
    setColor,
    setThickness,
    dispose,
  }
}
