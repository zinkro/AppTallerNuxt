/**
 * Phase 4 PR1 — Zod Schema tests
 * TDD: RED first — references schemas that do NOT exist yet
 */
import { describe, it, expect } from 'vitest'
import { ingresoSchema, ingresoStepSchemas } from '../../composables/schemas/ingresoSchema'
import { controlSchema, controlStepSchemas } from '../../composables/schemas/controlSchema'
import { entregaSchema, entregaStepSchemas } from '../../composables/schemas/entregaSchema'
import { cierreSchema, cierreStepSchemas } from '../../composables/schemas/cierreSchema'

// ─── Minimal valid data helpers ───────────────────────────────────────────────

const validIngresoStep0 = {
  callId: 'SC-001',
  clientName: 'Juan Pérez',
  clientRut: '12345678-9',
  vehiclePlate: 'ABCD12',
  vehicleModel: 'Toyota Corolla',
  mileage: 50000,
}

const validIngresoFull = {
  ...validIngresoStep0,
  aceptacionEmail: 'juan@example.com',
  aceptacionFirma: 'data:image/png;base64,abc',
}

// =============================================================================
// ingresoSchema
// =============================================================================

describe('ingresoSchema', () => {
  it('rejects empty object', () => {
    const r = ingresoSchema.safeParse({})
    expect(r.success).toBe(false)
  })

  it('accepts minimal valid ingreso data', () => {
    const r = ingresoSchema.safeParse(validIngresoFull)
    expect(r.success).toBe(true)
  })

  it('rejects empty callId', () => {
    const r = ingresoSchema.safeParse({ ...validIngresoFull, callId: '' })
    expect(r.success).toBe(false)
    if (!r.success) {
      expect(r.error.issues.some(i => i.path.includes('callId'))).toBe(true)
    }
  })

  it('rejects invalid email', () => {
    const r = ingresoSchema.safeParse({ ...validIngresoFull, aceptacionEmail: 'not-an-email' })
    expect(r.success).toBe(false)
  })

  it('rejects negative mileage', () => {
    const r = ingresoSchema.safeParse({ ...validIngresoFull, mileage: -1 })
    expect(r.success).toBe(false)
  })
})

describe('ingresoStepSchemas', () => {
  it('has 5 step schemas (0-4)', () => {
    expect(Object.keys(ingresoStepSchemas)).toHaveLength(5)
  })

  it('step 0 validates basic vehicle info', () => {
    const r = ingresoStepSchemas[0].safeParse(validIngresoStep0)
    expect(r.success).toBe(true)
  })

  it('step 0 fails with missing clientName', () => {
    const r = ingresoStepSchemas[0].safeParse({ ...validIngresoStep0, clientName: '' })
    expect(r.success).toBe(false)
  })

  it('step 4 validates signature/email', () => {
    const r = ingresoStepSchemas[4].safeParse({
      aceptacionEmail: 'test@test.com',
      aceptacionFirma: 'data:image/png;base64,abc',
    })
    expect(r.success).toBe(true)
  })

  it('step 4 fails with invalid email', () => {
    const r = ingresoStepSchemas[4].safeParse({
      aceptacionEmail: 'bad',
      aceptacionFirma: 'data:image/png;base64,abc',
    })
    expect(r.success).toBe(false)
  })
})

// =============================================================================
// controlSchema
// =============================================================================

const validControlStep0 = {
  callId: 'SC-001',
  technicianId: 'T-001',
}

const validControlFull = {
  ...validControlStep0,
  controlNotes: 'Todo ok',
}

describe('controlSchema', () => {
  it('rejects empty object', () => {
    const r = controlSchema.safeParse({})
    expect(r.success).toBe(false)
  })

  it('accepts minimal valid control data', () => {
    const r = controlSchema.safeParse(validControlFull)
    expect(r.success).toBe(true)
  })

  it('rejects missing callId', () => {
    const r = controlSchema.safeParse({ ...validControlFull, callId: '' })
    expect(r.success).toBe(false)
  })
})

