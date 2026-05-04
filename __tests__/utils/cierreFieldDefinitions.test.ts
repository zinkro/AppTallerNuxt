/**
 * TDD: cierreFieldDefinitions tests
 * Phase 1 — Phase 2D CIERRE FORM
 */
import { describe, it, expect } from 'vitest'
import { allFields, cierreSchema } from '../../utils/cierreFieldDefinitions'

// ─── Valid payload ────────────────────────────────────────────────────────────

const validPayload = {
  callID: 'CALL-001',
  custmrName: 'Juan Perez',
  Vehiculo: 'Toyota Corolla',
  U_PATENTE: 'ABC-123',
  FechaHoraCierre: '2026-05-04T10:00:00.000Z',
  EstadoVidrio: 'Colocado',
  Tecnico: 'Pedro García',
  NotasCierre: 'Instalación sin problemas',
  confirmacionCierre: true,
}

describe('cierreFieldDefinitions — allFields', () => {
  it('allFields exports exactly 9 field definitions', () => {
    expect(allFields).toHaveLength(9)
  })

  it('allFields contains all expected field names', () => {
    const names = allFields.map((f) => f.name)
    expect(names).toContain('callID')
    expect(names).toContain('custmrName')
    expect(names).toContain('Vehiculo')
    expect(names).toContain('U_PATENTE')
    expect(names).toContain('FechaHoraCierre')
    expect(names).toContain('EstadoVidrio')
    expect(names).toContain('Tecnico')
    expect(names).toContain('NotasCierre')
    expect(names).toContain('confirmacionCierre')
  })

  it('read-only fields: callID, custmrName, Vehiculo, U_PATENTE, FechaHoraCierre, EstadoVidrio, Tecnico', () => {
    const readonlyNames = allFields.filter((f) => f.readonly).map((f) => f.name)
    expect(readonlyNames).toContain('callID')
    expect(readonlyNames).toContain('custmrName')
    expect(readonlyNames).toContain('Vehiculo')
    expect(readonlyNames).toContain('U_PATENTE')
    expect(readonlyNames).toContain('FechaHoraCierre')
    expect(readonlyNames).toContain('EstadoVidrio')
    expect(readonlyNames).toContain('Tecnico')
  })

  it('editable fields: NotasCierre and confirmacionCierre', () => {
    const editableNames = allFields.filter((f) => !f.readonly).map((f) => f.name)
    expect(editableNames).toContain('NotasCierre')
    expect(editableNames).toContain('confirmacionCierre')
  })
})

describe('cierreSchema — valid payload', () => {
  it('schema accepts valid payload with confirmacionCierre = true', () => {
    const result = cierreSchema.safeParse(validPayload)
    expect(result.success).toBe(true)
  })

  it('schema accepts NotasCierre as optional (empty string)', () => {
    const result = cierreSchema.safeParse({ ...validPayload, NotasCierre: '' })
    expect(result.success).toBe(true)
  })

  it('schema accepts NotasCierre as optional (null)', () => {
    const result = cierreSchema.safeParse({ ...validPayload, NotasCierre: null })
    expect(result.success).toBe(true)
  })
})

describe('cierreSchema — confirmacionCierre validation', () => {
  it('schema rejects if confirmacionCierre is false', () => {
    const result = cierreSchema.safeParse({ ...validPayload, confirmacionCierre: false })
    expect(result.success).toBe(false)
    if (!result.success) {
      const fields = result.error.issues.map((i) => i.path[0])
      expect(fields).toContain('confirmacionCierre')
    }
  })

  it('schema rejects if confirmacionCierre is missing', () => {
    const { confirmacionCierre: _omit, ...rest } = validPayload
    const result = cierreSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })
})

describe('cierreSchema — NotasCierre max length', () => {
  it('schema rejects NotasCierre longer than 500 chars', () => {
    const longNote = 'a'.repeat(501)
    const result = cierreSchema.safeParse({ ...validPayload, NotasCierre: longNote })
    expect(result.success).toBe(false)
  })

  it('schema accepts NotasCierre exactly 500 chars', () => {
    const maxNote = 'a'.repeat(500)
    const result = cierreSchema.safeParse({ ...validPayload, NotasCierre: maxNote })
    expect(result.success).toBe(true)
  })
})
