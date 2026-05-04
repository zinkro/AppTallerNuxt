/**
 * Phase 3.E — dashboardHelper utility
 * Returns a user's form states across all calls.
 */

import type { FormType } from './types/sbo9'
export type { FormState, FormStatus, DashboardEntry } from './types/sbo9'
import type { FormState, FormStatus, DashboardEntry } from './types/sbo9'

export interface DashboardResult {
  forms: DashboardEntry[]
}

export interface RedisWithKeys {
  keys(pattern: string): Promise<string[]>
}

/**
 * Parse a draft key: draft:{FORM}:{callId}:{userId}
 */
function parseDraftKey(key: string): { form: FormType; callId: string; userId: string } | null {
  const parts = key.split(':')
  if (parts.length < 4 || parts[0] !== 'draft') return null
  return { form: parts[1]! as FormType, callId: parts[2]!, userId: parts[3]! }
}

/**
 * Parse a submitted key: submitted:{FORM}:{userId}:{callId}
 */
function parseSubmittedKey(key: string): { form: FormType; callId: string; userId: string } | null {
  const parts = key.split(':')
  if (parts.length < 4 || parts[0] !== 'submitted') return null
  return { form: parts[1]! as FormType, userId: parts[2]!, callId: parts[3]! }
}

/**
 * Get all form states for a given user from Redis.
 * Uses two KEYS queries (draft and submitted patterns).
 */
export async function getDashboardData(
  userId: string,
  redis: RedisWithKeys,
): Promise<DashboardResult> {
  const entriesMap = new Map<string, DashboardEntry>()

  function getOrCreate(callId: string): DashboardEntry {
    if (!entriesMap.has(callId)) {
      entriesMap.set(callId, { callId })
    }
    return entriesMap.get(callId)!
  }

  try {
    // Query draft keys: pattern draft:*:{userId}:*  (note: key is draft:{FORM}:{callId}:{userId})
    // Actually key is draft:{FORM}:{callId}:{userId} — user is last
    const draftPattern = `draft:*:*:${userId}`
    const submittedPattern = `submitted:*:${userId}:*`

    const [draftKeys, submittedKeys] = await Promise.all([
      redis.keys(draftPattern),
      redis.keys(submittedPattern),
    ])

    for (const key of draftKeys) {
      const parsed = parseDraftKey(key)
      if (!parsed || parsed.userId !== userId) continue
      const entry = getOrCreate(parsed.callId)
      entry[parsed.form] = { state: 'draft' }
    }

    for (const key of submittedKeys) {
      const parsed = parseSubmittedKey(key)
      if (!parsed || parsed.userId !== userId) continue
      const entry = getOrCreate(parsed.callId)
      entry[parsed.form] = { state: 'submitted' }
    }
  } catch (err) {
    console.error('[dashboardHelper] getDashboardData error:', err)
    return { forms: [] }
  }

  return { forms: Array.from(entriesMap.values()) }
}
