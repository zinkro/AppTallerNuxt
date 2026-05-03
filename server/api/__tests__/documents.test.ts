/**
 * TDD: sbo9 documents fetch stub tests
 */
import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { buildDocumentsStubResponse } from '../sbo9/documents/[objType]/[docEntry].get'

const ROOT = resolve(__dirname, '../../..')

describe('sbo9 Documents Stub - File exists', () => {
  it('stub handler file exists', () => {
    const filePath = resolve(
      ROOT,
      'server/api/sbo9/documents/[objType]/[docEntry].get.ts',
    )
    expect(existsSync(filePath)).toBe(true)
  })
})

describe('sbo9 Documents Stub - Response shape', () => {
  it('includes message indicating Phase 1 stub', () => {
    const result = buildDocumentsStubResponse('1', '12345')
    expect(result.message).toContain('Phase 1')
    expect(result.message).toContain('stub')
  })

  it('echoes back objType parameter', () => {
    const result = buildDocumentsStubResponse('17', '99999')
    expect(result.objType).toBe('17')
  })

  it('echoes back docEntry parameter', () => {
    const result = buildDocumentsStubResponse('1', '54321')
    expect(result.docEntry).toBe('54321')
  })

  it('includes hint about Phase 3 real implementation', () => {
    const result = buildDocumentsStubResponse('1', '100')
    expect(result.hint).toContain('Phase 3')
  })

  it('different params produce different echoed values', () => {
    const result1 = buildDocumentsStubResponse('1', '100')
    const result2 = buildDocumentsStubResponse('17', '200')
    expect(result1.objType).not.toBe(result2.objType)
    expect(result1.docEntry).not.toBe(result2.docEntry)
  })
})
