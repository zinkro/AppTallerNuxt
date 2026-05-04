/**
 * Phase 3.0 — pdfGenerator: PDF generation for 4 form types
 *
 * Exports:
 *   - generateIngresoReceipt(data)  → Buffer
 *   - generateControlReport(data)   → Buffer
 *   - generateEntregaReceipt(data)  → Buffer
 *   - generateCierreReport(data)    → Buffer
 *
 * All use @pdf-lib/pdf-lib with StandardFonts.Helvetica (no external resources).
 */

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

// ─── Internal PDF builder ─────────────────────────────────────────────────────

const COMPANY_NAME = 'AutoVidrios'
const PAGE_WIDTH = 595.28  // A4
const PAGE_HEIGHT = 841.89 // A4
const MARGIN = 50
const LINE_HEIGHT = 18

interface PdfBuilderResult {
  doc: PDFDocument
  drawLine: (text: string) => void
  finalize: () => Promise<Buffer>
}

async function createPdfBuilder(formType: string): Promise<PdfBuilderResult> {
  const doc = await PDFDocument.create()
  const page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold)

  let yPos = PAGE_HEIGHT - MARGIN

  // ── Header ──────────────────────────────────────────────────────────────────
  page.drawText(COMPANY_NAME, {
    x: MARGIN,
    y: yPos,
    size: 18,
    font: boldFont,
    color: rgb(0.1, 0.1, 0.1),
  })
  yPos -= LINE_HEIGHT * 1.5

  const dateStr = new Date().toLocaleDateString('es-CL')
  page.drawText(`Formulario: ${formType}    Fecha: ${dateStr}`, {
    x: MARGIN,
    y: yPos,
    size: 11,
    font,
    color: rgb(0.3, 0.3, 0.3),
  })
  yPos -= LINE_HEIGHT

  // Separator line
  page.drawLine({
    start: { x: MARGIN, y: yPos },
    end: { x: PAGE_WIDTH - MARGIN, y: yPos },
    thickness: 1,
    color: rgb(0.5, 0.5, 0.5),
  })
  yPos -= LINE_HEIGHT * 1.5

  // ── Body draw helper ────────────────────────────────────────────────────────
  function drawLine(text: string): void {
    if (yPos < MARGIN + LINE_HEIGHT) return // overflow guard
    page.drawText(text, {
      x: MARGIN,
      y: yPos,
      size: 10,
      font,
      color: rgb(0, 0, 0),
    })
    yPos -= LINE_HEIGHT
  }

  // ── Footer ──────────────────────────────────────────────────────────────────
  async function finalize(): Promise<Buffer> {
    // Draw footer signature area
    const footerY = MARGIN + LINE_HEIGHT * 3
    page.drawLine({
      start: { x: MARGIN, y: footerY + LINE_HEIGHT },
      end: { x: PAGE_WIDTH - MARGIN, y: footerY + LINE_HEIGHT },
      thickness: 0.5,
      color: rgb(0.7, 0.7, 0.7),
    })
    page.drawText('Firma: _________________________', {
      x: MARGIN,
      y: footerY,
      size: 9,
      font,
      color: rgb(0.4, 0.4, 0.4),
    })
    page.drawText(`[Área de firma digital — ${formType}]`, {
      x: MARGIN,
      y: footerY - LINE_HEIGHT,
      size: 8,
      font,
      color: rgb(0.6, 0.6, 0.6),
    })

    const pdfBytes = await doc.save()
    return Buffer.from(pdfBytes)
  }

  return { doc, drawLine, finalize }
}

function renderFields(
  data: Record<string, unknown>,
  drawLine: (text: string) => void,
): void {
  for (const [key, value] of Object.entries(data)) {
    const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())
    const displayValue = value !== undefined && value !== null ? String(value) : '—'
    // Truncate long values to avoid PDF overflow
    const truncated = displayValue.length > 80 ? displayValue.slice(0, 77) + '...' : displayValue
    drawLine(`${label}: ${truncated}`)
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Generate INGRESO (intake) receipt PDF.
 */
export async function generateIngresoReceipt(data: Record<string, unknown>): Promise<Buffer> {
  const { drawLine, finalize } = await createPdfBuilder('INGRESO — Recepción de Vehículo')
  renderFields(data, drawLine)
  return finalize()
}

/**
 * Generate CONTROL (inspection) report PDF.
 */
export async function generateControlReport(data: Record<string, unknown>): Promise<Buffer> {
  const { drawLine, finalize } = await createPdfBuilder('CONTROL — Informe de Inspección')
  renderFields(data, drawLine)
  return finalize()
}

/**
 * Generate ENTREGA (delivery) receipt PDF.
 */
export async function generateEntregaReceipt(data: Record<string, unknown>): Promise<Buffer> {
  const { drawLine, finalize } = await createPdfBuilder('ENTREGA — Recibo de Entrega')
  renderFields(data, drawLine)
  return finalize()
}

/**
 * Generate CIERRE (closure) report PDF.
 */
export async function generateCierreReport(data: Record<string, unknown>): Promise<Buffer> {
  const { drawLine, finalize } = await createPdfBuilder('CIERRE — Informe de Cierre')
  renderFields(data, drawLine)
  return finalize()
}
