// POST /api/sbo9/entrega/submit (multipart/form-data)
// Full ENTREGA form submission: validate → B1 fetch → PDF → upload PDF → upload signature → email → cleanup

import { getServiceCall, uploadAttachment, notifyEmail } from '../../../utils/sbo9Client'
import { deleteDraft } from '../../../utils/redisClient'
import { generateEntregaReceipt } from '../../../utils/pdfGenerator'
import { validateSignatureFile } from '../../../utils/helpers/signatureValidation'
import { canSubmitForm, markFormSubmitted } from '../../../utils/formSequencer'
import { extractUserId } from '../../../utils/helpers/userContext'
import { auditLog } from '../../../utils/auditLogger'
import { SBO9APIError } from '../../../utils/types/sbo9'
import type { EntregaSubmitResponse } from '../../../utils/types/sbo9'
import type { RedisLike } from '../../../utils/formSequencer'

// ─── Legacy stub exports (backward compat for Phase 1 tests) ─────────────────

export function buildSubmitResponse() {
  return {
    success: true as const,
    entregaId: `ENTR-${Date.now()}`,
  }
}

export function validateSubmitBody(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false
  const b = body as Record<string, unknown>
  return typeof b.callID === 'string' && b.callID.length > 0
}

const DRAFT_KEY_PREFIX = 'draft:ENTREGA'
const DEFAULT_USER = 'default-user'

// ─── Signature file shape ─────────────────────────────────────────────────────

export interface SignatureFile {
  mimetype?: string
  size?: number
  data?: Buffer
}

// ─── Submit body shape ────────────────────────────────────────────────────────

export interface EntregaSubmitBody {
  callId: string
  deliveryNotes?: string
  FirmaCliente?: SignatureFile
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
  body: EntregaSubmitBody,
  userId: string = 'default-user',
  redis: RedisLike | null = null,
): Promise<EntregaSubmitResponse> {
  const { callId, deliveryNotes, FirmaCliente } = body

  // STEP 0: Check sequencing
  if (redis) {
    const seq = await canSubmitForm('ENTREGA', callId, userId, redis)
    if (!seq.allowed) {
      throw createError({ statusCode: 422, message: `Required form ${seq.blockingForm} not submitted yet` })
    }
  }

  // STEP 1: Validate signature file (BLOCKING)
  if (FirmaCliente) {
    validateSignatureFile(FirmaCliente)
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
    pdfBuffer = await generateEntregaReceipt({ ...body, ...serviceCall, deliveryNotes })
  } catch {
    throw createError({ statusCode: 500, message: 'PDF generation failed' })
  }

  // STEP 4: Upload PDF to B1 (BLOCKING)
  try {
    await uploadAttachment(callId, pdfBuffer!, 'pdf')
  } catch (err) {
    mapB1Error(err)
  }

  // STEP 5: Upload signature to B1 (SOFT error)
  let signatureWarning = false
  if (FirmaCliente?.data) {
    try {
      await uploadAttachment(callId, FirmaCliente.data, 'signature')
    } catch (err) {
      console.error('[entrega/submit.post] Signature upload failed (non-blocking):', err)
      signatureWarning = true
    }
  }

  // STEP 6: Send email notification (NON-BLOCKING)
  let emailWarning = false
  try {
    await notifyEmail(callId, { formType: 'ENTREGA' })
  } catch (err) {
    console.error('[entrega/submit.post] Email notification failed (non-blocking):', err)
    emailWarning = true
  }

  // STEP 7: Delete Redis draft (fire-and-forget)
  const draftKey = `${DRAFT_KEY_PREFIX}:${callId}:${userId}`
  deleteDraft(draftKey).catch((err: unknown) => {
    console.error('[entrega/submit.post] Draft cleanup failed (non-blocking):', err)
  })

  // STEP 8: Mark form as submitted (fire-and-forget)
  if (redis) {
    markFormSubmitted('ENTREGA', callId, userId, redis).catch((err: unknown) => {
      console.error('[entrega/submit.post] markFormSubmitted failed (non-blocking):', err)
    })
  }

  const response: EntregaSubmitResponse = { success: true, docId: callId }
  if (signatureWarning) response.signatureWarning = true
  if (emailWarning) response.emailWarning = true

  auditLog('submit', { userId, callId, form: 'entrega', status: 'success' }).catch(() => {})

  return response
}

// ─── Event handler ─────────────────────────────────────────────────────────────

export default defineEventHandler(async (event) => {
  const parts = await readMultipartFormData(event)

  if (!parts) {
    throw createError({ statusCode: 400, message: 'Multipart body required' })
  }

  const fields: Record<string, string> = {}
  let FirmaCliente: SignatureFile | undefined

  for (const part of parts) {
    const name = part.name ?? ''
    if (name === 'FirmaCliente' && part.data) {
      FirmaCliente = {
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
      deliveryNotes: fields.deliveryNotes ?? '',
      FirmaCliente,
      ...fields,
    }, userId)
  } catch (err) {
    auditLog('submit', { userId, callId, form: 'entrega', status: 'error', error: (err as Error)?.message }).catch(() => {})
    throw err
  }
})
