/**
 * Phase 3.E — formSequencer utility
 * Determines if a form can be submitted based on prerequisite chain.
 */

export type { FormType } from './types/sbo9'
import type { FormType } from './types/sbo9'

export interface SequenceResult {
  allowed: boolean
  blockingForm?: FormType
}

/** Prerequisite map: each form requires the previous one to be submitted first */
export const FORM_SEQUENCE: Record<FormType, FormType | null> = {
  INGRESO: null,
  CONTROL: 'INGRESO',
  ENTREGA: 'CONTROL',
  CIERRE: 'ENTREGA',
}

export interface RedisLike {
  get(key: string): Promise<string | null>
  set(key: string, value: string, mode?: string, duration?: number): Promise<unknown>
}

const SUBMITTED_TTL = 30 * 24 * 60 * 60 // 30 days in seconds

/**
 * Check if a form can be submitted.
 * Checks that the prerequisite form has been submitted for this user/call.
 */
export async function canSubmitForm(
  form: FormType,
  callId: string,
  userId: string,
  redis: RedisLike,
): Promise<SequenceResult> {
  const prerequisite = FORM_SEQUENCE[form]

  // INGRESO has no prerequisites
  if (prerequisite === null) {
    return { allowed: true }
  }

  // Check if prerequisite form was submitted
  const key = `submitted:${prerequisite}:${userId}:${callId}`
  try {
    const value = await redis.get(key)
    if (value !== null) {
      return { allowed: true }
    }
    return { allowed: false, blockingForm: prerequisite }
  } catch {
    return { allowed: false, blockingForm: prerequisite }
  }
}

/**
 * Mark a form as submitted for this user/call.
 */
export async function markFormSubmitted(
  form: FormType,
  callId: string,
  userId: string,
  redis: RedisLike,
): Promise<void> {
  const key = `submitted:${form}:${userId}:${callId}`
  try {
    await redis.set(key, '1', 'EX', SUBMITTED_TTL)
  } catch (err) {
    console.error('[formSequencer] markFormSubmitted error:', err)
  }
}
