/**
 * TDD Phase 3.B — Task 1.1: ServiceCall type extension + ControlSubmitResponse
 * RED → GREEN → REFACTOR
 */
import { describe, it, expect } from 'vitest'
import type { ServiceCall, ControlSubmitResponse } from '../../../../../server/utils/types/sbo9'

describe('ServiceCall type — Phase 3.B extensions', () => {
  it('accepts insurer as optional string field', () => {
    const sc: ServiceCall = {
      callId: 'CALL-001',
      clientName: 'Juan',
      clientRut: '12345678-9',
      vehiclePlate: 'AB1234',
      vehicleModel: 'Toyota',
      mileage: 1000,
      status: 'OPEN',
      createdAt: '2026-01-01T00:00:00Z',
      insurer: 'HDI Seguros',
    }
    expect(sc.insurer).toBe('HDI Seguros')
  })

  it('insurer is optional — ServiceCall without insurer is still valid', () => {
    const sc: ServiceCall = {
      callId: 'CALL-002',
      clientName: 'María',
      clientRut: '99999999-9',
      vehiclePlate: 'XX00',
      vehicleModel: 'Honda',
      mileage: 0,
      status: 'OPEN',
      createdAt: '2026-01-01T00:00:00Z',
    }
    expect(sc.insurer).toBeUndefined()
  })
})

describe('ControlSubmitResponse type', () => {
  it('has required fields: success and docId', () => {
    const response: ControlSubmitResponse = {
      success: true,
      docId: 'CALL-001',
    }
    expect(response.success).toBe(true)
    expect(response.docId).toBe('CALL-001')
  })

  it('accepts optional warning flags', () => {
    const response: ControlSubmitResponse = {
      success: true,
      docId: 'CALL-001',
      photoWarning: true,
      emailWarning: true,
    }
    expect(response.photoWarning).toBe(true)
    expect(response.emailWarning).toBe(true)
  })
})
