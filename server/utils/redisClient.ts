/**
 * Phase 3.0 — redisClient: Draft persistence utility
 *
 * Methods:
 *   - saveDraft(key, data, ttlSeconds?)  — SET key JSON(data) EX ttl
 *   - loadDraft(key)                     — GET key → parsed data or null
 *   - deleteDraft(key)                   — DEL key
 *
 * Key pattern: draft:{form}:{callId}:{userId}
 * Default TTL: REDIS_DRAFT_TTL_SECONDS env or 86400 (24h)
 * Graceful fallback: if REDIS_URL missing or connection error → no-op / null
 */

import Redis from 'ioredis'

// ─── Config ───────────────────────────────────────────────────────────────────

const DEFAULT_TTL_SECONDS = 86400 // 24 hours

function getTTL(): number {
  const envTTL = process.env.REDIS_DRAFT_TTL_SECONDS
  if (envTTL) {
    const parsed = parseInt(envTTL, 10)
    if (!isNaN(parsed) && parsed > 0) return parsed
  }
  return DEFAULT_TTL_SECONDS
}

// ─── Redis client (lazy, may be null if REDIS_URL missing) ────────────────────

function createClient(): Redis | null {
  const url = process.env.REDIS_URL
  if (!url) return null
  try {
    return new Redis(url)
  } catch {
    return null
  }
}

let _client: Redis | null | undefined = undefined

function getClient(): Redis | null {
  if (_client === undefined) {
    _client = createClient()
  }
  return _client
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Save draft data to Redis with TTL.
 * Silent no-op if Redis unavailable.
 */
export async function saveDraft(
  key: string,
  data: unknown,
  ttlSeconds?: number,
): Promise<void> {
  const client = getClient()
  if (!client) return

  try {
    await client.set(key, JSON.stringify(data), 'EX', ttlSeconds ?? getTTL())
  } catch (err) {
    console.error('[redisClient] saveDraft error:', err)
  }
}

/**
 * Load draft data from Redis.
 * Returns null if key missing, Redis unavailable, or JSON corrupt.
 */
export async function loadDraft(key: string): Promise<unknown | null> {
  const client = getClient()
  if (!client) return null

  try {
    const raw = await client.get(key)
    if (raw === null) return null
    return JSON.parse(raw)
  } catch (err) {
    console.error('[redisClient] loadDraft error:', err)
    return null
  }
}

/**
 * Delete draft from Redis.
 * Silent no-op if Redis unavailable.
 */
export async function deleteDraft(key: string): Promise<void> {
  const client = getClient()
  if (!client) return

  try {
    await client.del(key)
  } catch (err) {
    console.error('[redisClient] deleteDraft error:', err)
  }
}
