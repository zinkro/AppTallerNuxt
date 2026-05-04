/**
 * TDD Phase 3.C — Task 1.1: Type conformance tests
 * Validates ServiceCall has clientName and EntregaSubmitResponse shape
 */
import { describe, it, expect } from 'vitest'
import type { ServiceCall, EntregaSubmitResponse } from '../../../../../server/utils/types/sbo9'

describe('ServiceCall — clientName extension', () => {
  it('accepts clientName as optional string field', () => {
    const sc: ServiceCall = {
      callId: 'CALL-001',
      clientName: 'Juan Pérez',
      clientRut: '12345678-9',
      vehiclePlate: 'ABCD12',
      vehicleModel: 'Toyota Yaris',
      mileage: 45000,
      status: 'OPEN',
      createdAt: '2026-01-01T00:00:00.000Z',
    }
    // clientName already exists in ServiceCall — verify it's string
    expect(typeof sc.clientName).toBe('string')
    expect(sc.clientName).toBe('Juan Pérez')
  })

  it('allows ServiceCall without optional fields', () => {
    const sc: ServiceCall = {
      callId: 'CALL-002',
      clientName: 'María',
      clientRut: '99999999-9',
      vehiclePlate: 'XX00',
      vehicleModel: 'Honda',
      mileage: 0,
      status: 'OPEN',
      createdAt: '2026-01-01T00:00:00.000Z',
    }
    expect(sc.clientName).toBe('María')
    expect(sc.insurer).toBeUndefined()
  })
})

describe('EntregaSubmitResponse — type shape', () => {
  it('requires success and docId fields', () => {
    const response: EntregaSubmitResponse = {
      success: true,
      docId: 'CALL-001',
    }
    expect(response.success).toBe(true)
    expect(response.docId).toBe('CALL-001')
  })

  it('accepts optional warning flags', () => {
    const response: EntregaSubmitResponse = {
      success: true,
      docId: 'CALL-002',
      signatureWarning: true,
      emailWarning: true,
    }
    expect(response.signatureWarning).toBe(true)
    expect(response.emailWarning).toBe(true)
  })
})
