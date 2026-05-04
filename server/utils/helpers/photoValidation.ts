/**
 * Phase 3.B — validatePhotoFile: pure photo validation helper
 *
 * Checks MIME type (image/jpeg | image/png) and size (≤ 5MB).
 * Throws H3 createError on failure — suitable for Nuxt server routes.
 */

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png']
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

export interface PhotoFileMeta {
  mimetype?: string
  size?: number
}

/**
 * Validates a photo file's MIME type and size.
 * Throws 400 if MIME is invalid, 413 if file is too large.
 */
export function validatePhotoFile(file: PhotoFileMeta): void {
  if (!file.mimetype || !ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    throw createError({
      statusCode: 400,
      message: 'Invalid photo format: must be JPG or PNG',
    })
  }

  if (file.size !== undefined && file.size > MAX_SIZE_BYTES) {
    throw createError({
      statusCode: 413,
      message: 'Photo too large: maximum size is 5MB',
    })
  }
}
