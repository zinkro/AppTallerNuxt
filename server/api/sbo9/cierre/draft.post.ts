// POST /api/sbo9/cierre/draft
// Saves CIERRE form draft to Redis (graceful fallback if Redis unavailable)

import { saveDraft } from '../../../utils/redisClient'
import { extractUserId } from '../../../utils/helpers/userContext'

// ─── Legacy stub exports (backward compat for Phase 2 tests) ─────────────────

export interface CierreDraftResponse {
  success: boolean
  draftId: string
  timestamp: string
}

export function buildDraftResponse(): CierreDraftResponse {
  return {
    success: true,
    draftId: `cierre-draft-${Date.now()}`,
    timestamp: new Date().toISOString(),
  }
}

export function parseDraftBody(body: unknown): unknown {
  return body
}

const DRAFT_KEY_PREFIX = 'draft:CIERRE'
const DEFAULT_USER = 'default-user'

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function buildCierreDraftId(callId: string): string {
  return `${DRAFT_KEY_PREFIX}:${callId}`
}

// ─── Body shape ───────────────────────────────────────────────────────────────

export interface CierreDraftPostBody {
  callId: string
  formData: Record<string, unknown>
}

export interface CierreDraftPostResponse {
  draftId: string
  timestamp: number
}

// ─── Business logic (exported for unit testing) ───────────────────────────────

export async function handleDraftPost(body: CierreDraftPostBody, userId: string = 'default-user'): Promise<CierreDraftPostResponse> {
  const { callId, formData } = body

  if (!callId) {
    throw createError({ statusCode: 400, message: 'Missing callId' })
  }

  const draftKey = `${DRAFT_KEY_PREFIX}:${callId}:${userId}`

  try {
    await saveDraft(draftKey, { formData })
  } catch (err) {
    // Graceful degradation: Redis failure is silent
    console.error('[cierre/draft.post] Redis save failed (non-blocking):', err)
  }

  return {
    draftId: buildCierreDraftId(callId),
    timestamp: Date.now(),
  }
}

// ─── Event handler ─────────────────────────────────────────────────────────────

export default defineEventHandler(async (event) => {
  const body = await readBody<CierreDraftPostBody>(event)
  const query = getQuery(event)
  const userId = extractUserId(query, body as unknown as Record<string, unknown>, getHeader(event, 'x-user-id') ?? undefined)
  return handleDraftPost(body, userId)
})
