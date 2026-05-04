/**
 * TDD: Phase 3.0 — pdfGenerator unit tests (Tasks 2c.1 through 2c.5)
 *
 * Mock strategy: no mocks needed — pdfGenerator is pure Node, no side effects.
 * We test: output is Buffer, length > 0, no external HTTP calls.
 */
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'

// ─── TASK 2c.1 + 2c.3 — all 4 methods return valid non-empty Buffers ──────────

describe('pdfGenerator — output shape', () => {
  it('generateIngresoReceipt returns a non-empty Buffer', async () => {
    const { generateIngresoReceipt } = await import('../../utils/pdfGenerator')
    const data = {
      callId: 'SC-001',
      clientName: 'Juan Pérez',
      clientRut: '12.345.678-9',
      vehiclePlate: 'AB1234',
      vehicleModel: 'Chevrolet Spark',
      mileage: 45000,
      technicianName: 'Carlos López',
    }
    const result = await generateIngresoReceipt(data)

    expect(result).toBeInstanceOf(Buffer)
    expect(result.length).toBeGreaterThan(0)
  })

  it('generateControlReport returns a non-empty Buffer', async () => {
    const { generateControlReport } = await import('../../utils/pdfGenerator')
    const data = {
      callId: 'SC-001',
      controlDate: '2026-05-04',
      findings: 'Normal',
      technicianName: 'Ana Torres',
    }
    const result = await generateControlReport(data)

    expect(result).toBeInstanceOf(Buffer)
    expect(result.length).toBeGreaterThan(0)
  })

  it('generateEntregaReceipt returns a non-empty Buffer', async () => {
    const { generateEntregaReceipt } = await import('../../utils/pdfGenerator')
    const data = {
      callId: 'SC-001',
      deliveryDate: '2026-05-04',
      clientName: 'Juan Pérez',
      vehiclePlate: 'AB1234',
      totalAmount: 150000,
    }
    const result = await generateEntregaReceipt(data)

    expect(result).toBeInstanceOf(Buffer)
    expect(result.length).toBeGreaterThan(0)
  })

  it('generateCierreReport returns a non-empty Buffer', async () => {
    const { generateCierreReport } = await import('../../utils/pdfGenerator')
    const data = {
      callId: 'SC-001',
      closureDate: '2026-05-04',
      finalStatus: 'Completed',
      technicianName: 'Pedro Soto',
    }
    const result = await generateCierreReport(data)

    expect(result).toBeInstanceOf(Buffer)
    expect(result.length).toBeGreaterThan(0)
  })
})

// ─── TASK 2c.4 — no external HTTP calls ──────────────────────────────────────

describe('pdfGenerator — no external HTTP calls', () => {
  const fetchSpy = vi.fn()

  beforeAll(() => {
    vi.stubGlobal('$fetch', fetchSpy)
    vi.stubGlobal('fetch', fetchSpy)
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  it('generateIngresoReceipt does not call $fetch or fetch', async () => {
    const { generateIngresoReceipt } = await import('../../utils/pdfGenerator')
    await generateIngresoReceipt({ callId: 'SC-001' })

    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

// ─── TASK 2c.5 — edge cases ───────────────────────────────────────────────────

describe('pdfGenerator — edge cases', () => {
  it('handles undefined/empty data without throwing', async () => {
    const { generateIngresoReceipt } = await import('../../utils/pdfGenerator')
    const result = await generateIngresoReceipt({})

    expect(result).toBeInstanceOf(Buffer)
    expect(result.length).toBeGreaterThan(0)
  })

  it('handles large data object without crashing', async () => {
    const { generateControlReport } = await import('../../utils/pdfGenerator')
    const data: Record<string, string> = {}
    for (let i = 0; i < 100; i++) {
      data[`field_${i}`] = `value_${i}_${'x'.repeat(50)}`
    }
    const result = await generateControlReport(data)

    expect(result).toBeInstanceOf(Buffer)
    expect(result.length).toBeGreaterThan(0)
  })

  it('each method produces a different PDF (different content)', async () => {
    const { generateIngresoReceipt, generateControlReport } = await import(
      '../../utils/pdfGenerator'
    )
    const ingreso = await generateIngresoReceipt({ callId: 'SC-001' })
    const control = await generateControlReport({ callId: 'SC-001' })

    // PDFs are different (different form type label embedded)
    expect(ingreso.equals(control)).toBe(false)
  })
})
