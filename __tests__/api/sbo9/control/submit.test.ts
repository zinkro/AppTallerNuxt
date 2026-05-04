import { describe, it, expect } from 'vitest'
import { buildSubmitResponse, validateSubmitBody } from '../../../../server/api/sbo9/control/submit.post'

const validPayload = {
  callID: 'CALL-001',
  custmrName: 'Test',
  Vehiculo: 'Toyota',
  U_PATENTE: 'ABC-123',
  TipoServicio: 'Rep',
  U_TIPOVIDRIO: 'Parabrisas',
  Aseguradora: 'SA',
  inputControl01: 'check',
  inputControl02: 'check',
  inputControl03: 'ninguno',
  inputControl04: 'check',
  inputControl05: 'ninguno',
  inputControl06: 'check',
  inputControl07: 'ninguno',
  inputControl08: 'check',
  inputControl09: 'ninguno',
  inputControl10: 'si',
  FotoTablero: new File(['photo'], 'photo.jpg', { type: 'image/jpeg' }),
}

describe('control submit.post', () => {
  it('buildSubmitResponse returns success with controlId starting with "control-"', () => {
    const response = buildSubmitResponse()
    expect(response.success).toBe(true)
    expect(response.controlId).toMatch(/^control-/)
  })

  it('validateSubmitBody returns true for valid payload with all required fields', () => {
    expect(validateSubmitBody(validPayload)).toBe(true)
  })

  it('validateSubmitBody returns false when an inputControl check is missing', () => {
    const { inputControl05: _omit, ...partial } = validPayload
    expect(validateSubmitBody(partial)).toBe(false)
  })
})
