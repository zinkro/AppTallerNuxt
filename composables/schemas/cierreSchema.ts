/**
 * Phase 4 PR1 — Cierre form Zod schema
 * 8 fields split into 1 step (0)
 */
import { z } from 'zod'

export const cierreStepSchemas: Record<number, z.ZodObject<z.ZodRawShape>> = {
  /** Step 0: Closing info */
  0: z.object({
    callId: z.string().min(1, 'callId is required'),
    technicianId: z.string().min(1, 'Technician ID is required'),
    cierreNotes: z.string().optional(),
  }),
}

export const cierreSchema = z.object({
  callId: z.string().min(1, 'callId is required'),
  technicianId: z.string().min(1, 'Technician ID is required'),
  cierreNotes: z.string().optional(),
})
