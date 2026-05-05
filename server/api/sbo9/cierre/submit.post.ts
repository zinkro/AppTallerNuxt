// POST /api/sbo9/cierre/submit
// CIERRE form submission: validate → B1 fetch → PDF → upload PDF → email → cleanup

import { getServiceCall, uploadAttachment, notifyEmail } from '../../../utils/sbo9Client'
import { deleteDraft } from '../../../utils/redisClient'
import { generateCierreReport } from '../../../utils/pdfGenerator'
import { validateCierreNotes } from '../../../utils/helpers/cierreValidation'
import { canSubmitForm, markFormSubmitted } from '../../../utils/formSequencer'
import { extractUserId } from '../../../utils/helpers/userContext'
import { auditLog } from '../../../utils/auditLogger'
import { SBO9APIError } from '../../../utils/types/sbo9'
import type { CierreSubmitResponse } from '../../../utils/types/sbo9'
import type { RedisLike } from '../../../utils/formSequencer'

// ─── Legacy stub exports (backward compat for Phase 2 tests) ─────────────────

export function buildSubmitResponse() {
  return {
    success: true as const,
    cierreId: `CIERRE-${Date.now()}`,
  }
}

export function validateSubmitBody(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false
  const b = body as unknown as Record<string, unknown>
  return typeof b.callID === 'string' && b.callID.length > 0 && b.confirmacionCierre === true
}

const DRAFT_KEY_PREFIX = 'draft:CIERRE'
const DEFAULT_USER = 'default-user'

// ─── Submit body shape ────────────────────────────────────────────────────────

export interface CierreSubmitBody {
  callId: string
  notasCierre: string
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
  body: CierreSubmitBody,
  userId: string = 'default-user',
  redis: RedisLike | null = null,
): Promise<CierreSubmitResponse> {
  const { callId, notasCierre } = body

  // STEP 0: Check sequencing
  if (redis) {
    const seq = await canSubmitForm('CIERRE', callId, userId, redis)
    if (!seq.allowed) {
      throw createError({ statusCode: 422, message: `Required form ${seq.blockingForm} not submitted yet` })
    }
  }

  // STEP 1: Validate notes (BLOCKING)
  validateCierreNotes(notasCierre)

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
    pdfBuffer = await generateCierreReport({ ...serviceCall, notasCierre })
  } catch {
    throw createError({ statusCode: 500, message: 'PDF generation failed' })
  }

  // STEP 4: Upload PDF to B1 (BLOCKING)
  try {
    await uploadAttachment(callId, pdfBuffer!, 'pdf')
  } catch (err) {
    mapB1Error(err)
  }

  // STEP 5: Send email notification (NON-BLOCKING)
  let emailWarning = false
  try {
    await notifyEmail(callId, { formType: 'CIERRE' })
  } catch (err) {
    console.error('[cierre/submit.post] Email notification failed (non-blocking):', err)
    emailWarning = true
  }

  // STEP 6: Delete Redis draft (fire-and-forget)
  const draftKey = `${DRAFT_KEY_PREFIX}:${callId}:${userId}`
  deleteDraft(draftKey).catch((err: unknown) => {
    console.error('[cierre/submit.post] Draft cleanup failed (non-blocking):', err)
  })

  // STEP 7: Mark form as submitted (fire-and-forget)
  if (redis) {
    markFormSubmitted('CIERRE', callId, userId, redis).catch((err: unknown) => {
      console.error('[cierre/submit.post] markFormSubmitted failed (non-blocking):', err)
    })
  }

  const response: CierreSubmitResponse = { success: true, docId: callId }
  if (emailWarning) response.emailWarning = true

  auditLog('submit', { userId, callId, form: 'cierre', status: 'success' }).catch(() => {})

  return response
}

// ─── Event handler ─────────────────────────────────────────────────────────────

export default defineEventHandler(async (event) => {
  const body = await readBody<CierreSubmitBody>(event)
  const query = getQuery(event)
  const userId = extractUserId(query, body as unknown as Record<string, unknown>, getHeader(event, 'x-user-id') ?? undefined)
  try {
    return await handleSubmitPost(body, userId)
  } catch (err) {
    const callId = body?.callId ?? 'unknown'
    auditLog('submit', { userId, callId, form: 'cierre', status: 'error', error: (err as Error)?.message }).catch(() => {})
    throw err
  }
})
