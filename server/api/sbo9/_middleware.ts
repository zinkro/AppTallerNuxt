// ========== PHASE 1: STUBS ==========
// Phase 3 will replace with real JWT/cookie validation + Redis logging
// Phase 3: When sbo9dataapi calls fail → return 502 using createSbo9GatewayError()

/**
 * Validates auth token — throws 401 H3 error if missing.
 * Pure function: testable without H3 event context.
 *
 * Phase 3 will validate JWT/cookie here.
 */
export function validateAuthToken(token: string | undefined | null): void {
  if (!token) {
    throw createError({
      statusCode: 401,
      message: 'Unauthorized (auth implementation: Phase 3)',
      data: { hint: 'Add auth_token cookie for Phase 3' },
    })
  }
}

/**
 * Builds a structured request log line.
 * Token is truncated to 10 chars to avoid leaking secrets in logs.
 */
export function buildRequestLog(method: string, path: string, token: string): string {
  return `[${new Date().toISOString()}] STUB: ${method} ${path} - auth_token=${token.slice(0, 10)}...`
}

export default defineEventHandler(async (event) => {
  const token = getCookie(event, 'auth_token')

  validateAuthToken(token)

  const startTime = Date.now()
  const params = getRouterParams(event)
  const path = JSON.stringify(params)

  console.log(buildRequestLog(event.method ?? 'UNKNOWN', `/api/sbo9${path}`, token!))

  event.node.res.on('finish', () => {
    const duration = Date.now() - startTime
    const status = event.node.res.statusCode
    console.log(`[${new Date().toISOString()}] STUB: Response ${status} (${duration}ms)`)
  })
})
