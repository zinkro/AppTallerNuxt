import { z } from 'zod'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FieldDefinition {
  name: string
  label: string
  type: 'text' | 'checkbox'
  required: boolean
  readonly: boolean
  help?: string
}

// ─── Field Definitions ────────────────────────────────────────────────────────

export const allFields: FieldDefinition[] = [
  // Read-only header fields (pre-populated from prior form steps)
  { name: 'callID', label: 'Llamada ID', type: 'text', required: true, readonly: true },
  { name: 'custmrName', label: 'Nombre Cliente', type: 'text', required: true, readonly: true },
  { name: 'Vehiculo', label: 'Vehículo', type: 'text', required: true, readonly: true },
  { name: 'U_PATENTE', label: 'Patente', type: 'text', required: true, readonly: true },
  { name: 'FechaHoraCierre', label: 'Fecha/Hora Cierre', type: 'text', required: true, readonly: true },
  { name: 'EstadoVidrio', label: 'Estado Vidrio', type: 'text', required: true, readonly: true },
  { name: 'Tecnico', label: 'Técnico', type: 'text', required: true, readonly: true },

  // Editable fields
  { name: 'NotasCierre', label: 'Notas de Cierre', type: 'text', required: false, readonly: false, help: 'Observaciones opcionales (máx. 500 caracteres)' },
  { name: 'confirmacionCierre', label: 'Confirmo el cierre de la solicitud', type: 'checkbox', required: true, readonly: false },
]

// ─── Zod Schema ───────────────────────────────────────────────────────────────

export const fieldSchema = z.object({
  callID: z.string().min(1),
  custmrName: z.string().min(1),
  Vehiculo: z.string().min(1),
  U_PATENTE: z.string().min(1),
  FechaHoraCierre: z.string().min(1),
  EstadoVidrio: z.string().min(1),
  Tecnico: z.string().min(1),
  NotasCierre: z.string().max(500).optional().nullable(),
  confirmacionCierre: z.boolean().refine((val) => val === true, {
    message: 'Debe confirmar el cierre de la solicitud',
  }),
})

export const cierreSchema = fieldSchema

export type CierreFormData = z.infer<typeof fieldSchema>
