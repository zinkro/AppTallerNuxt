/**
 * Phase 3.0 — sbo9Client: HTTP wrapper for sbo9dataapi
 *
 * Methods:
 *   - getServiceCall(callId)       — GET /sapServiceCall?callId={callId}
 *   - uploadAttachment(callId, buf, type) — POST /sapServiceCall/{callId}/adjuntos
 *   - notifyEmail(callId, data)    — POST /sapServiceCall/{callId}/notificacion
 *
 * Features:
 *   - Retry logic: 3 attempts, backoff 0ms / 500ms / 1000ms
 *   - Timeout: 5s per attempt (race with AbortController)
 *   - Auth: X-Internal-Secret header from process.env.SBO9_API_SECRET
 *   - Error mapping to SBO9APIError with typed .code
 */

import { SBO9APIError } from './types/sbo9'
import type { ServiceCall, SBO9APIResponse } from './types/sbo9'
import { CircuitBreaker } from './circuitBreaker'
import { logger } from './logger'

// ─── Config ───────────────────────────────────────────────────────────────────

const BASE_URL = process.env.SBO9_API_URL ?? ''
const API_SECRET = process.env.SBO9_API_SECRET ?? ''

// Per-operation timeouts (Phase 3.F)
const QUERY_TIMEOUT = 3_000
const UPLOAD_TIMEOUT = 15_000
const EMAIL_TIMEOUT = 5_000

const MAX_RETRIES = 3
const BACKOFF_MS = [0, 500, 1000] as const

// Singleton circuit breaker for B1
const circuitBreaker = new CircuitBreaker()

// ─── Internal helpers ─────────────────────────────────────────────────────────

function getAuthHeaders(): Record<string, string> {
  return {
    'X-Internal-Secret': API_SECRET,
    'Content-Type': 'application/json',
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout>
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(Object.assign(new Error(`Request timed out after ${ms}ms`), { __isTimeout: true }))
    }, ms)
  })
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId))
}

function isRetryable(error: unknown): boolean {
  if (error instanceof SBO9APIError) return false
  const status = (error as { statusCode?: number })?.statusCode
  if (status === 404) return false
  if (status === 502 || status === 503 || status === 500) return true
  if ((error as { __isTimeout?: boolean })?.__isTimeout) return false // timeout not retried via retry loop
  return false
}

function mapError(error: unknown, attempt: number): SBO9APIError {
  if (error instanceof SBO9APIError) return error

  const err = error as { statusCode?: number; message?: string; __isTimeout?: boolean }

  if (err.__isTimeout) {
    return new SBO9APIError('TIMEOUT', `Request timed out`)
  }

  if (err.statusCode === 404) {
    return new SBO9APIError('NOT_FOUND', 'Service call not found')
  }

  if (err.statusCode === 502 || err.statusCode === 503 || err.statusCode === 500) {
    if (attempt >= MAX_RETRIES) {
      return new SBO9APIError('RETRY_EXHAUSTED', `Exhausted ${MAX_RETRIES} retries (${err.statusCode})`)
    }
  }

  if (!err.statusCode) {
    return new SBO9APIError('NETWORK_ERROR', err.message ?? 'Network error')
  }

  return new SBO9APIError('UNKNOWN', err.message ?? 'Unknown error')
}

