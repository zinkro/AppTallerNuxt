// POST /api/sbo9/entrega/draft
// Auto-save draft endpoint (stub for Phase 3 persistence)

export interface EntregaDraftResponse {
  success: boolean
  draftId: string
  timestamp: string
}

export function buildDraftResponse(): EntregaDraftResponse {
  return {
    success: true,
    draftId: `draft-${Date.now()}`,
    timestamp: new Date().toISOString(),
  }
}

export function parseDraftBody(body: unknown): unknown {
  return body
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  console.log('[entrega/draft] Received draft:', JSON.stringify(body).slice(0, 200))
  return buildDraftResponse()
})
