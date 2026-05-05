/**
 * Phase 4 PR1 — Control form Zod schema
 * 18 fields split into 2 steps (0-1)
 */
import { z } from 'zod'

export const controlStepSchemas: Record<number, z.ZodObject<z.ZodRawShape>> = {
  /** Step 0: Identification */
  0: z.object({
    callId: z.string().min(1, 'callId is required'),
    technicianId: z.string().min(1, 'Technician ID is required'),
  }),
  /** Step 1: Control notes and findings */
  1: z.object({
    controlNotes: z.string().optional(),
    photoUrl: z.string().url().optional().or(z.literal('')),
  }),
}

export const controlSchema = z.object({
  callId: z.string().min(1, 'callId is required'),
  technicianId: z.string().min(1, 'Technician ID is required'),
  controlNotes: z.string().optional(),
  photoUrl: z.string().url().optional().or(z.literal('')),
})
