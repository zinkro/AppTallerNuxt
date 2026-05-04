// POST /api/sbo9/cierre/submit
// Form submission endpoint (stub for Phase 3 backend integration)

export interface CierreSubmitResponse {
  success: boolean
  cierreId?: string
  error?: string
}

export function buildSubmitResponse(): CierreSubmitResponse {
  return {
    success: true,
    cierreId: `CIERRE-${Date.now()}`,
  }
}

export function validateSubmitBody(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false
  const b = body as Record<string, unknown>
  return typeof b.callID === 'string' && b.callID.length > 0 && b.confirmacionCierre === true
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    console.log('[cierre/submit] Received submission:', JSON.stringify(body).slice(0, 200))

    if (!validateSubmitBody(body)) {
      return { success: false, error: 'Missing required fields or confirmacionCierre not true' }
    }

    return buildSubmitResponse()
  } catch {
    return { success: false, error: 'Submission failed' }
  }
})
