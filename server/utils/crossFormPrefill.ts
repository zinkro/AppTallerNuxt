/**
 * Phase 3.E — crossFormPrefill utility
 * Stores and retrieves cross-form prefill data in Redis.
 * Key: prefill:{userId}:{callId}  TTL: 7 days
 */

import type { RedisLike } from './formSequencer'

const PREFILL_TTL = 7 * 24 * 60 * 60 // 7 days in seconds

export type PrefillFormKey = 'INGRESO' | 'CONTROL' | 'ENTREGA'

const FORM_TO_PREFILL_KEY: Record<PrefillFormKey, 'ingresoCustomer' | 'ingresoVehicle' | 'controlQA'> = {
  INGRESO: 'ingresoCustomer',
  CONTROL: 'controlQA',
  ENTREGA: 'ingresoVehicle', // ENTREGA stores vehicle context if needed
}

export interface PrefillData {
  ingresoCustomer?: Record<string, unknown>
  ingresoVehicle?: Record<string, unknown>
  controlQA?: Record<string, unknown>
}

function buildKey(userId: string, callId: string): string {
  return `prefill:${userId}:${callId}`
}

/**
 * Save prefill data for a specific form into Redis.
 * Merges with existing data so other forms' data is preserved.
 */
export async function savePrefillData(
  callId: string,
  userId: string,
  form: PrefillFormKey | string,
  data: Record<string, unknown>,
  redis: RedisLike,
): Promise<void> {
  const key = buildKey(userId, callId)

  let existing: PrefillData = {}
  try {
    const raw = await redis.get(key)
    if (raw) existing = JSON.parse(raw)
  } catch {
    // ignore parse errors, start fresh
  }

  const prefillKey = FORM_TO_PREFILL_KEY[form as PrefillFormKey]
  if (prefillKey) {
    existing[prefillKey] = data
  }

  try {
    await redis.set(key, JSON.stringify(existing), 'EX', PREFILL_TTL)
  } catch (err) {
    console.error('[crossFormPrefill] savePrefillData error:', err)
  }
}

/**
 * Get all prefill data for a call/user pair.
 */
export async function getPrefillData(
  callId: string,
  userId: string,
  redis: RedisLike,
): Promise<PrefillData | null> {
  const key = buildKey(userId, callId)
  try {
    const raw = await redis.get(key)
    if (raw === null) return null
    return JSON.parse(raw) as PrefillData
  } catch (err) {
    console.error('[crossFormPrefill] getPrefillData error:', err)
    return null
  }
}
