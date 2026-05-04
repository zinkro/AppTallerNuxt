import { z } from 'zod'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FieldDefinition {
  name: string
  label: string
  type: 'text' | 'number' | 'range' | 'email' | 'radio' | 'checkbox' | 'file' | 'canvas' | 'textarea'
  step: 1 | 2 | 3 | 4 | 5
  required: boolean
  readonly: boolean
  help?: string
  min?: number
  max?: number
  options?: { label: string; value: string }[]
}

// ─── Field Definitions ────────────────────────────────────────────────────────

export const fieldDefinitions: FieldDefinition[] = [
  // Step 1 — Identificación (13 read-only fields from SAP)
  { name: 'docEntry', label: 'N° Documento', type: 'text', step: 1, required: false, readonly: true },
  { name: 'docStatus', label: 'Estado', type: 'text', step: 1, required: false, readonly: true },
  { name: 'docDate', label: 'Fecha', type: 'text', step: 1, required: false, readonly: true },
  { name: 'cardCode', label: 'Código Cliente', type: 'text', step: 1, required: false, readonly: true },
  { name: 'cardName', label: 'Nombre Cliente', type: 'text', step: 1, required: false, readonly: true },
  { name: 'itemCode', label: 'Código Artículo', type: 'text', step: 1, required: false, readonly: true },
  { name: 'itemName', label: 'Descripción Artículo', type: 'text', step: 1, required: false, readonly: true },
  { name: 'serialNumber', label: 'N° Serie', type: 'text', step: 1, required: false, readonly: true },
  { name: 'km', label: 'Kilómetros', type: 'text', step: 1, required: false, readonly: true },
  { name: 'color', label: 'Color', type: 'text', step: 1, required: false, readonly: true },
  { name: 'year', label: 'Año', type: 'text', step: 1, required: false, readonly: true },
  { name: 'placa', label: 'Placa', type: 'text', step: 1, required: false, readonly: true },
  { name: 'vin', label: 'VIN', type: 'text', step: 1, required: false, readonly: true },

  // Step 2 — Tablero
  {
    name: 'tableroCondicion',
    label: 'Condición',
    type: 'range',
    step: 2,
    required: true,
    readonly: false,
    min: 0,
    max: 10,
  },
  {
    name: 'tableroLimpieza',
    label: 'Limpieza',
    type: 'range',
    step: 2,
    required: true,
    readonly: false,
    min: 0,
    max: 10,
  },
  {
    name: 'tablerodanos',
    label: 'Daños',
    type: 'range',
    step: 2,
    required: true,
    readonly: false,
    min: 0,
    max: 10,
  },
  { name: 'tableroFoto', label: 'Foto Tablero', type: 'file', step: 2, required: true, readonly: false },

  // Step 3 — Accesorios (representative fields — rendered dynamically from record)
  {
    name: 'accesorios.rueda_repuesto',
    label: 'Rueda de Repuesto',
    type: 'radio',
    step: 3,
    required: true,
    readonly: false,
    options: [
      { label: 'Sí', value: 'si' },
      { label: 'Ninguno', value: 'ninguno' },
      { label: 'No', value: 'no' },
    ],
  },
  {
    name: 'accesorios.gato',
    label: 'Gato',
    type: 'radio',
    step: 3,
    required: true,
    readonly: false,
    options: [
      { label: 'Sí', value: 'si' },
      { label: 'Ninguno', value: 'ninguno' },
      { label: 'No', value: 'no' },
    ],
  },
  {
    name: 'accesorios.kit_herramientas',
    label: 'Kit de Herramientas',
    type: 'radio',
    step: 3,
    required: true,
    readonly: false,
    options: [
      { label: 'Sí', value: 'si' },
      { label: 'Ninguno', value: 'ninguno' },
      { label: 'No', value: 'no' },
    ],
  },
  {
    name: 'accesorios.extintor',
    label: 'Extintor',
    type: 'radio',
    step: 3,
    required: true,
    readonly: false,
    options: [
      { label: 'Sí', value: 'si' },
      { label: 'Ninguno', value: 'ninguno' },
      { label: 'No', value: 'no' },
    ],
  },
  {
    name: 'accesorios.triangulos',
    label: 'Triángulos',
    type: 'radio',
    step: 3,
    required: true,
    readonly: false,
    options: [
      { label: 'Sí', value: 'si' },
      { label: 'Ninguno', value: 'ninguno' },
      { label: 'No', value: 'no' },
    ],
  },

  // Step 4 — Inspección Exterior
  { name: 'carroceriaDiagrama', label: 'Diagrama Carrocería', type: 'canvas', step: 4, required: true, readonly: false },
  { name: 'parabrisasDiagrama', label: 'Diagrama Parabrisas', type: 'canvas', step: 4, required: true, readonly: false },
  { name: 'inspeccionFotos', label: 'Fotos Inspección', type: 'file', step: 4, required: false, readonly: false },

  // Step 5 — Aceptación
  { name: 'aceptacionEmail', label: 'Email', type: 'email', step: 5, required: true, readonly: false },
  { name: 'aceptacionNombre', label: 'Nombre', type: 'text', step: 5, required: true, readonly: false },
  { name: 'aceptacionComentario', label: 'Comentario', type: 'textarea', step: 5, required: false, readonly: false },
  { name: 'firma', label: 'Firma', type: 'canvas', step: 5, required: true, readonly: false },
]

