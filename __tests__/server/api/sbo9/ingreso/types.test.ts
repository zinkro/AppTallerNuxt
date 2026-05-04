/**
 * TDD Phase 3.A — Task 1.1: ServiceCall type extension
 * RED: Tests for 5 new optional fields on ServiceCall
 */
import { describe, it, expect } from 'vitest'
import type { ServiceCall } from '../../../../../server/utils/types/sbo9'

describe('ServiceCall type — Phase 3.A extensions', () => {
  it('accepts all 5 new optional fields alongside existing fields', () => {
    const sc: ServiceCall = {
      callId: 'CALL-001',
      clientName: 'Juan Pérez',
      clientRut: '12345678-9',
      vehiclePlate: 'ABCD12',
      vehicleModel: 'Toyota Yaris',
      mileage: 45000,
      status: 'OPEN',
      createdAt: '2026-01-01T00:00:00.000Z',
      itemCode: 'ITEM-001',
      serialNumber: 'SN-XYZ',
      color: 'Blanco',
      year: 2020,
      vin: '1HGBH41JXMN109186',
    }
    expect(sc.itemCode).toBe('ITEM-001')
    expect(sc.serialNumber).toBe('SN-XYZ')
    expect(sc.color).toBe('Blanco')
    expect(sc.year).toBe(2020)
    expect(sc.vin).toBe('1HGBH41JXMN109186')
  })

  it('existing ServiceCall without new fields still compiles (backward compatible)', () => {
    const sc: ServiceCall = {
      callId: 'CALL-002',
      clientName: 'María López',
      clientRut: '98765432-1',
      vehiclePlate: 'XY12',
      vehicleModel: 'Honda Civic',
      mileage: 10000,
      status: 'CLOSED',
      createdAt: '2026-01-02T00:00:00.000Z',
    }
    expect(sc.callId).toBe('CALL-002')
    expect(sc.itemCode).toBeUndefined()
    expect(sc.serialNumber).toBeUndefined()
    expect(sc.color).toBeUndefined()
    expect(sc.year).toBeUndefined()
    expect(sc.vin).toBeUndefined()
  })

  it('year field accepts a number value', () => {
    const sc: ServiceCall = {
      callId: 'CALL-003',
      clientName: 'Test',
      clientRut: '11111111-1',
      vehiclePlate: 'ZZ99',
      vehicleModel: 'Test Model',
      mileage: 0,
      status: 'OPEN',
      createdAt: '2026-01-01T00:00:00.000Z',
      year: 2023,
    }
    expect(typeof sc.year).toBe('number')
  })

  it('string fields accept string values', () => {
    const sc: ServiceCall = {
      callId: 'CALL-004',
      clientName: 'Test',
      clientRut: '11111111-1',
      vehiclePlate: 'ZZ99',
      vehicleModel: 'Test Model',
      mileage: 0,
      status: 'OPEN',
      createdAt: '2026-01-01T00:00:00.000Z',
      itemCode: 'CODE-X',
      serialNumber: 'S123',
      color: 'Negro',
      vin: 'VINTEST123',
    }
    expect(typeof sc.itemCode).toBe('string')
    expect(typeof sc.serialNumber).toBe('string')
    expect(typeof sc.color).toBe('string')
    expect(typeof sc.vin).toBe('string')
  })

  it('all 5 new fields are individually optional', () => {
    // Each partial variant must type-check (verified by TypeScript at compile time)
    // Runtime check: each omitted field is undefined
    const withOnly = (extra: Partial<ServiceCall>): ServiceCall => ({
      callId: 'CALL-005',
      clientName: 'Test',
      clientRut: '11111111-1',
      vehiclePlate: 'ZZ00',
      vehicleModel: 'Test',
      mileage: 0,
      status: 'OPEN',
      createdAt: '2026-01-01T00:00:00.000Z',
      ...extra,
    })

    expect(withOnly({ itemCode: 'X' }).itemCode).toBe('X')
    expect(withOnly({ serialNumber: 'Y' }).serialNumber).toBe('Y')
    expect(withOnly({ color: 'Z' }).color).toBe('Z')
    expect(withOnly({ year: 1999 }).year).toBe(1999)
    expect(withOnly({ vin: 'V' }).vin).toBe('V')
  })
})
