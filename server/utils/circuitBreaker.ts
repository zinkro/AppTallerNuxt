/**
 * Phase 3.F — Circuit Breaker for B1 API calls
 *
 * States: Closed → Open → Half-Open → Closed
 * State stored in Redis: b1:circuit:state
 */

import Redis from 'ioredis'
import { logger } from './logger'

export type CircuitState = 'closed' | 'open' | 'half-open'

export interface CircuitStateData {
  state: CircuitState
  failCount: number
  openedAt: number | null
}

export interface CircuitBreakerConfig {
  failureThreshold?: number
  openDurationMs?: number
  redisKey?: string
}

const DEFAULT_CONFIG: Required<CircuitBreakerConfig> = {
  failureThreshold: 5,
  openDurationMs: 30_000,
  redisKey: 'b1:circuit:state',
}

const CLOSED_STATE: CircuitStateData = { state: 'closed', failCount: 0, openedAt: null }

let _redis: Redis | null = null

function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379')
  }
  return _redis
}

export class CircuitBreaker {
  private config: Required<CircuitBreakerConfig>

  constructor(config: CircuitBreakerConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  private async readState(): Promise<CircuitStateData> {
    try {
      const raw = await getRedis().get(this.config.redisKey)
      if (!raw) return { ...CLOSED_STATE }
      return JSON.parse(raw) as CircuitStateData
    } catch {
      return { ...CLOSED_STATE }
    }
  }

  private async writeState(state: CircuitStateData): Promise<void> {
    try {
      await getRedis().set(this.config.redisKey, JSON.stringify(state))
    } catch (err) {
      logger.warn('CircuitBreaker: failed to persist state', {
        error: err instanceof Error ? err.message : String(err),
      })
    }
  }

  async canExecute(): Promise<boolean> {
    const data = await this.readState()

    if (data.state === 'closed' || data.state === 'half-open') {
      return true
    }

    // state === 'open': check if openDuration elapsed → transition to half-open
    if (data.openedAt !== null) {
      const elapsed = Date.now() - data.openedAt
      if (elapsed >= this.config.openDurationMs) {
        await this.writeState({ ...data, state: 'half-open' })
        return true // allow probe
      }
    }

    return false
  }

  async recordSuccess(): Promise<void> {
    await this.writeState({ state: 'closed', failCount: 0, openedAt: null })
  }

  async recordFailure(): Promise<void> {
    const data = await this.readState()
    const newFailCount = data.failCount + 1

    if (newFailCount >= this.config.failureThreshold) {
      await this.writeState({ state: 'open', failCount: newFailCount, openedAt: Date.now() })
      logger.warn('CircuitBreaker: opened after failure threshold reached', {
        failCount: newFailCount,
        threshold: this.config.failureThreshold,
      })
    } else {
      await this.writeState({ ...data, state: 'closed', failCount: newFailCount })
    }
  }

  async recordTimeout(): Promise<void> {
    return this.recordFailure()
  }
}
