/**
 * Phase 3.F — Middleware for all /api/sbo9/* routes
 *
 * Responsibilities:
 * 1. Extract userId from auth_token cookie
 * 2. Generate unique requestId
 * 3. Attach to event.context
 * 4. Log request start/end with duration and status
 * 5. Apply rate limiting (429 if exceeded)
 *
 * Also exports pure-function helpers for testability.
 */

import { checkRateLimit } from '../../utils/rateLimiter'
import { logger } from '../../utils/logger'
import { randomUUID } from 'node:crypto'

// ─── Pure function helpers (exported for tests) ───────────────────────────────

export function extractUserIdFromCookie(token: string | undefined | null): string {
  return token ?? 'anonymous'
}

export function generateRequestId(): string {
  return randomUUID()
}

export function logRequestStart(
  method: string,
  path: string,
  userId: string,
  requestId: string,
): void {
  logger.info('request_start', { method, path, userId, requestId })
}

/**
 * @deprecated Phase 1 compat — use logRequestStart instead
 * Builds a structured request log line (token truncated to 10 chars).
 */
export function buildRequestLog(method: string, path: string, token: string): string {
  return `[${new Date().toISOString()}] ${method} ${path} - auth_token=${token.slice(0, 10)}...`
}

export interface RateLimitCheckResult {
  limited: boolean
  retryAfter?: number
  remaining?: number
}

export async function applyRateLimit(
  key: string,
  limit: number,
  windowMs: number = 60_000,
): Promise<RateLimitCheckResult> {
  const result = await checkRateLimit(key, limit, windowMs)
  if (!result.allowed) {
    return { limited: true, retryAfter: result.retryAfter, remaining: 0 }
  }
  return { limited: false, remaining: result.remaining }
}

/**
 * Validates auth token — throws 401 H3 error if missing.
 * Pure function: testable without H3 event context.
 */
export function validateAuthToken(token: string | undefined | null): void {
  if (!token) {
    throw createError({
      statusCode: 401,
      message: 'Unauthorized',
      data: { hint: 'Provide auth_token cookie' },
    })
  }
}

// ─── Main middleware handler ───────────────────────────────────────────────────

export default defineEventHandler(async (event) => {
  const token = getCookie(event, 'auth_token')

  // Auth check
  validateAuthToken(token)

  const userId = extractUserIdFromCookie(token)
  const requestId = generateRequestId()
  const startTime = Date.now()
  const method = event.method ?? 'UNKNOWN'
  const path = event.path ?? ''

  // Attach to context
  event.context.userId = userId
  event.context.requestId = requestId

  // Log request start
  logRequestStart(method, path, userId, requestId)

  // Rate limiting: apply per-user draft limit for draft routes
  const isDraftRoute = path.includes('/draft')
  const isSubmitRoute = path.includes('/submit')

  if (isDraftRoute) {
    const rl = await applyRateLimit(`draft:${userId}`, 100)
    if (rl.limited) {
      throw createError({
        statusCode: 429,
        message: 'Rate limit exceeded',
        data: { retryAfter: rl.retryAfter },
      })
    }
  } else if (isSubmitRoute) {
    const rl = await applyRateLimit(`submit:${userId}`, 10)
    if (rl.limited) {
      throw createError({
        statusCode: 429,
        message: 'Rate limit exceeded',
        data: { retryAfter: rl.retryAfter },
      })
    }
  }

  // Log response end
  event.node.res.on('finish', () => {
    const duration = Date.now() - startTime
    const status = event.node.res.statusCode
    logger.info('request_end', { method, path, userId, requestId, duration, status })
  })
})
