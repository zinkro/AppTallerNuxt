/**
 * Phase 3.F — Audit logger
 *
 * auditLog(event, { userId, callId, form?, status, duration?, error? })
 * Stores JSON events to Redis LIST `audit:events` with 30-day TTL.
 * Fire-and-forget: errors are swallowed and logged as warnings.
 */

import Redis from 'ioredis'
import { logger } from './logger'

export type AuditEvent = 'submit' | 'upload' | 'draft_save' | 'draft_load' | 'error' | 'b1_call'

export interface AuditLogParams {
  userId: string
  callId: string
  form?: string
  status: 'success' | 'error'
  duration?: number
  error?: string
}

export interface AuditEntry extends AuditLogParams {
  timestamp: string
  event: AuditEvent
}

const AUDIT_KEY = 'audit:events'
const TTL_SECONDS = 30 * 24 * 60 * 60 // 30 days

let _redis: Redis | null = null

function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379')
  }
  return _redis
}

export async function auditLog(event: AuditEvent, params: AuditLogParams): Promise<void> {
  const entry: AuditEntry = {
    timestamp: new Date().toISOString(),
    event,
    ...params,
  }

  try {
    const redis = getRedis()
    await redis.rpush(AUDIT_KEY, JSON.stringify(entry))
    await redis.expire(AUDIT_KEY, TTL_SECONDS)
  } catch (err) {
    logger.warn('Audit log Redis write failed — event not persisted', {
      event,
      userId: params.userId,
      error: err instanceof Error ? err.message : String(err),
    })
  }
}