async function fetchWithRetry<T>(
  url: string,
  opts: Parameters<typeof $fetch>[1],
  timeoutMs: number,
): Promise<T> {
  let lastError: unknown

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    // Backoff before retry (0ms on first attempt)
    if (attempt > 0) {
      await sleep(BACKOFF_MS[attempt] ?? 1000)
    }

    try {
      const result = await withTimeout(
        $fetch<T>(url, opts as Parameters<typeof $fetch>[1]) as Promise<T>,
        timeoutMs,
      )
      return result
    } catch (err) {
      lastError = err

      // Timeout — don't retry, bail immediately
      if ((err as { __isTimeout?: boolean })?.__isTimeout) {
        logger.warn('sbo9Client: request timed out', { url, timeoutMs })
        throw mapError(err, attempt + 1)
      }

      // 404 — don't retry
      if ((err as { statusCode?: number })?.statusCode === 404) {
        throw mapError(err, attempt + 1)
      }

      // Not a retryable status — bail immediately
      if (!isRetryable(err)) {
        // Network error (no statusCode) — bail without retry
        const status = (err as { statusCode?: number })?.statusCode
        if (!status) {
          throw mapError(err, attempt + 1)
        }
        throw mapError(err, attempt + 1)
      }

      // Retryable: continue loop
    }
  }

  // Exhausted all retries
  throw mapError(lastError, MAX_RETRIES)
}

/**
 * GET /sapServiceCall?callId={callId}
 * Fetches a service call record from sbo9dataapi.
 * Timeout: 3s (QUERY_TIMEOUT)
 */
export async function getServiceCall(callId: string): Promise<ServiceCall> {
  if (!(await circuitBreaker.canExecute())) {
    throw new SBO9APIError('CIRCUIT_OPEN', 'B1 circuit breaker is open — fast fail')
  }
  const url = `${BASE_URL}/sapServiceCall?callId=${encodeURIComponent(callId)}`
  try {
    const result = await fetchWithRetry<ServiceCall>(url, {
      method: 'GET',
      headers: getAuthHeaders(),
    }, QUERY_TIMEOUT)
    await circuitBreaker.recordSuccess()
    return result
  } catch (err) {
    if (err instanceof SBO9APIError && err.code === 'TIMEOUT') {
      await circuitBreaker.recordTimeout()
    } else {
      await circuitBreaker.recordFailure()
    }
    throw err
  }
}

/**
 * POST /sapServiceCall/{callId}/adjuntos
 * Uploads a file attachment (PDF, image) to a service call.
 * Timeout: 15s (UPLOAD_TIMEOUT)
 */
export async function uploadAttachment(
  callId: string,
  file: Buffer,
  type: string,
): Promise<SBO9APIResponse> {
  if (!(await circuitBreaker.canExecute())) {
    throw new SBO9APIError('CIRCUIT_OPEN', 'B1 circuit breaker is open — fast fail')
  }
  const url = `${BASE_URL}/sapServiceCall/${encodeURIComponent(callId)}/adjuntos`
  try {
    const result = await fetchWithRetry<SBO9APIResponse>(url, {
      method: 'POST',
      headers: {
        'X-Internal-Secret': API_SECRET,
        'X-Attachment-Type': type,
      },
      body: file,
    }, UPLOAD_TIMEOUT)
    await circuitBreaker.recordSuccess()
    return result
  } catch (err) {
    if (err instanceof SBO9APIError && err.code === 'TIMEOUT') {
      await circuitBreaker.recordTimeout()
    } else {
      await circuitBreaker.recordFailure()
    }
    throw err
  }
}

/**
 * POST /sapServiceCall/{callId}/notificacion
 * Sends an email notification for a service call.
 * Timeout: 5s (EMAIL_TIMEOUT)
 */
export async function notifyEmail(
  callId: string,
  emailData: Record<string, unknown>,
): Promise<SBO9APIResponse> {
  if (!(await circuitBreaker.canExecute())) {
    throw new SBO9APIError('CIRCUIT_OPEN', 'B1 circuit breaker is open — fast fail')
  }
  const url = `${BASE_URL}/sapServiceCall/${encodeURIComponent(callId)}/notificacion`
  try {
    const result = await fetchWithRetry<SBO9APIResponse>(url, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(emailData),
    }, EMAIL_TIMEOUT)
    await circuitBreaker.recordSuccess()
    return result
  } catch (err) {
    if (err instanceof SBO9APIError && err.code === 'TIMEOUT') {
      await circuitBreaker.recordTimeout()
    } else {
      await circuitBreaker.recordFailure()
    }
    throw err
  }
}
