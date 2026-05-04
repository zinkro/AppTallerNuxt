/**
 * TDD Phase 3.C — Task 1.2: validateSignatureFile tests
 * 5 tests: valid PNG, valid JPEG, invalid MIME, oversized, edge cases
 */
import { describe, it, expect } from 'vitest'
import { validateSignatureFile } from '../../../../../server/utils/helpers/signatureValidation'

describe('validateSignatureFile', () => {
  it('accepts valid PNG signature', () => {
    expect(() =>
      validateSignatureFile({ mimetype: 'image/png', size: 500 * 1024 }),
    ).not.toThrow()
  })

  it('accepts valid JPEG signature', () => {
    expect(() =>
      validateSignatureFile({ mimetype: 'image/jpeg', size: 1024 * 1024 }),
    ).not.toThrow()
  })

  it('rejects invalid MIME type → 400', () => {
    expect(() =>
      validateSignatureFile({ mimetype: 'application/pdf', size: 100 }),
    ).toThrow(expect.objectContaining({ statusCode: 400 }))
  })

  it('rejects signature > 2MB → 413', () => {
    expect(() =>
      validateSignatureFile({ mimetype: 'image/png', size: 3 * 1024 * 1024 }),
    ).toThrow(expect.objectContaining({ statusCode: 413 }))
  })

  it('rejects missing mimetype → 400', () => {
    expect(() =>
      validateSignatureFile({ size: 100 }),
    ).toThrow(expect.objectContaining({ statusCode: 400 }))
  })
})
