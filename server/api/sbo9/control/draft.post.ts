// POST /api/sbo9/control/draft
// Saves CONTROL form draft to Redis (graceful fallback if Redis unavailable)

import { saveDraft } from '../../../utils/redisClient'
import { extractUserId } from '../../../utils/helpers/userContext'

const DRAFT_KEY_PREFIX = 'draft:CONTROL'
const DEFAULT_USER = 'default-user'

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function buildDraftId(callId: string): string {
  return `${DRAFT_KEY_PREFIX}:${callId}`
}

// ─── Business logic (exported for unit testing) ───────────────────────────────

export interface DraftPostBody {
  callId: string
  step: number
  formData: Record<string, unknown>
}

export interface DraftPostResponse {
  draftId: string
  timestamp: number
}

export async function handleDraftPost(body: DraftPostBody, userId: string = 'default-user'): Promise<DraftPostResponse> {
  const { callId, step, formData } = body

  if (!callId) {
    throw createError({ statusCode: 400, message: 'Missing callId' })
  }

  const draftKey = `${DRAFT_KEY_PREFIX}:${callId}:${userId}`

  try {
    await saveDraft(draftKey, { step, formData })
  } catch (err) {
    // Graceful degradation: Redis failure is silent
    console.error('[control/draft.post] Redis save failed (non-blocking):', err)
  }

  return {
    draftId: buildDraftId(callId),
    timestamp: Date.now(),
  }
}

// ─── Event handler ─────────────────────────────────────────────────────────────

export default defineEventHandler(async (event) => {
  const body = await readBody<DraftPostBody>(event)
  const query = getQuery(event)
  const userId = extractUserId(query, body as unknown as Record<string, unknown>, getHeader(event, 'x-user-id') ?? undefined)
  return handleDraftPost(body, userId)
})
