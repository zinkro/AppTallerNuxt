// POST /api/sbo9/control/submit (multipart/form-data)
// Full CONTROL form submission: validate → B1 fetch → PDF → upload PDF → upload photo → email → cleanup

import { getServiceCall, uploadAttachment, notifyEmail } from '../../../utils/sbo9Client'
import { deleteDraft } from '../../../utils/redisClient'
import { generateControlReport } from '../../../utils/pdfGenerator'
import { validatePhotoFile } from '../../../utils/helpers/photoValidation'
import { canSubmitForm, markFormSubmitted } from '../../../utils/formSequencer'
import { extractUserId } from '../../../utils/helpers/userContext'
import { auditLog } from '../../../utils/auditLogger'
import { SBO9APIError } from '../../../utils/types/sbo9'
import type { ControlSubmitResponse } from '../../../utils/types/sbo9'
import type { RedisLike } from '../../../utils/formSequencer'

const DRAFT_KEY_PREFIX = 'draft:CONTROL'
const DEFAULT_USER = 'default-user'

// ─── Photo file shape (from multipart or direct call) ─────────────────────────

export interface PhotoFile {
  mimetype?: string
  size?: number
  data?: Buffer
}

// ─── Submit body shape (normalized from multipart or JSON body) ───────────────

export interface ControlSubmitBody {
  callId: string
  inputControl01: string
  inputControl02: string
  inputControl03: string
  inputControl04: string
  inputControl05: string
  inputControl06: string
  inputControl07: string
  inputControl08: string
  inputControl09: string
  inputControl10: string
  foto?: PhotoFile
  [key: string]: unknown
}

// ─── B1 error mapper ─────────────────────────────────────────────────────────

function mapB1Error(err: unknown): never {
  if (err instanceof SBO9APIError) {
    if (err.code === 'NOT_FOUND') {
      throw createError({ statusCode: 404, message: 'Service call not found' })
    }
    throw createError({ statusCode: 502, message: 'B1 service unavailable' })
  }
  throw createError({ statusCode: 502, message: 'B1 service unavailable' })
}

// ─── Business logic (exported for unit testing) ───────────────────────────────

export async function handleSubmitPost(
  body: ControlSubmitBody,
  userId: string = 'default-user',
  redis: RedisLike | null = null,
): Promise<ControlSubmitResponse & { photoUploaded?: boolean }> {
  const { callId, foto } = body

  // STEP 0: Check sequencing
  if (redis) {
    const seq = await canSubmitForm('CONTROL', callId, userId, redis)
    if (!seq.allowed) {
      throw createError({ statusCode: 422, message: `Required form ${seq.blockingForm} not submitted yet` })
    }
  }

  // STEP 1: Validate photo file (BLOCKING)
  if (foto) {
    validatePhotoFile(foto)
  }

  // STEP 2: Get ServiceCall from B1 (BLOCKING)
  let serviceCall
  try {
    serviceCall = await getServiceCall(callId)
  } catch (err) {
    mapB1Error(err)
  }

  // STEP 3: Generate PDF (BLOCKING)
  let pdfBuffer: Buffer
  try {
    pdfBuffer = await generateControlReport({ ...body, ...serviceCall })
  } catch {
    throw createError({ statusCode: 502, message: 'PDF generation failed' })
  }

  // STEP 4: Upload PDF to B1 (BLOCKING)
  try {
    await uploadAttachment(callId, pdfBuffer!, 'pdf')
  } catch (err) {
    mapB1Error(err)
  }

  // STEP 5: Upload photo to B1 (SOFT error)
  let photoUploaded = true
  if (foto?.data) {
    try {
      await uploadAttachment(callId, foto.data, 'photo')
    } catch (err) {
      console.error('[control/submit.post] Photo upload failed (non-blocking):', err)
      photoUploaded = false
    }
  }

  // STEP 6: Send email notification (NON-BLOCKING)
  let emailWarning = false
  try {
    await notifyEmail(callId, { formType: 'CONTROL' })
  } catch (err) {
    console.error('[control/submit.post] Email notification failed (non-blocking):', err)
    emailWarning = true
  }

  // STEP 7: Delete Redis draft (fire-and-forget)
  const draftKey = `${DRAFT_KEY_PREFIX}:${callId}:${userId}`
  deleteDraft(draftKey).catch((err: unknown) => {
    console.error('[control/submit.post] Draft cleanup failed (non-blocking):', err)
  })

  // STEP 8: Mark form as submitted (fire-and-forget)
  if (redis) {
    markFormSubmitted('CONTROL', callId, userId, redis).catch((err: unknown) => {
      console.error('[control/submit.post] markFormSubmitted failed (non-blocking):', err)
    })
  }

  const response: ControlSubmitResponse & { photoUploaded?: boolean } = {
    success: true,
    docId: callId,
  }
  if (!photoUploaded) response.photoUploaded = false
  if (emailWarning) response.emailWarning = true

  auditLog('submit', { userId, callId, form: 'control', status: 'success' }).catch(() => {})

  return response
}

// ─── Event handler ─────────────────────────────────────────────────────────────

export default defineEventHandler(async (event) => {
  const parts = await readMultipartFormData(event)

  if (!parts) {
    throw createError({ statusCode: 400, message: 'Multipart body required' })
  }

  // Extract fields and file from multipart parts
  const fields: Record<string, string> = {}
  let foto: PhotoFile | undefined

  for (const part of parts) {
    const name = part.name ?? ''
    if (name === 'FotoTablero' && part.data) {
      foto = {
        mimetype: part.type,
        size: part.data.length,
        data: Buffer.from(part.data),
      }
    } else if (part.data) {
      fields[name] = part.data.toString('utf-8')
    }
  }

  const query = getQuery(event)
  const userId = extractUserId(query, fields, getHeader(event, 'x-user-id') ?? undefined)
  const callId = fields.callId ?? 'unknown'

  try {
    return await handleSubmitPost({
      callId,
      inputControl01: fields.inputControl01 ?? '',
      inputControl02: fields.inputControl02 ?? '',
      inputControl03: fields.inputControl03 ?? '',
      inputControl04: fields.inputControl04 ?? '',
      inputControl05: fields.inputControl05 ?? '',
      inputControl06: fields.inputControl06 ?? '',
      inputControl07: fields.inputControl07 ?? '',
      inputControl08: fields.inputControl08 ?? '',
      inputControl09: fields.inputControl09 ?? '',
      inputControl10: fields.inputControl10 ?? '',
      foto,
      ...fields,
    }, userId)
  } catch (err) {
    auditLog('submit', { userId, callId, form: 'control', status: 'error', error: (err as Error)?.message }).catch(() => {})
    throw err
  }
})
