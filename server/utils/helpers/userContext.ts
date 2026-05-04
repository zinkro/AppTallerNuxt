/**
 * Phase 3.E — userContext helper
 * Pure function: extract userId from multiple sources with fallback to 'default-user'
 */

export type UserIdSource = Record<string, unknown> | null | undefined

/**
 * Extract userId from available sources in priority order:
 * 1. query param (passed as object with userId)
 * 2. body (passed as object with userId)
 * 3. header (passed as string)
 * 4. default: 'default-user'
 */
export function extractUserId(
  query: UserIdSource,
  body?: UserIdSource,
  xUserIdHeader?: string,
): string {
  if (query && typeof query === 'object' && typeof query.userId === 'string' && query.userId) {
    return query.userId
  }
  if (body && typeof body === 'object' && typeof body.userId === 'string' && body.userId) {
    return body.userId
  }
  if (xUserIdHeader && typeof xUserIdHeader === 'string' && xUserIdHeader) {
    return xUserIdHeader
  }
  return 'default-user'
}
