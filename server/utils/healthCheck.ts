/**
 * Phase 3.F — System health check
 *
 * getSystemHealth() → { status, checks: { b1, redis, circuitBreaker }, errorCount, uptime }
 */

import Redis from 'ioredis'
import { getServiceCall } from './sbo9Client'
import { logger } from './logger'

export interface HealthChecks {
  b1: 'ok' | 'error'
  redis: 'ok' | 'error'
  circuitBreaker: 'closed' | 'open' | 'half-open' | 'error'
}

export interface SystemHealth {
  status: 'healthy' | 'degraded'
  checks: HealthChecks
  errorCount: number
  uptime: number
}

const CIRCUIT_KEY = 'b1:circuit:state'
const AUDIT_KEY = 'audit:events'

let _redis: Redis | null = null

function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379')
  }
  return _redis
}

async function checkB1(): Promise<'ok' | 'error'> {
  try {
    await Promise.race([
      getServiceCall('HEALTH-CHECK'),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('timeout')), 3_000),
      ),
    ])
    return 'ok'
  } catch {
    return 'error'
  }
}

async function checkRedis(): Promise<'ok' | 'error'> {
  try {
    const pong = await getRedis().ping()
    return pong === 'PONG' ? 'ok' : 'error'
  } catch {
    return 'error'
  }
}

async function checkCircuitBreaker(): Promise<'closed' | 'open' | 'half-open' | 'error'> {
  try {
    const raw = await getRedis().get(CIRCUIT_KEY)
    if (!raw) return 'closed'
    const data = JSON.parse(raw) as { state: string }
    return data.state as 'closed' | 'open' | 'half-open'
  } catch {
    return 'error'
  }
}

async function countRecentErrors(): Promise<number> {
  try {
    const entries = await getRedis().lrange(AUDIT_KEY, 0, -1)
    const oneHourAgo = Date.now() - 3_600_000
    return entries.filter((raw) => {
      try {
        const entry = JSON.parse(raw) as { status?: string; timestamp?: string }
        if (entry.status !== 'error') return false
        const ts = entry.timestamp ? new Date(entry.timestamp).getTime() : 0
        return ts >= oneHourAgo
      } catch {
        return false
      }
    }).length
  } catch {
    return 0
  }
}

export async function getSystemHealth(): Promise<SystemHealth> {
  const [b1, redis, circuitBreaker, errorCount] = await Promise.all([
    checkB1(),
    checkRedis(),
    checkCircuitBreaker(),
    countRecentErrors(),
  ])

  const checks: HealthChecks = { b1, redis, circuitBreaker }
  const isDegraded =
    b1 === 'error' ||
    redis === 'error' ||
    circuitBreaker === 'open'

  logger.debug('Health check completed', { b1, redis, circuitBreaker, errorCount })

  return {
    status: isDegraded ? 'degraded' : 'healthy',
    checks,
    errorCount,
    uptime: process.uptime(),
  }
}
