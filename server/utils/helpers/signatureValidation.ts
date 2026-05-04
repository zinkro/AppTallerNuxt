/**
 * Phase 3.C — validateSignatureFile: pure signature file validation helper
 *
 * Checks MIME type (image/jpeg | image/png) and size (≤ 2MB).
 * Signatures are smaller than photos — tighter limit than photoValidation.
 * Throws H3 createError on failure — suitable for Nuxt server routes.
 */

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png']
const MAX_SIZE_BYTES = 2 * 1024 * 1024 // 2 MB

export interface SignatureFileMeta {
  mimetype?: string
  size?: number
}

/**
 * Validates a signature file's MIME type and size.
 * Throws 400 if MIME is invalid, 413 if file is too large.
 */
export function validateSignatureFile(file: SignatureFileMeta): void {
  if (!file.mimetype || !ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    throw createError({
      statusCode: 400,
      message: 'Invalid signature format: must be JPG or PNG',
    })
  }

  if (file.size !== undefined && file.size > MAX_SIZE_BYTES) {
    throw createError({
      statusCode: 413,
      message: 'Signature too large: maximum size is 2MB',
    })
  }
}
