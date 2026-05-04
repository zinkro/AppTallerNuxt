/**
 * TDD: Entrega API endpoint tests
 * Phase 3 — Phase 2C ENTREGA FORM
 */
import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { buildDraftResponse, parseDraftBody } from '../sbo9/entrega/draft.post'
import { buildSubmitResponse, validateSubmitBody } from '../sbo9/entrega/submit.post'

const ROOT = resolve(__dirname, '../../..')

describe('Entrega Draft Endpoint - File exists', () => {
  it('server/api/sbo9/entrega/draft.post.ts file exists', () => {
    expect(existsSync(resolve(ROOT, 'server/api/sbo9/entrega/draft.post.ts'))).toBe(true)
  })
})

describe('buildDraftResponse', () => {
  it('returns { success: true } with a draftId', () => {
    const result = buildDraftResponse()
    expect(result.success).toBe(true)
    expect(typeof result.draftId).toBe('string')
    expect(result.draftId.length).toBeGreaterThan(0)
  })

  it('draftId starts with "draft-"', () => {
    const result = buildDraftResponse()
    expect(result.draftId).toMatch(/^draft-/)
  })

  it('two calls produce different draftIds', async () => {
    const r1 = buildDraftResponse()
    await new Promise((resolve) => setTimeout(resolve, 2))
    const r2 = buildDraftResponse()
    expect(r1.draftId).not.toBe(r2.draftId)
  })
})

describe('parseDraftBody', () => {
  it('accepts any object body and returns it', () => {
    const body = { callID: 'CALL-001', NombreRecepcion: 'Maria' }
    expect(parseDraftBody(body)).toEqual(body)
  })

  it('accepts empty object body', () => {
    expect(parseDraftBody({})).toEqual({})
  })
})

describe('Entrega Submit Endpoint - File exists', () => {
  it('server/api/sbo9/entrega/submit.post.ts file exists', () => {
    expect(existsSync(resolve(ROOT, 'server/api/sbo9/entrega/submit.post.ts'))).toBe(true)
  })
})

describe('buildSubmitResponse', () => {
  it('returns { success: true, entregaId: "ENTR-..." }', () => {
    const result = buildSubmitResponse()
    expect(result.success).toBe(true)
    expect(result.entregaId).toMatch(/^ENTR-/)
  })

  it('entregaId is unique per call', async () => {
    const r1 = buildSubmitResponse()
    await new Promise((resolve) => setTimeout(resolve, 2))
    const r2 = buildSubmitResponse()
    expect(r1.entregaId).not.toBe(r2.entregaId)
  })
})

describe('validateSubmitBody', () => {
  it('returns true for valid body with required fields', () => {
    const body = {
      callID: 'CALL-001',
      NombreRecepcion: 'Maria',
      RutRecepcion: '12.345.678-9',
      inputVidrio01: 'co',
    }
    expect(validateSubmitBody(body)).toBe(true)
  })

  it('returns false for missing callID', () => {
    const body = { NombreRecepcion: 'Maria', RutRecepcion: '12.345.678-9', inputVidrio01: 'co' }
    expect(validateSubmitBody(body)).toBe(false)
  })

  it('returns false for null/undefined body', () => {
    expect(validateSubmitBody(null)).toBe(false)
    expect(validateSubmitBody(undefined)).toBe(false)
  })
})
