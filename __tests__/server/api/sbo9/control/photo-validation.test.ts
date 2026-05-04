/**
 * TDD Phase 3.B — Task 1.2: validatePhotoFile helper
 * RED → GREEN → REFACTOR
 *
 * Pure function: no mocks needed
 */
import { describe, it, expect } from 'vitest'
import { validatePhotoFile } from '../../../../../server/utils/helpers/photoValidation'

const MB = 1024 * 1024

describe('validatePhotoFile', () => {
  it('valid JPEG file (< 5MB) — passes without throwing', () => {
    expect(() =>
      validatePhotoFile({ mimetype: 'image/jpeg', size: 1 * MB }),
    ).not.toThrow()
  })

  it('valid PNG file (< 5MB) — passes without throwing', () => {
    expect(() =>
      validatePhotoFile({ mimetype: 'image/png', size: 4 * MB }),
    ).not.toThrow()
  })

  it('invalid MIME (PDF) — throws 400', () => {
    expect(() =>
      validatePhotoFile({ mimetype: 'application/pdf', size: 1 * MB }),
    ).toThrow(expect.objectContaining({ statusCode: 400 }))
  })

  it('photo > 5MB — throws 413', () => {
    expect(() =>
      validatePhotoFile({ mimetype: 'image/jpeg', size: 6 * MB }),
    ).toThrow(expect.objectContaining({ statusCode: 413 }))
  })

  it('exactly 5MB — passes (boundary: 5MB is allowed)', () => {
    expect(() =>
      validatePhotoFile({ mimetype: 'image/png', size: 5 * MB }),
    ).not.toThrow()
  })

  it('missing mimetype — throws 400', () => {
    expect(() =>
      validatePhotoFile({ size: 1 * MB }),
    ).toThrow(expect.objectContaining({ statusCode: 400 }))
  })
})
