import { z } from 'zod'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FieldDefinition {
  name: string
  label: string
  type: 'text' | 'radio' | 'checkbox' | 'canvas' | 'file'
  required: boolean
  readonly: boolean
  help?: string
  options?: { label: string; value: string }[]
}

// ─── Field Definitions ────────────────────────────────────────────────────────

export const allFields: FieldDefinition[] = [
  // Read-only header fields (pre-populated from SAP call)
  { name: 'callID', label: 'Llamada ID', type: 'text', required: true, readonly: true, help: 'SAP call ID (read-only)' },
  { name: 'custmrName', label: 'Nombre Cliente', type: 'text', required: true, readonly: true },
  { name: 'Vehiculo', label: 'Vehículo', type: 'text', required: true, readonly: true },
  { name: 'U_PATENTE', label: 'Patente', type: 'text', required: true, readonly: true },
  { name: 'U_NSINIESTRO', label: 'N° Siniestro', type: 'text', required: false, readonly: true },
  { name: 'Aseguradora', label: 'Aseguradora', type: 'text', required: false, readonly: true },

  // Editable fields
  { name: 'NombreRecepcion', label: 'Nombre Recepción', type: 'text', required: true, readonly: false },
  { name: 'RutRecepcion', label: 'RUT Recepción', type: 'text', required: true, readonly: false, help: 'Formato: 12.345.678-9' },
  { name: 'EmailRecepcion', label: 'Email Recepción', type: 'text', required: false, readonly: false },
  {
    name: 'inputVidrio01',
    label: 'Estado Vidrio',
    type: 'radio',
    required: true,
    readonly: false,
    options: [
      { label: 'Colocado', value: 'co' },
      { label: 'Con Clip', value: 'cc' },
      { label: 'Reparado', value: 're' },
    ],
  },
  {
    name: 'inputClienteNoDisponible01',
    label: 'Cliente No Disponible',
    type: 'checkbox',
    required: false,
    readonly: false,
    help: 'Marcar si el cliente no está presente para firmar',
  },
  { name: 'canvasFirma', label: 'Firma Cliente', type: 'canvas', required: false, readonly: false, help: 'Requerida si cliente disponible' },
  { name: 'FotoEntrega', label: 'Foto Entrega', type: 'file', required: false, readonly: false },
]

// ─── Zod Schemas ──────────────────────────────────────────────────────────────

const rutValidator = z
  .string()
  .refine((val) => /^\d{1,2}\.\d{3}\.\d{3}-[\dKk]$/.test(val), 'RUT inválido — formato esperado: 12.345.678-9')

const vidrioEnum = z.enum(['co', 'cc', 're'])

export const fieldSchema = z.object({
  callID: z.string().min(1),
  custmrName: z.string().min(1),
  Vehiculo: z.string().min(1),
  U_PATENTE: z.string().min(1),
  U_NSINIESTRO: z.string().optional().nullable(),
  Aseguradora: z.string().optional().nullable(),
  NombreRecepcion: z.string().min(1, 'NombreRecepcion es requerido'),
  RutRecepcion: rutValidator,
  EmailRecepcion: z.string().email().optional().or(z.literal('')).nullable(),
  inputVidrio01: vidrioEnum,
  inputClienteNoDisponible01: z.boolean(),
  canvasFirma: z.string().nullable().optional(),
  FotoEntrega: z.any().optional().nullable(),
})

export const entregaSchema = fieldSchema.superRefine((data, ctx) => {
  if (!data.inputClienteNoDisponible01 && !data.canvasFirma) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Firma requerida cuando el cliente está disponible',
      path: ['canvasFirma'],
    })
  }
})

export type EntregaFormData = z.infer<typeof fieldSchema>
