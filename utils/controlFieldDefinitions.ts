import { z } from 'zod'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FieldDefinition {
  name: string
  label: string
  type: 'text' | 'radio' | 'file'
  step: 1 | 2
  required: boolean
  readonly: boolean
  help?: string
  options?: { label: string; value: string }[]
}

// ─── Field Definitions ────────────────────────────────────────────────────────

export const allFields: FieldDefinition[] = [
  // Step 1 — Identificación (7 read-only fields from SAP call)
  { name: 'callID', label: 'Llamada ID', type: 'text', step: 1, required: true, readonly: true, help: 'SAP call ID (read-only)' },
  { name: 'custmrName', label: 'Nombre Cliente', type: 'text', step: 1, required: true, readonly: true },
  { name: 'Vehiculo', label: 'Vehículo', type: 'text', step: 1, required: true, readonly: true },
  { name: 'U_PATENTE', label: 'Patente', type: 'text', step: 1, required: true, readonly: true },
  { name: 'TipoServicio', label: 'Tipo de Servicio', type: 'text', step: 1, required: true, readonly: true },
  { name: 'U_TIPOVIDRIO', label: 'Tipo de Vidrio', type: 'text', step: 1, required: true, readonly: true },
  { name: 'Aseguradora', label: 'Aseguradora', type: 'text', step: 1, required: true, readonly: true },

  // Step 2 — Checks QA (9 binary checks + ADAS + photo)
  {
    name: 'inputControl01',
    label: 'Control 01',
    type: 'radio',
    step: 2,
    required: true,
    readonly: false,
    options: [{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }],
  },
  {
    name: 'inputControl02',
    label: 'Control 02',
    type: 'radio',
    step: 2,
    required: true,
    readonly: false,
    options: [{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }],
  },
  {
    name: 'inputControl03',
    label: 'Control 03',
    type: 'radio',
    step: 2,
    required: true,
    readonly: false,
    options: [{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }],
  },
  {
    name: 'inputControl04',
    label: 'Control 04',
    type: 'radio',
    step: 2,
    required: true,
    readonly: false,
    options: [{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }],
  },
  {
    name: 'inputControl05',
    label: 'Control 05',
    type: 'radio',
    step: 2,
    required: true,
    readonly: false,
    options: [{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }],
  },
  {
    name: 'inputControl06',
    label: 'Control 06',
    type: 'radio',
    step: 2,
    required: true,
    readonly: false,
    options: [{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }],
  },
  {
    name: 'inputControl07',
    label: 'Control 07',
    type: 'radio',
    step: 2,
    required: true,
    readonly: false,
    options: [{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }],
  },
  {
    name: 'inputControl08',
    label: 'Control 08',
    type: 'radio',
    step: 2,
    required: true,
    readonly: false,
    options: [{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }],
  },
  {
    name: 'inputControl09',
    label: 'Control 09',
    type: 'radio',
    step: 2,
    required: true,
    readonly: false,
    options: [{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }],
  },
  {
    name: 'inputControl10',
    label: 'ADAS',
    type: 'radio',
    step: 2,
    required: true,
    readonly: false,
    help: 'ADAS check (3-state)',
    options: [
      { label: 'Sí', value: 'si' },
      { label: 'N/A', value: 'n-a' },
      { label: 'No', value: 'no' },
    ],
  },
  { name: 'FotoTablero', label: 'Foto Tablero', type: 'file', step: 2, required: true, readonly: false },
]

// ─── Zod Schemas ──────────────────────────────────────────────────────────────

const binaryCheckEnum = z.enum(['check', 'ninguno'])
const adasEnum = z.enum(['si', 'n-a', 'no'])

export const step1Schema = z.object({
  callID: z.string().min(1),
  custmrName: z.string().min(1),
  Vehiculo: z.string().min(1),
  U_PATENTE: z.string().min(1),
  TipoServicio: z.string().min(1),
  U_TIPOVIDRIO: z.string().min(1),
  Aseguradora: z.string().min(1),
})

export const step2Schema = z.object({
  inputControl01: binaryCheckEnum,
  inputControl02: binaryCheckEnum,
  inputControl03: binaryCheckEnum,
  inputControl04: binaryCheckEnum,
  inputControl05: binaryCheckEnum,
  inputControl06: binaryCheckEnum,
  inputControl07: binaryCheckEnum,
  inputControl08: binaryCheckEnum,
  inputControl09: binaryCheckEnum,
  inputControl10: adasEnum,
  FotoTablero: z.instanceof(File).optional(),
})

export const fieldSchema = step1Schema.merge(step2Schema)

export const stepSchemas: Record<number, z.ZodTypeAny> = {
  1: step1Schema,
  2: step2Schema,
}

export type ControlFormData = z.infer<typeof fieldSchema>
