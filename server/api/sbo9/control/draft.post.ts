// POST /api/sbo9/control/draft
// Auto-save draft endpoint (stub for Phase 3 persistence)

export interface ControlDraftResponse {
  draftId: string
  timestamp: string
}

export function buildDraftResponse(): ControlDraftResponse {
  return {
    draftId: `control-${Date.now()}`,
    timestamp: new Date().toISOString(),
  }
}

export function validateDraftBody(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false
  const b = body as Record<string, unknown>
  return typeof b.callID === 'string' && b.callID.length > 0
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)

    if (!validateDraftBody(body)) {
      throw createError({ statusCode: 400, message: 'Invalid payload' })
    }

    // Phase 3: Save to database
    return buildDraftResponse()
  } catch (err) {
    if ((err as { statusCode?: number }).statusCode) throw err
    throw createError({ statusCode: 400, message: 'Invalid payload' })
  }
})
