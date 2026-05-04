import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'
import { cierreSchema } from '../utils/cierreFieldDefinitions'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CierreFormData {
  callID: string | null
  custmrName: string | null
  Vehiculo: string | null
  U_PATENTE: string | null
  FechaHoraCierre: string | null
  EstadoVidrio: string | null
  Tecnico: string | null
  NotasCierre: string | null
  confirmacionCierre: boolean
}

export interface DraftState {
  draftId: string | null
  savedAt: string | null
}

const defaultFormData = (): CierreFormData => ({
  callID: null,
  custmrName: null,
  Vehiculo: null,
  U_PATENTE: null,
  FechaHoraCierre: null,
  EstadoVidrio: null,
  Tecnico: null,
  NotasCierre: null,
  confirmacionCierre: false,
})

export const useCierreFormStore = defineStore('cierreForm', () => {
  // ─── State ────────────────────────────────────────────────────────────────
  const formData = reactive<CierreFormData>(defaultFormData())
  const draftState = reactive<DraftState>({ draftId: null, savedAt: null })
  const errors = reactive<Record<string, string>>({})
  const currentStep = ref(0)
  const isSubmitting = ref(false)
  const lastSaveTime = ref<string | null>(null)

  // ─── Actions ──────────────────────────────────────────────────────────────
  function setField(key: keyof CierreFormData, value: unknown): void {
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
      FechaHoraCierre: formData.FechaHoraCierre ?? '',
      EstadoVidrio: formData.EstadoVidrio ?? '',
      Tecnico: formData.Tecnico ?? '',
      NotasCierre: formData.NotasCierre,
      confirmacionCierre: formData.confirmacionCierre,
    }

    const result = cierreSchema.safeParse(payload)

    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0] as string
        if (field) errors[field] = issue.message
      }
      return false
    }
    return true
  }

  function loadDraft(data: { formData: Partial<CierreFormData>; draftId: string; savedAt: string }): void {
    Object.assign(formData, data.formData)
    draftState.draftId = data.draftId
    draftState.savedAt = data.savedAt
  }

  function saveDraft(): void {
    const key = `draft:cierre:${formData.callID ?? 'default'}`
    const snapshot: Partial<CierreFormData> = {
      callID: formData.callID,
      custmrName: formData.custmrName,
      Vehiculo: formData.Vehiculo,
      U_PATENTE: formData.U_PATENTE,
      FechaHoraCierre: formData.FechaHoraCierre,
      EstadoVidrio: formData.EstadoVidrio,
      Tecnico: formData.Tecnico,
      NotasCierre: formData.NotasCierre,
      confirmacionCierre: formData.confirmacionCierre,
    }
    localStorage.setItem(key, JSON.stringify(snapshot))
    lastSaveTime.value = new Date().toISOString()
  }

  function loadDraftFromLocalStorage(callID: string): void {
    const key = `draft:cierre:${callID}`
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CierreFormData>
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
