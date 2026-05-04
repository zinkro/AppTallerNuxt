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

// ─── Config ───────────────────────────────────────────────────────────────────

const BASE_URL = process.env.SBO9_API_URL ?? ''
const API_SECRET = process.env.SBO9_API_SECRET ?? ''
const REQUEST_TIMEOUT_MS = 5_000
const MAX_RETRIES = 3
const BACKOFF_MS = [0, 500, 1000] as const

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
    return new SBO9APIError('TIMEOUT', `Request timed out after ${REQUEST_TIMEOUT_MS}ms`)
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
        REQUEST_TIMEOUT_MS,
      )
      return result
    } catch (err) {
      lastError = err

      // Timeout — don't retry, bail immediately
      if ((err as { __isTimeout?: boolean })?.__isTimeout) {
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

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * GET /sapServiceCall?callId={callId}
 * Fetches a service call record from sbo9dataapi.
 */
export async function getServiceCall(callId: string): Promise<ServiceCall> {
  const url = `${BASE_URL}/sapServiceCall?callId=${encodeURIComponent(callId)}`
  const result = await fetchWithRetry<ServiceCall>(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  })
  return result
}

/**
 * POST /sapServiceCall/{callId}/adjuntos
 * Uploads a file attachment (PDF, image) to a service call.
 */
export async function uploadAttachment(
  callId: string,
  file: Buffer,
  type: string,
): Promise<SBO9APIResponse> {
  const url = `${BASE_URL}/sapServiceCall/${encodeURIComponent(callId)}/adjuntos`
  const result = await fetchWithRetry<SBO9APIResponse>(url, {
    method: 'POST',
    headers: {
      'X-Internal-Secret': API_SECRET,
      'X-Attachment-Type': type,
    },
    body: file,
  })
  return result
}

/**
 * POST /sapServiceCall/{callId}/notificacion
 * Sends an email notification for a service call.
 */
export async function notifyEmail(
  callId: string,
  emailData: Record<string, unknown>,
): Promise<SBO9APIResponse> {
  const url = `${BASE_URL}/sapServiceCall/${encodeURIComponent(callId)}/notificacion`
  const result = await fetchWithRetry<SBO9APIResponse>(url, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(emailData),
  })
  return result
}
