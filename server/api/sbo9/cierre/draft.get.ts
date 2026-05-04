// GET /api/sbo9/cierre/draft?callId={callId}
// Loads CIERRE form draft from Redis, or falls back to B1 ServiceCall data

import { getServiceCall } from '../../../utils/sbo9Client'
import { loadDraft } from '../../../utils/redisClient'
import { extractUserId } from '../../../utils/helpers/userContext'
import { SBO9APIError } from '../../../utils/types/sbo9'
import type { ServiceCall } from '../../../utils/types/sbo9'

const DRAFT_KEY_PREFIX = 'draft:CIERRE'
const DEFAULT_USER = 'default-user'

// ─── Pure helper: map ServiceCall to CIERRE form shape ────────────────────────

export function mapCierreFormData(sc: ServiceCall): Record<string, unknown> {
  return {
    callId: sc.callId,
    clientName: sc.clientName,
    clientRut: sc.clientRut,
    vehiclePlate: sc.vehiclePlate,
    vehicleModel: sc.vehicleModel,
    mileage: sc.mileage,
    status: sc.status,
    createdAt: sc.createdAt,
  }
}

// ─── Business logic (exported for unit testing) ───────────────────────────────

export async function handleDraftGet(callId: string, userId: string = 'default-user'): Promise<Record<string, unknown>> {
  if (!callId) {
    throw createError({ statusCode: 400, message: 'Missing callId' })
  }

  // Try Redis draft first
  const draftKey = `${DRAFT_KEY_PREFIX}:${callId}:${userId}`
  const draft = await loadDraft(draftKey)

  if (draft && typeof draft === 'object') {
    return draft as Record<string, unknown>
  }

  // Fallback: load from B1
  try {
    const serviceCall = await getServiceCall(callId)
    return mapCierreFormData(serviceCall)
  } catch (err) {
    if (err instanceof SBO9APIError) {
      if (err.code === 'NOT_FOUND') {
        throw createError({ statusCode: 404, message: 'Service call not found' })
      }
      throw createError({ statusCode: 502, message: 'B1 service unavailable' })
    }
    throw createError({ statusCode: 502, message: 'B1 service unavailable' })
  }
}

// ─── Event handler ─────────────────────────────────────────────────────────────

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const callId = String(query.callId ?? '')
  const userId = extractUserId(query, undefined, getHeader(event, 'x-user-id') ?? undefined)

  return handleDraftGet(callId, userId)
})
