import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'
import { entregaSchema } from '../utils/entregaFieldDefinitions'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EntregaFormData {
  callID: string | null
  custmrName: string | null
  Vehiculo: string | null
  U_PATENTE: string | null
  U_NSINIESTRO: string | null
  Aseguradora: string | null
  NombreRecepcion: string | null
  RutRecepcion: string | null
  EmailRecepcion: string | null
  inputVidrio01: 'co' | 'cc' | 're' | null
  inputClienteNoDisponible01: boolean
  canvasFirma: string | null
  FotoEntrega: File | null
}

export interface DraftState {
  draftId: string | null
  savedAt: string | null
}

const defaultFormData = (): EntregaFormData => ({
  callID: null,
  custmrName: null,
  Vehiculo: null,
  U_PATENTE: null,
  U_NSINIESTRO: null,
  Aseguradora: null,
  NombreRecepcion: null,
  RutRecepcion: null,
  EmailRecepcion: null,
  inputVidrio01: null,
  inputClienteNoDisponible01: false,
  canvasFirma: null,
  FotoEntrega: null,
})

export const useEntregaFormStore = defineStore('entregaForm', () => {
  // ─── State ────────────────────────────────────────────────────────────────
  const formData = reactive<EntregaFormData>(defaultFormData())
  const draftState = reactive<DraftState>({ draftId: null, savedAt: null })
  const errors = reactive<Record<string, string>>({})
  const currentStep = ref(0)
  const isSubmitting = ref(false)
  const lastSaveTime = ref<string | null>(null)

  // ─── Actions ──────────────────────────────────────────────────────────────
  function setField(key: keyof EntregaFormData, value: unknown): void {
    ;(formData as Record<string, unknown>)[key] = value
  }

  function validateStep(_index: number): boolean {
    // Clear existing errors
    Object.keys(errors).forEach((k) => delete errors[k])

    const payload = {
      callID: formData.callID ?? '',
      custmrName: formData.custmrName ?? '',
      Vehiculo: formData.Vehiculo ?? '',
      U_PATENTE: formData.U_PATENTE ?? '',
      U_NSINIESTRO: formData.U_NSINIESTRO,
      Aseguradora: formData.Aseguradora,
      NombreRecepcion: formData.NombreRecepcion ?? '',
      RutRecepcion: formData.RutRecepcion ?? '',
      EmailRecepcion: formData.EmailRecepcion,
      inputVidrio01: formData.inputVidrio01,
      inputClienteNoDisponible01: formData.inputClienteNoDisponible01,
      canvasFirma: formData.canvasFirma,
      FotoEntrega: formData.FotoEntrega,
    }

    const result = entregaSchema.safeParse(payload)

    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0] as string
        if (field) errors[field] = issue.message
      }
      return false
    }
    return true
  }

  function loadDraft(data: { formData: Partial<EntregaFormData>; draftId: string; savedAt: string }): void {
    Object.assign(formData, data.formData)
    draftState.draftId = data.draftId
    draftState.savedAt = data.savedAt
  }

  function saveDraft(): void {
    const key = `draft:entrega:${formData.callID ?? 'default'}`
    const snapshot: Partial<EntregaFormData> = { ...formData }
    // File objects can't be serialized — skip
    delete snapshot.FotoEntrega
    localStorage.setItem(key, JSON.stringify(snapshot))
    lastSaveTime.value = new Date().toISOString()
  }

  function loadDraftFromLocalStorage(callID: string): void {
    const key = `draft:entrega:${callID}`
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<EntregaFormData>
      Object.assign(formData, parsed)
    }
  }

  function clearDraft(): void {
    Object.assign(formData, defaultFormData())
    draftState.draftId = null
    draftState.savedAt = null
    Object.keys(errors).forEach((k) => delete errors[k])
    currentStep.value = 0
  }

  return {
    formData,
    draftState,
    errors,
    currentStep,
    isSubmitting,
    lastSaveTime,
    setField,
    validateStep,
    loadDraft,
    saveDraft,
    loadDraftFromLocalStorage,
    clearDraft,
  }
})