// ─── Zod Schemas ──────────────────────────────────────────────────────────────

const triStateEnum = z.enum(['si', 'ninguno', 'no'])

export const ingresoFormSchema = z.object({
  // Step 1 — read-only strings
  docEntry: z.string(),
  docStatus: z.string(),
  docDate: z.string(),
  cardCode: z.string(),
  cardName: z.string(),
  itemCode: z.string(),
  itemName: z.string(),
  serialNumber: z.string(),
  km: z.string(),
  color: z.string(),
  year: z.string(),
  placa: z.string(),
  vin: z.string(),

  // Step 2 — tablero ranges 0–10
  tableroCondicion: z.number().min(0).max(10),
  tableroLimpieza: z.number().min(0).max(10),
  tablerodanos: z.number().min(0).max(10),
  tableroFoto: z.any().nullable(),

  // Step 3 — accesorios
  accesorios: z.record(triStateEnum.nullable()),
  accesorioComentarios: z.record(z.string()),

  // Step 4 — inspección
  inspeccionChecks: z.record(z.boolean()),
  carroceriaDiagrama: z.any().nullable(),
  parabrisasDiagrama: z.any().nullable(),
  inspeccionFotos: z.array(z.any()),

  // Step 5 — aceptación
  aceptacionEmail: z.string().email(),
  aceptacionNombre: z.string(),
  aceptacionComentario: z.string(),
  firma: z.any().nullable(),
})

export type IngresoFormData = z.infer<typeof ingresoFormSchema>

// ─── Step Schemas ─────────────────────────────────────────────────────────────

export const stepSchemas: Record<number, z.ZodTypeAny> = {
  1: z.object({
    docEntry: z.string(),
    docStatus: z.string(),
    docDate: z.string(),
    cardCode: z.string(),
    cardName: z.string(),
    itemCode: z.string(),
    itemName: z.string(),
    serialNumber: z.string(),
    km: z.string(),
    color: z.string(),
    year: z.string(),
    placa: z.string(),
    vin: z.string(),
  }),
  2: z.object({
    tableroCondicion: z.number().min(0).max(10),
    tableroLimpieza: z.number().min(0).max(10),
    tablerodanos: z.number().min(0).max(10),
  }),
  3: z.object({
    accesorios: z.record(triStateEnum.nullable()),
    accesorioComentarios: z.record(z.string()),
  }),
  4: z.object({
    inspeccionChecks: z.record(z.boolean()),
    carroceriaDiagrama: z.any().nullable(),
    parabrisasDiagrama: z.any().nullable(),
    inspeccionFotos: z.array(z.any()),
  }),
  5: z.object({
    aceptacionEmail: z.string().email(),
    aceptacionNombre: z.string(),
    aceptacionComentario: z.string(),
  }),
}

// ─── Default Form Values ──────────────────────────────────────────────────────

export const defaultFormValues: IngresoFormData = {
  docEntry: '',
  docStatus: '',
  docDate: '',
  cardCode: '',
  cardName: '',
  itemCode: '',
  itemName: '',
  serialNumber: '',
  km: '',
  color: '',
  year: '',
  placa: '',
  vin: '',
  tableroCondicion: 0,
  tableroLimpieza: 0,
  tablerodanos: 0,
  tableroFoto: null,
  accesorios: {},
  accesorioComentarios: {},
  inspeccionChecks: {},
  carroceriaDiagrama: null,
  parabrisasDiagrama: null,
  inspeccionFotos: [],
  aceptacionEmail: '',
  aceptacionNombre: '',
  aceptacionComentario: '',
  firma: null,
}
