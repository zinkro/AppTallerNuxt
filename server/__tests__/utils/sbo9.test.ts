/**
 * TDD: Phase 3.0 — Types (sbo9.ts)
 * Task 1b — type exhaustiveness + error discrimination
 */
import { describe, it, expect } from 'vitest'
import {
  SBO9APIError,
  type SBO9ErrorCode,
  type ServiceCall,
  type FormSubmissionRequest,
} from '../../utils/types/sbo9'

// ─── ErrorCode union exhaustiveness ──────────────────────────────────────────

describe('SBO9ErrorCode — union exhaustiveness', () => {
  it('covers NOT_FOUND', () => {
    const code: SBO9ErrorCode = 'NOT_FOUND'
    expect(code).toBe('NOT_FOUND')
  })

  it('covers RETRY_EXHAUSTED', () => {
    const code: SBO9ErrorCode = 'RETRY_EXHAUSTED'
    expect(code).toBe('RETRY_EXHAUSTED')
  })

  it('covers TIMEOUT', () => {
    const code: SBO9ErrorCode = 'TIMEOUT'
    expect(code).toBe('TIMEOUT')
  })

  it('covers NETWORK_ERROR', () => {
    const code: SBO9ErrorCode = 'NETWORK_ERROR'
    expect(code).toBe('NETWORK_ERROR')
  })

  it('covers UNKNOWN', () => {
    const code: SBO9ErrorCode = 'UNKNOWN'
    expect(code).toBe('UNKNOWN')
  })
})

// ─── SBO9APIError — discrimination ───────────────────────────────────────────

describe('SBO9APIError — class discrimination', () => {
  it('creates error with code NOT_FOUND and correct name', () => {
    const err = new SBO9APIError('NOT_FOUND', 'Service call not found')
    expect(err).toBeInstanceOf(Error)
    expect(err).toBeInstanceOf(SBO9APIError)
    expect(err.name).toBe('SBO9APIError')
    expect(err.code).toBe('NOT_FOUND')
    expect(err.message).toBe('Service call not found')
  })

  it('creates error with code TIMEOUT and preserves message', () => {
    const err = new SBO9APIError('TIMEOUT', 'Request timed out after 5s')
    expect(err.code).toBe('TIMEOUT')
    expect(err.message).toBe('Request timed out after 5s')
  })

  it('creates error with code RETRY_EXHAUSTED', () => {
    const err = new SBO9APIError('RETRY_EXHAUSTED', 'Max retries reached')
    expect(err.code).toBe('RETRY_EXHAUSTED')
  })

  it('creates error with code NETWORK_ERROR', () => {
    const err = new SBO9APIError('NETWORK_ERROR', 'Network failure')
    expect(err.code).toBe('NETWORK_ERROR')
  })

  it('creates error with code UNKNOWN', () => {
    const err = new SBO9APIError('UNKNOWN', 'Unexpected error')
    expect(err.code).toBe('UNKNOWN')
  })

  it('discriminates SBO9APIError from plain Error via instanceof', () => {
    const sboErr = new SBO9APIError('NOT_FOUND', 'not found')
    const plainErr = new Error('plain')
    expect(sboErr instanceof SBO9APIError).toBe(true)
    expect(plainErr instanceof SBO9APIError).toBe(false)
  })

  it('discriminates via .name property', () => {
    const sboErr = new SBO9APIError('TIMEOUT', 'timed out')
    const plainErr = new Error('plain')
    expect(sboErr.name).toBe('SBO9APIError')
    expect(plainErr.name).toBe('Error')
  })
})

// ─── ServiceCall — interface shape conformance ────────────────────────────────

describe('ServiceCall — interface conformance', () => {
  it('accepts a valid ServiceCall object shape', () => {
    const sc: ServiceCall = {
      callId: 'SC-001',
      clientName: 'Juan Pérez',
      clientRut: '12.345.678-9',
      vehiclePlate: 'ABCD12',
      vehicleModel: 'Chevrolet Spark',
      mileage: 45000,
      status: 'Open',
      createdAt: '2026-05-01T10:00:00Z',
    }
    expect(sc.callId).toBe('SC-001')
    expect(sc.clientName).toBe('Juan Pérez')
    expect(sc.mileage).toBe(45000)
    expect(sc.status).toBe('Open')
  })

  it('ServiceCall.callId is a non-empty string', () => {
    const sc: ServiceCall = {
      callId: 'SC-999',
      clientName: 'Ana Gómez',
      clientRut: '9.876.543-2',
      vehiclePlate: 'WXYZ99',
      vehicleModel: 'Toyota Yaris',
      mileage: 12000,
      status: 'Closed',
      createdAt: '2026-04-15T08:30:00Z',
    }
    expect(sc.callId).toMatch(/^SC-\d+$/)
  })
})

// ─── FormSubmissionRequest — formType discriminant ───────────────────────────

describe('FormSubmissionRequest — formType union', () => {
  it('accepts INGRESO formType', () => {
    const req: FormSubmissionRequest = {
      callId: 'SC-001',
      formType: 'INGRESO',
      fields: { obs: 'test' },
    }
    expect(req.formType).toBe('INGRESO')
  })

  it('accepts CONTROL formType', () => {
    const req: FormSubmissionRequest = {
      callId: 'SC-002',
      formType: 'CONTROL',
      fields: {},
    }
    expect(req.formType).toBe('CONTROL')
  })

  it('accepts ENTREGA formType', () => {
    const req: FormSubmissionRequest = {
      callId: 'SC-003',
      formType: 'ENTREGA',
      fields: {},
    }
    expect(req.formType).toBe('ENTREGA')
  })

  it('accepts CIERRE formType', () => {
    const req: FormSubmissionRequest = {
      callId: 'SC-004',
      formType: 'CIERRE',
      fields: {},
    }
    expect(req.formType).toBe('CIERRE')
  })

  it('accepts optional attachmentBuffer', () => {
    const req: FormSubmissionRequest = {
      callId: 'SC-001',
      formType: 'INGRESO',
      fields: {},
      attachmentBuffer: Buffer.from('pdf-data'),
    }
    expect(req.attachmentBuffer).toBeInstanceOf(Buffer)
  })
})
