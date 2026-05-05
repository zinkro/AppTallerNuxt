/**
 * Phase 3.F — Redis sliding window rate limiter
 *
 * checkRateLimit(key, limit, windowMs) → { allowed, remaining, retryAfter? }
 *
 * Uses Redis EVAL with a Lua script for atomic sliding window counter.
 * Graceful degradation: Redis down → allow request, log warning.
 */

import Redis from 'ioredis'
import { logger } from './logger'

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfter?: number
}

// Lazy singleton — initialized on first use
let _redis: Redis | null = null

function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379')
  }
  return _redis
}

/**
 * Lua script for atomic sliding window counter.
 * Returns [current_count, ttl_ms_remaining]
 *
 * KEYS[1] = rate limit key
 * ARGV[1] = window in ms
 * ARGV[2] = current timestamp in ms
 */
const SLIDING_WINDOW_SCRIPT = `
local key = KEYS[1]
local window = tonumber(ARGV[1])
local now = tonumber(ARGV[2])
local clearBefore = now - window

redis.call('ZREMRANGEBYSCORE', key, '-inf', clearBefore)
redis.call('ZADD', key, now, now .. '-' .. math.random(1000000))
local count = redis.call('ZCARD', key)
redis.call('PEXPIRE', key, window)

local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
local resetAt = window
if #oldest > 0 then
  resetAt = tonumber(oldest[2]) + window - now
end

return {count, resetAt}
`

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number = 60_000,
): Promise<RateLimitResult> {
  try {
    const redis = getRedis()
    const now = Date.now()

    const result = await redis.eval(
      SLIDING_WINDOW_SCRIPT,
      1,
      `rl:${key}`,
      String(windowMs),
      String(now),
    ) as [number, number]

    const count = result[0]
    const resetMs = result[1]

    if (count >= limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfter: Math.ceil(resetMs / 1000),
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - count),
    }
  } catch (err) {
    logger.warn('Rate limiter Redis unavailable — degrading gracefully', {
      key,
      error: err instanceof Error ? err.message : String(err),
    })
    return { allowed: true, remaining: limit }
  }
}
