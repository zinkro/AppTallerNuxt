// POST /api/sbo9/cierre/draft
// Auto-save draft endpoint (stub for Phase 3 persistence)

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

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  console.log('[cierre/draft] Received draft:', JSON.stringify(body).slice(0, 200))
  return buildDraftResponse()
})