describe('controlStepSchemas', () => {
  it('has 2 step schemas (0-1)', () => {
    expect(Object.keys(controlStepSchemas)).toHaveLength(2)
  })

  it('step 0 validates callId and technicianId', () => {
    const r = controlStepSchemas[0].safeParse(validControlStep0)
    expect(r.success).toBe(true)
  })

  it('step 0 fails without callId', () => {
    const r = controlStepSchemas[0].safeParse({ technicianId: 'T-001' })
    expect(r.success).toBe(false)
  })
})

// =============================================================================
// entregaSchema
// =============================================================================

const validEntregaStep0 = {
  callId: 'SC-001',
  technicianId: 'T-001',
}

const validEntregaFull = {
  ...validEntregaStep0,
  entregaFirma: 'data:image/png;base64,abc',
  entregaEmail: 'client@example.com',
}

describe('entregaSchema', () => {
  it('rejects empty object', () => {
    const r = entregaSchema.safeParse({})
    expect(r.success).toBe(false)
  })

  it('accepts minimal valid entrega data', () => {
    const r = entregaSchema.safeParse(validEntregaFull)
    expect(r.success).toBe(true)
  })

  it('rejects invalid entregaEmail', () => {
    const r = entregaSchema.safeParse({ ...validEntregaFull, entregaEmail: 'bad' })
    expect(r.success).toBe(false)
  })
})

describe('entregaStepSchemas', () => {
  it('has 2 step schemas (0-1)', () => {
    expect(Object.keys(entregaStepSchemas)).toHaveLength(2)
  })

  it('step 0 validates required ids', () => {
    const r = entregaStepSchemas[0].safeParse(validEntregaStep0)
    expect(r.success).toBe(true)
  })

  it('step 1 validates signature and email', () => {
    const r = entregaStepSchemas[1].safeParse({
      entregaFirma: 'data:image/png;base64,abc',
      entregaEmail: 'client@example.com',
    })
    expect(r.success).toBe(true)
  })

  it('step 1 rejects bad email', () => {
    const r = entregaStepSchemas[1].safeParse({
      entregaFirma: 'data:image/png;base64,abc',
      entregaEmail: 'not-valid',
    })
    expect(r.success).toBe(false)
  })
})

// =============================================================================
// cierreSchema
// =============================================================================

const validCierreFull = {
  callId: 'SC-001',
  technicianId: 'T-001',
  cierreNotes: 'Finalizado',
}

describe('cierreSchema', () => {
  it('rejects empty object', () => {
    const r = cierreSchema.safeParse({})
    expect(r.success).toBe(false)
  })

  it('accepts minimal valid cierre data', () => {
    const r = cierreSchema.safeParse(validCierreFull)
    expect(r.success).toBe(true)
  })

  it('rejects missing callId', () => {
    const r = cierreSchema.safeParse({ ...validCierreFull, callId: '' })
    expect(r.success).toBe(false)
  })
})

describe('cierreStepSchemas', () => {
  it('has 1 step schema (0)', () => {
    expect(Object.keys(cierreStepSchemas)).toHaveLength(1)
  })

  it('step 0 validates callId and technicianId', () => {
    const r = cierreStepSchemas[0].safeParse({ callId: 'SC-001', technicianId: 'T-001', cierreNotes: 'ok' })
    expect(r.success).toBe(true)
  })

  it('step 0 fails without technicianId', () => {
    const r = controlStepSchemas[0].safeParse({ technicianId: 'T-001' })
    expect(r.success).toBe(false)
  })
})

// ─── Edge cases ───────────────────────────────────────────────────────────────

describe('Schema edge cases', () => {
  it('ingresoSchema rejects missing aceptacionFirma', () => {
    const r = ingresoSchema.safeParse({
      callId: 'SC-001', clientName: 'Juan', clientRut: '123', vehiclePlate: 'AB12',
      vehicleModel: 'Toyota', mileage: 100, aceptacionEmail: 'a@b.com',
    })
    expect(r.success).toBe(false)
  })

  it('entregaSchema rejects missing entregaFirma', () => {
    const r = entregaSchema.safeParse({
      callId: 'SC-001', technicianId: 'T-001', entregaEmail: 'a@b.com',
    })
    expect(r.success).toBe(false)
  })

  it('cierreSchema allows empty cierreNotes (optional)', () => {
    const r = cierreSchema.safeParse({ callId: 'SC-001', technicianId: 'T-001' })
    expect(r.success).toBe(true)
  })
})
