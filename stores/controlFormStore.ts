import { defineStore } from 'pinia'
import { reactive, ref, computed } from 'vue'
import { step1Schema, step2Schema } from '../utils/controlFieldDefinitions'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ControlFormData {
  // Step 1 — Identificación (read-only, pre-populated from SAP call)
  callID: string | null
  custmrName: string | null
  Vehiculo: string | null
  U_PATENTE: string | null
  TipoServicio: string | null
  U_TIPOVIDRIO: string | null
  Aseguradora: string | null
  // Step 2 — QA Checks
  inputControl01: 'check' | 'ninguno' | null
  inputControl02: 'check' | 'ninguno' | null
  inputControl03: 'check' | 'ninguno' | null
  inputControl04: 'check' | 'ninguno' | null
  inputControl05: 'check' | 'ninguno' | null
  inputControl06: 'check' | 'ninguno' | null
  inputControl07: 'check' | 'ninguno' | null
  inputControl08: 'check' | 'ninguno' | null
  inputControl09: 'check' | 'ninguno' | null
  inputControl10: 'si' | 'n-a' | 'no' | null
  FotoTablero: File | null
}

export interface DraftState {
  draftId: string | null
  savedAt: string | null
}

const defaultFormData = (): ControlFormData => ({
  callID: null,
  custmrName: null,
  Vehiculo: null,
  U_PATENTE: null,
  TipoServicio: null,
  U_TIPOVIDRIO: null,
  Aseguradora: null,
  inputControl01: null,
  inputControl02: null,
  inputControl03: null,
  inputControl04: null,
  inputControl05: null,
  inputControl06: null,
  inputControl07: null,
  inputControl08: null,
  inputControl09: null,
  inputControl10: null,
  FotoTablero: null,
})

export const useControlFormStore = defineStore('controlForm', () => {
  // ─── State ────────────────────────────────────────────────────────────────
  const formData = reactive<ControlFormData>(defaultFormData())
  const draftState = reactive<DraftState>({ draftId: null, savedAt: null })
  const errors = reactive<Record<string, string>>({})
  const currentStep = ref(0)
  const isSubmitting = ref(false)
  const lastSaveTime = ref<string | null>(null)
  const _isDirty = ref(false)
  const _isLoading = ref(false)

  // ─── Getters ──────────────────────────────────────────────────────────────
  const isDirty = computed(() => _isDirty.value)
  const isLoading = computed(() => _isLoading.value)

  function canProceedToStep(stepIndex: number): boolean {
    if (stepIndex === 0) return true
    // Check if there are any errors from previous steps' validation
    const hasErrors = Object.keys(errors).length > 0
    return !hasErrors
  }

  function stepErrors(stepIndex: number): Record<string, string> {
    // Return errors relevant to the step
    const step1Fields = ['callID', 'custmrName', 'Vehiculo', 'U_PATENTE', 'TipoServicio', 'U_TIPOVIDRIO', 'Aseguradora']
    const step2Fields = ['inputControl01', 'inputControl02', 'inputControl03', 'inputControl04', 'inputControl05',
      'inputControl06', 'inputControl07', 'inputControl08', 'inputControl09', 'inputControl10', 'FotoTablero']
    const fields = stepIndex === 0 ? step1Fields : step2Fields
    const result: Record<string, string> = {}
    for (const f of fields) {
      if (errors[f]) result[f] = errors[f]
    }
    return result
  }

  // ─── Actions ──────────────────────────────────────────────────────────────
  function setField(key: keyof ControlFormData, value: unknown): void {
    ;(formData as Record<string, unknown>)[key] = value
    _isDirty.value = true
  }

  function setStep(step: 0 | 1): void {
    currentStep.value = step
  }

  function validateStep(index: number): boolean {
    // Clear existing errors for this step's fields
    const step1Fields = ['callID', 'custmrName', 'Vehiculo', 'U_PATENTE', 'TipoServicio', 'U_TIPOVIDRIO', 'Aseguradora']
    const step2Fields = ['inputControl01', 'inputControl02', 'inputControl03', 'inputControl04', 'inputControl05',
      'inputControl06', 'inputControl07', 'inputControl08', 'inputControl09', 'inputControl10', 'FotoTablero']
    const fields = index === 0 ? step1Fields : step2Fields
    for (const f of fields) delete errors[f]

    const schema = index === 0 ? step1Schema : step2Schema
    const payload = Object.fromEntries(fields.map((f) => [f, (formData as Record<string, unknown>)[f]]))
    const result = schema.safeParse(payload)

    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0] as string
        errors[field] = issue.message
      }
      return false
    }
    return true
  }

  function loadDraft(data: { formData: Partial<ControlFormData>; draftId: string; savedAt: string }): void {
    Object.assign(formData, data.formData)
    draftState.draftId = data.draftId
    draftState.savedAt = data.savedAt
  }

  function clearDraft(): void {
    Object.assign(formData, defaultFormData())
    draftState.draftId = null
    draftState.savedAt = null
    Object.keys(errors).forEach((k) => delete errors[k])
    _isDirty.value = false
    currentStep.value = 0
  }

  async function submitForm(payload: unknown): Promise<void> {
    isSubmitting.value = true
    try {
      // Phase 3: real submission
      void payload
    } finally {
      isSubmitting.value = false
    }
  }

  function startAutoSave(): void {
    _isLoading.value = true
  }

  function finishAutoSave(timestamp?: string): void {
    _isLoading.value = false
    if (timestamp) lastSaveTime.value = timestamp
  }

  return {
    // State
    formData,
    draftState,
    errors,
    currentStep,
    isSubmitting,
    lastSaveTime,
    // Getters
    isDirty,
    isLoading,
    canProceedToStep,
    stepErrors,
    // Actions
    setField,
    setStep,
    validateStep,
    loadDraft,
    clearDraft,
    submitForm,
    startAutoSave,
    finishAutoSave,
  }
})
