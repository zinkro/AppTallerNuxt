// GET /api/sbo9/dashboard?userId={userId}
// Returns all form states for a user across all their calls

import { getDashboardData } from '../../utils/dashboardHelper'
import { extractUserId } from '../../utils/helpers/userContext'
import type { RedisWithKeys } from '../../utils/dashboardHelper'
import type { DashboardResult } from '../../utils/dashboardHelper'

// ─── Business logic (exported for unit testing) ───────────────────────────────

export async function handleDashboardGet(
  userId: string,
  redis: RedisWithKeys,
): Promise<DashboardResult> {
  if (!userId) {
    throw createError({ statusCode: 400, message: 'Missing userId' })
  }

  try {
    return await getDashboardData(userId, redis)
  } catch {
    return { forms: [] }
  }
}

// ─── Event handler ─────────────────────────────────────────────────────────────

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const userId = extractUserId(query, undefined, getHeader(event, 'x-user-id') ?? undefined)

  // For the event handler, we need a real redis client
  // Import lazily to avoid issues in test environments
  const { getDashboardData: getData } = await import('../../utils/dashboardHelper')

  // Use a minimal Redis-like wrapper around the global redis client
  // We pass a no-op redis if none is configured
  const { loadDraft } = await import('../../utils/redisClient')

  // Get the redis client from the module's internal state via a thin wrapper
  // dashboardHelper accepts any object with .keys() — we use ioredis directly
  let redis: RedisWithKeys
  try {
    const Redis = (await import('ioredis')).default
    const url = process.env.REDIS_URL
    if (!url) {
      return await handleDashboardGet(userId, { keys: async () => [] })
    }
    const client = new Redis(url)
    redis = client
  } catch {
    return await handleDashboardGet(userId, { keys: async () => [] })
  }

  return handleDashboardGet(userId, redis)
})
