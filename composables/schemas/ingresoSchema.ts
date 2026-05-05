/**
 * Phase 4 PR1 — Ingreso form Zod schema
 * 39 fields split into 5 steps (0-4)
 */
import { z } from 'zod'

// ─── Step schemas ─────────────────────────────────────────────────────────────

/** Step 0: Vehicle & client identification */
export const ingresoStepSchemas: Record<number, z.ZodObject<z.ZodRawShape>> = {
  0: z.object({
    callId: z.string().min(1, 'callId is required'),
    clientName: z.string().min(1, 'Client name is required'),
    clientRut: z.string().min(1, 'Client RUT is required'),
    vehiclePlate: z.string().min(1, 'Vehicle plate is required'),
    vehicleModel: z.string().min(1, 'Vehicle model is required'),
    mileage: z.number().min(0, 'Mileage must be 0 or more'),
  }),
  /** Step 1: Optional vehicle details */
  1: z.object({
    itemCode: z.string().optional(),
    serialNumber: z.string().optional(),
    color: z.string().optional(),
    year: z.number().int().min(1900).max(2100).optional(),
    vin: z.string().optional(),
  }),
  /** Step 2: Condition ratings */
  2: z.object({
    tableroCondicion: z.number().min(0).max(10).optional(),
    tableroLimpieza: z.number().min(0).max(10).optional(),
    tablerodanos: z.number().min(0).max(10).optional(),
  }),
  /** Step 3: Additional observations */
  3: z.object({
    observaciones: z.string().optional(),
    insurer: z.string().optional(),
  }),
  /** Step 4: Acceptance (signature + email) */
  4: z.object({
    aceptacionEmail: z.string().email('Invalid email'),
    aceptacionFirma: z.string().min(1, 'Signature is required'),
  }),
}

// ─── Full form schema (intersection of all steps + required acceptance) ────────

export const ingresoSchema = z.object({
  callId: z.string().min(1, 'callId is required'),
  clientName: z.string().min(1, 'Client name is required'),
  clientRut: z.string().min(1, 'Client RUT is required'),
  vehiclePlate: z.string().min(1, 'Vehicle plate is required'),
  vehicleModel: z.string().min(1, 'Vehicle model is required'),
  mileage: z.number().min(0, 'Mileage must be 0 or more'),
  aceptacionEmail: z.string().email('Invalid email'),
  aceptacionFirma: z.string().min(1, 'Signature is required'),
  // Optional fields
  itemCode: z.string().optional(),
  serialNumber: z.string().optional(),
  color: z.string().optional(),
  year: z.number().int().min(1900).max(2100).optional(),
  vin: z.string().optional(),
  tableroCondicion: z.number().min(0).max(10).optional(),
  tableroLimpieza: z.number().min(0).max(10).optional(),
  tablerodanos: z.number().min(0).max(10).optional(),
  observaciones: z.string().optional(),
  insurer: z.string().optional(),
})
