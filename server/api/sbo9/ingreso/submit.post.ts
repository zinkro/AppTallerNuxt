// POST /api/sbo9/ingreso/submit
// Full INGRESO form submission: validate → B1 fetch → PDF → upload → email → cleanup

import { getServiceCall, uploadAttachment, notifyEmail } from '../../../utils/sbo9Client'
import { deleteDraft } from '../../../utils/redisClient'
import { generateIngresoReceipt } from '../../../utils/pdfGenerator'
import { canSubmitForm, markFormSubmitted } from '../../../utils/formSequencer'
import { extractUserId } from '../../../utils/helpers/userContext'
import { auditLog } from '../../../utils/auditLogger'
import { SBO9APIError } from '../../../utils/types/sbo9'
import type { RedisLike } from '../../../utils/formSequencer'

const DRAFT_KEY_PREFIX = 'draft:INGRESO'
const DEFAULT_USER = 'default-user'

// ─── Validation ───────────────────────────────────────────────────────────────

export interface SubmitPostBody {
  callId: string
  aceptacionEmail: string
  aceptacionNombre: string
  [key: string]: unknown
}

export interface SubmitPostResponse {
  success: true
  docId: string
  emailWarning?: boolean
}

function validateSubmitBody(body: SubmitPostBody): void {
  if (!body.callId) {
    throw createError({ statusCode: 400, message: 'Missing callId' })
  }
  if (!body.aceptacionEmail || !body.aceptacionEmail.trim()) {
    throw createError({ statusCode: 400, message: 'Missing aceptacionEmail' })
  }
  if (!body.aceptacionNombre || !body.aceptacionNombre.trim()) {
    throw createError({ statusCode: 400, message: 'Missing aceptacionNombre' })
  }
}

// ─── B1 error mapper ─────────────────────────────────────────────────────────

function mapB1Error(err: unknown): never {
  if (err instanceof SBO9APIError) {
    const apiErr = err as SBO9APIError
    if (apiErr.code === 'NOT_FOUND') {
      throw createError({ statusCode: 404, message: 'Service call not found' })
    }
    throw createError({ statusCode: 502, message: 'B1 service unavailable' })
  }
  throw createError({ statusCode: 502, message: 'B1 service unavailable' })
}

// ─── Business logic (exported for unit testing) ───────────────────────────────

export async function handleSubmitPost(
  body: SubmitPostBody,
  userId: string = 'default-user',
  redis: RedisLike | null = null,
): Promise<SubmitPostResponse> {
  validateSubmitBody(body)

  const { callId, aceptacionEmail, aceptacionNombre } = body

  // STEP 0: Check sequencing (INGRESO is always allowed, but still mark after)
  if (redis) {
    const seq = await canSubmitForm('INGRESO', callId, userId, redis)
    if (!seq.allowed) {
      throw createError({ statusCode: 422, message: `Required form ${seq.blockingForm} not submitted yet` })
    }
  }

  // STEP 1: Get ServiceCall from B1 (BLOCKING)
  let serviceCall
  try {
    serviceCall = await getServiceCall(callId)
  } catch (err) {
    mapB1Error(err)
  }

  // STEP 2: Generate PDF (BLOCKING)
  let pdfBuffer: Buffer
  try {
    pdfBuffer = await generateIngresoReceipt({ ...body, ...serviceCall })
  } catch {
    throw createError({ statusCode: 500, message: 'PDF generation failed' })
  }

  // STEP 3: Upload attachment to B1 (BLOCKING)
  try {
    await uploadAttachment(callId, pdfBuffer!, 'pdf')
  } catch (err) {
    mapB1Error(err)
  }

  // STEP 4: Send email notification (NON-BLOCKING)
  let emailWarning = false
  try {
    await notifyEmail(callId, {
      email: aceptacionEmail,
      name: aceptacionNombre,
      formType: 'INGRESO',
    })
  } catch (err) {
    console.error('[submit.post] Email notification failed (non-blocking):', err)
    emailWarning = true
  }

  // STEP 5: Delete Redis draft (NON-BLOCKING fire-and-forget)
  const draftKey = `${DRAFT_KEY_PREFIX}:${callId}:${userId}`
  deleteDraft(draftKey).catch((err: unknown) => {
    console.error('[submit.post] Draft cleanup failed (non-blocking):', err)
  })

  // STEP 6: Mark form as submitted (NON-BLOCKING fire-and-forget)
  if (redis) {
    markFormSubmitted('INGRESO', callId, userId, redis).catch((err: unknown) => {
      console.error('[submit.post] markFormSubmitted failed (non-blocking):', err)
    })
  }

  const response: SubmitPostResponse = { success: true, docId: callId }
  if (emailWarning) response.emailWarning = true

  // Audit log (fire-and-forget)
  auditLog('submit', { userId, callId, form: 'ingreso', status: 'success' }).catch(() => {})

  return response
}

// ─── Event handler ─────────────────────────────────────────────────────────────

export default defineEventHandler(async (event) => {
  const body = await readBody<SubmitPostBody>(event)
  const query = getQuery(event)
  const userId = extractUserId(query, body, getHeader(event, 'x-user-id') ?? undefined)
  try {
    return await handleSubmitPost(body, userId)
  } catch (err) {
    const callId = body?.callId ?? 'unknown'
    auditLog('submit', { userId, callId, form: 'ingreso', status: 'error', error: (err as Error)?.message }).catch(() => {})
    throw err
  }
})
