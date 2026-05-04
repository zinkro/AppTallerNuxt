// POST /api/sbo9/ingreso/draft
// Saves draft of form state (stub for Phase 3 persistence)

export interface DraftResponse {
  draftId: string
  timestamp: string
}

export function buildDraftResponse(): DraftResponse {
  return {
    draftId: `draft-${Date.now()}`,
    timestamp: new Date().toISOString(),
  }
}

export function parseDraftBody(body: unknown): unknown {
  return body
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    parseDraftBody(body)

    // Phase 3: Save to database
    // Phase 2: Accept and return success
    return buildDraftResponse()
  } catch {
    throw createError({
      statusCode: 400,
      message: 'Failed to save draft',
    })
  }
})
