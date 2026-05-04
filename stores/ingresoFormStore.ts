import { defineStore } from 'pinia'
import { reactive, ref, computed } from 'vue'

export interface IngresoForm {
  // Step 1 — Identificación (13 read-only fields from SAP)
  docEntry: string
  docStatus: string
  docDate: string
  cardCode: string
  cardName: string
  itemCode: string
  itemName: string
  serialNumber: string
  km: string
  color: string
  year: string
  placa: string
  vin: string

  // Step 2 — Tablero
  tableroCondicion: number
  tableroLimpieza: number
  tablerodanos: number
  tableroFoto: File | null

  // Step 3 — Accesorios (tri-state per accessory)
  accesorios: Record<string, 'si' | 'ninguno' | 'no' | null>
  accesorioComentarios: Record<string, string>

  // Step 4 — Inspección Exterior
  inspeccionChecks: Record<string, boolean>
  carroceriaDiagrama: Blob | null
  parabrisasDiagrama: Blob | null
  inspeccionFotos: File[]

  // Step 5 — Aceptación
  aceptacionEmail: string
  aceptacionNombre: string
  aceptacionComentario: string
  firma: Blob | null
}

const defaultFormValues = (): IngresoForm => ({
  // Step 1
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

  // Step 2
  tableroCondicion: 0,
  tableroLimpieza: 0,
  tablerodanos: 0,
  tableroFoto: null,

  // Step 3
  accesorios: {},
  accesorioComentarios: {},

  // Step 4
  inspeccionChecks: {},
  carroceriaDiagrama: null,
  parabrisasDiagrama: null,
  inspeccionFotos: [],

  // Step 5
  aceptacionEmail: '',
  aceptacionNombre: '',
  aceptacionComentario: '',
  firma: null,
})

/**
 * Set a value at a dot-notation path on an object.
 * E.g. setPath(obj, 'accesorioComentarios.rueda_repuesto', 'value')
 */
function setPath(obj: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split('.')
  let current = obj
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]
    if (current[part] == null || typeof current[part] !== 'object') {
      current[part] = {}
    }
    current = current[part] as Record<string, unknown>
  }
  current[parts[parts.length - 1]] = value
}

export const useIngresoFormStore = defineStore('ingresoForm', () => {
  // ─── State ────────────────────────────────────────────────────────────────
  const form = reactive<IngresoForm>(defaultFormValues())
  const validationErrors = reactive<Record<string, string>>({})
  const touchedFields = reactive(new Set<string>())
  const currentStep = ref(0)
  const stepErrors = reactive<Record<number, boolean>>({})
  const isDirty = ref(false)
  const autoSaveError = ref<string | null>(null)
  const autoSaveInProgress = ref(false)
  const draftTimestamp = ref<Date | null>(null)

  // ─── Getters ──────────────────────────────────────────────────────────────
  const formValues = computed(() => ({ ...form }))

  function canProceedToStep(index: number): boolean {
    if (index === 0) return true
    for (let i = 0; i < index; i++) {
      if (stepErrors[i] === true) return false
    }
    return true
  }

  // ─── Actions ──────────────────────────────────────────────────────────────
  function setField(path: string, value: unknown): void {
    setPath(form as unknown as Record<string, unknown>, path, value)
    touchedFields.add(path.split('.')[0])
    isDirty.value = true
  }

  function setValidationError(fieldName: string, message: string): void {
    validationErrors[fieldName] = message
  }

  function clearValidationError(fieldName: string): void {
    delete validationErrors[fieldName]
  }

  function setAutoSaveError(message: string): void {
    autoSaveError.value = message
  }

  function clearAutoSaveError(): void {
    autoSaveError.value = null
  }

  function resetForm(): void {
    const defaults = defaultFormValues()
    Object.assign(form, defaults)
    Object.keys(validationErrors).forEach((k) => delete validationErrors[k])
    touchedFields.clear()
    isDirty.value = false
    currentStep.value = 0
    Object.keys(stepErrors).forEach((k) => delete stepErrors[Number(k)])
    autoSaveError.value = null
  }

  return {
    // State
    form,
    validationErrors,
    touchedFields,
    currentStep,
    stepErrors,
    isDirty,
    autoSaveError,
    autoSaveInProgress,
    draftTimestamp,
    // Getters
    formValues,
    canProceedToStep,
    // Actions
    setField,
    setValidationError,
    clearValidationError,
    setAutoSaveError,
    clearAutoSaveError,
    resetForm,
  }
})
