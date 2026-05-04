/**
 * TDD: entregaFieldDefinitions tests
 * Phase 1 — Phase 2C ENTREGA FORM
 */
import { describe, it, expect } from 'vitest'
import { allFields, entregaSchema } from '../../utils/entregaFieldDefinitions'

// ─── Valid payloads ───────────────────────────────────────────────────────────

const validPayload = {
  callID: 'CALL-001',
  custmrName: 'Juan Perez',
  Vehiculo: 'Toyota Corolla',
  U_PATENTE: 'ABC-123',
  U_NSINIESTRO: 'SIN-001',
  Aseguradora: 'Mapfre',
  NombreRecepcion: 'Maria Lopez',
  RutRecepcion: '12.345.678-9',
  EmailRecepcion: 'maria@example.com',
  inputVidrio01: 'co' as const,
  inputClienteNoDisponible01: false,
  canvasFirma: 'data:image/png;base64,abc123',
  FotoEntrega: null,
}

describe('entregaFieldDefinitions — allFields', () => {
  it('allFields exports exactly 13 field definitions', () => {
    expect(allFields).toHaveLength(13)
  })

  it('allFields contains all expected field names', () => {
    const names = allFields.map((f) => f.name)
    expect(names).toContain('callID')
    expect(names).toContain('custmrName')
    expect(names).toContain('Vehiculo')
    expect(names).toContain('U_PATENTE')
    expect(names).toContain('U_NSINIESTRO')
    expect(names).toContain('Aseguradora')
    expect(names).toContain('NombreRecepcion')
    expect(names).toContain('RutRecepcion')
    expect(names).toContain('EmailRecepcion')
    expect(names).toContain('inputVidrio01')
    expect(names).toContain('inputClienteNoDisponible01')
    expect(names).toContain('canvasFirma')
    expect(names).toContain('FotoEntrega')
  })

  it('Aseguradora is read-only', () => {
    const field = allFields.find((f) => f.name === 'Aseguradora')
    expect(field?.readonly).toBe(true)
  })

  it('NombreRecepcion is not read-only and required', () => {
    const field = allFields.find((f) => f.name === 'NombreRecepcion')
    expect(field?.readonly).toBe(false)
    expect(field?.required).toBe(true)
  })
})

describe('entregaSchema — valid payload', () => {
  it('schema accepts valid payload with signature', () => {
    const result = entregaSchema.safeParse(validPayload)
    expect(result.success).toBe(true)
  })

  it('schema accepts payload when clienteNoDisponible is true and no signature', () => {
    const payload = {
      ...validPayload,
      inputClienteNoDisponible01: true,
      canvasFirma: null,
    }
    const result = entregaSchema.safeParse(payload)
    expect(result.success).toBe(true)
  })
})

describe('entregaSchema — required fields', () => {
  it('schema rejects missing NombreRecepcion', () => {
    const { NombreRecepcion: _omit, ...rest } = validPayload
    const result = entregaSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('schema rejects empty NombreRecepcion', () => {
    const result = entregaSchema.safeParse({ ...validPayload, NombreRecepcion: '' })
    expect(result.success).toBe(false)
  })
})

describe('entregaSchema — RUT validation', () => {
  it('schema rejects invalid RUT format (plain number)', () => {
    const result = entregaSchema.safeParse({ ...validPayload, RutRecepcion: '12345678' })
    expect(result.success).toBe(false)
    if (!result.success) {
      const msg = result.error.issues[0].message
      expect(msg).toMatch(/rut/i)
    }
  })

  it('schema rejects RUT without dots', () => {
    const result = entregaSchema.safeParse({ ...validPayload, RutRecepcion: '12345678-9' })
    expect(result.success).toBe(false)
  })

  it('schema accepts valid RUT 12.345.678-9', () => {
    const result = entregaSchema.safeParse({ ...validPayload, RutRecepcion: '12.345.678-9' })
    expect(result.success).toBe(true)
  })

  it('schema accepts valid RUT with K check digit', () => {
    const result = entregaSchema.safeParse({ ...validPayload, RutRecepcion: '12.345.678-K' })
    expect(result.success).toBe(true)
  })
})

describe('entregaSchema — conditional signature validation', () => {
  it('signature required when clienteNoDisponible is false', () => {
    const payload = {
      ...validPayload,
      inputClienteNoDisponible01: false,
      canvasFirma: null,
    }
    const result = entregaSchema.safeParse(payload)
    expect(result.success).toBe(false)
  })

  it('signature NOT required when clienteNoDisponible is true', () => {
    const payload = {
      ...validPayload,
      inputClienteNoDisponible01: true,
      canvasFirma: null,
    }
    const result = entregaSchema.safeParse(payload)
    expect(result.success).toBe(true)
  })
})

describe('entregaSchema — inputVidrio01 enum', () => {
  it('schema accepts co, cc, re values', () => {
    for (const val of ['co', 'cc', 're'] as const) {
      const result = entregaSchema.safeParse({ ...validPayload, inputVidrio01: val })
      expect(result.success).toBe(true)
    }
  })

  it('schema rejects invalid inputVidrio01 value', () => {
    const result = entregaSchema.safeParse({ ...validPayload, inputVidrio01: 'XX' })
    expect(result.success).toBe(false)
  })
})
