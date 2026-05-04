/**
 * TDD: Ingreso Submit endpoint tests
 * Tests the pure helper functions directly.
 */
import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { buildSubmitResponse, validateSubmitBody } from '../sbo9/ingreso/submit.post'

const ROOT = resolve(__dirname, '../../..')

describe('Ingreso Submit Endpoint - File exists', () => {
  it('server/api/sbo9/ingreso/submit.post.ts file exists', () => {
    expect(existsSync(resolve(ROOT, 'server/api/sbo9/ingreso/submit.post.ts'))).toBe(true)
  })
})

describe('buildSubmitResponse', () => {
  it('returns success: true', () => {
    const result = buildSubmitResponse()
    expect(result.success).toBe(true)
  })

  it('returns a docId string starting with "DOC-"', () => {
    const result = buildSubmitResponse()
    expect(result.docId).toMatch(/^DOC-\d+$/)
  })

  it('returns a message string (stub notice)', () => {
    const result = buildSubmitResponse()
    expect(typeof result.message).toBe('string')
    expect(result.message.length).toBeGreaterThan(0)
  })
})

describe('validateSubmitBody', () => {
  it('returns true for a non-null body', () => {
    expect(validateSubmitBody({ aceptacionEmail: 'a@b.com' })).toBe(true)
  })

  it('returns false for null body', () => {
    expect(validateSubmitBody(null)).toBe(false)
  })
})
