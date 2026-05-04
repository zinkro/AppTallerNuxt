import { describe, it, expect } from 'vitest'
import { allFields, fieldSchema, stepSchemas } from '../../utils/controlFieldDefinitions'

// ─── Valid payloads ───────────────────────────────────────────────────────────

const validStep1 = {
  callID: 'CALL-12345',
  custmrName: 'Cliente Test',
  Vehiculo: 'Toyota Corolla',
  U_PATENTE: 'ABC-123',
  TipoServicio: 'Reparacion',
  U_TIPOVIDRIO: 'Parabrisas',
  Aseguradora: 'Aseg SA',
}

const validStep2 = {
  inputControl01: 'check' as const,
  inputControl02: 'check' as const,
  inputControl03: 'ninguno' as const,
  inputControl04: 'check' as const,
  inputControl05: 'ninguno' as const,
  inputControl06: 'check' as const,
  inputControl07: 'ninguno' as const,
  inputControl08: 'check' as const,
  inputControl09: 'ninguno' as const,
  inputControl10: 'si' as const,
  FotoTablero: new File(['photo'], 'photo.jpg', { type: 'image/jpeg' }),
}

describe('controlFieldDefinitions', () => {
  // ─── allFields metadata ────────────────────────────────────────────────────

  it('allFields exports exactly 18 field definitions', () => {
    expect(allFields).toHaveLength(18)
  })

  it('allFields contains all expected field names', () => {
    const names = allFields.map((f) => f.name)
    expect(names).toContain('callID')
    expect(names).toContain('custmrName')
    expect(names).toContain('Vehiculo')
    expect(names).toContain('U_PATENTE')
    expect(names).toContain('TipoServicio')
    expect(names).toContain('U_TIPOVIDRIO')
    expect(names).toContain('Aseguradora')
    expect(names).toContain('inputControl01')
    expect(names).toContain('inputControl10')
    expect(names).toContain('FotoTablero')
  })

  // ─── stepSchemas ──────────────────────────────────────────────────────────

  it('stepSchemas[1] validates valid step 1 payload', () => {
    const result = stepSchemas[1].safeParse(validStep1)
    expect(result.success).toBe(true)
  })

  it('stepSchemas[1] rejects step 1 payload missing callID', () => {
    const { callID: _omit, ...rest } = validStep1
    const result = stepSchemas[1].safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('stepSchemas[2] validates valid step 2 payload', () => {
    const result = stepSchemas[2].safeParse(validStep2)
    expect(result.success).toBe(true)
  })

  it('stepSchemas[2] rejects step 2 payload missing an inputControl check', () => {
    const { inputControl05: _omit, ...rest } = validStep2
    const result = stepSchemas[2].safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('stepSchemas[2] rejects inputControl10 with wrong enum value', () => {
    const data = { ...validStep2, inputControl10: 'check' }
    const result = stepSchemas[2].safeParse(data)
    expect(result.success).toBe(false)
  })

  it('fieldSchema validates full form combining step 1 and step 2', () => {
    const fullData = { ...validStep1, ...validStep2 }
    const result = fieldSchema.safeParse(fullData)
    expect(result.success).toBe(true)
  })
})
