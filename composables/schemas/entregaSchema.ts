/**
 * Phase 4 PR1 — Entrega form Zod schema
 * 12 fields split into 2 steps (0-1)
 */
import { z } from 'zod'

export const entregaStepSchemas: Record<number, z.ZodObject<z.ZodRawShape>> = {
  /** Step 0: Identification */
  0: z.object({
    callId: z.string().min(1, 'callId is required'),
    technicianId: z.string().min(1, 'Technician ID is required'),
  }),
  /** Step 1: Delivery signature and confirmation */
  1: z.object({
    entregaFirma: z.string().min(1, 'Signature is required'),
    entregaEmail: z.string().email('Invalid email'),
  }),
}

export const entregaSchema = z.object({
  callId: z.string().min(1, 'callId is required'),
  technicianId: z.string().min(1, 'Technician ID is required'),
  entregaFirma: z.string().min(1, 'Signature is required'),
  entregaEmail: z.string().email('Invalid email'),
})
