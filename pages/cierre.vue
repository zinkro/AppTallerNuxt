<template>
  <div class="cierre-page">
    <h1>Cierre de Solicitud</h1>

    <FormContainer
      :steps="steps"
      :can-proceed="canProceedToStep"
      :is-submitting="isSubmitting"
      @submit="handleSubmit"
    >
      <!-- Step 0: Formulario Cierre -->
      <template #step-0>
        <div class="form-step">
          <!-- Read-only summary fields -->
          <FormFieldText
            v-for="field in readonlyFields"
            :key="field.name"
            :label="field.label"
            :model-value="String(store.formData[field.name as keyof typeof store.formData] ?? '')"
            :readonly="true"
            @update:model-value="() => {}"
          />

          <!-- NotasCierre (optional textarea) -->
          <div class="form-field">
            <label>{{ notasCierreField.label }}</label>
            <textarea
              :value="store.formData.NotasCierre ?? ''"
              :placeholder="notasCierreField.help"
              rows="4"
              @input="handleNotasInput"
            />
          </div>

          <!-- confirmacionCierre checkbox -->
          <div class="form-field">
            <label>
              <input
                type="checkbox"
                :checked="store.formData.confirmacionCierre"
                data-testid="checkbox-confirmacion"
                @change="store.setField('confirmacionCierre', ($event.target as HTMLInputElement).checked)"
              >
              {{ confirmacionField.label }}
            </label>
            <span
              v-if="store.errors.confirmacionCierre"
              class="field-error"
            >{{ store.errors.confirmacionCierre }}</span>
          </div>

          <!-- Submit button -->
          <button
            type="button"
            :disabled="!store.formData.confirmacionCierre"
            data-testid="submit-btn"
            @click="handleSubmit"
          >
            Cerrar Solicitud
          </button>
        </div>
      </template>
    </FormContainer>

    <!-- Success banner -->
    <div
      v-if="isSubmitted"
      class="submit-success"
      data-testid="submit-success"
    >
      <p>¡Solicitud cerrada exitosamente!</p>
      <button
        data-testid="btn-nueva-solicitud"
        @click="handleNuevaSolicitud"
      >
        Nueva Solicitud
      </button>
      <button
        data-testid="btn-dashboard"
        @click="router.push('/')"
      >
        Ir a Dashboard
      </button>
    </div>

    <!-- Submit error -->
    <div
      v-if="submitError"
      class="submit-error"
      data-testid="submit-error"
    >
      {{ submitError }}
    </div>

    <!-- Auto-save status -->
    <div
      v-if="autoSaveStatus"
      class="auto-save-status"
    >
      {{ autoSaveStatus }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCierreFormStore } from '@/stores/cierreFormStore'
import { useAutoSave } from '@/composables/useAutoSave'
import { useFormValidation } from '@/composables/useFormValidation'
import { useFormSequencing } from '@/composables/useFormSequencing'
import { useToastNotifier } from '@/composables/useToastNotifier'
import { useMultiUser } from '@/composables/useMultiUser'
import { allFields } from '@/utils/cierreFieldDefinitions'
import FormContainer from '@/components/form/FormContainer.vue'
import FormFieldText from '@/components/form/FormFieldText.vue'

definePageMeta({
  layout: 'default',
})

// ─── Router & Store ───────────────────────────────────────────────────────────
const router = useRouter()
const store = useCierreFormStore()

// ─── Composables ──────────────────────────────────────────────────────────────
const { validateForm } = useFormValidation('cierre')
const { checkSequence, markFormSubmitted } = useFormSequencing('cierre')
const { showToast } = useToastNotifier()
const { userId } = useMultiUser()

// ─── Field Definitions ────────────────────────────────────────────────────────
const readonlyFields = allFields.filter((f) => f.readonly)
const notasCierreField = allFields.find((f) => f.name === 'NotasCierre')!
const confirmacionField = allFields.find((f) => f.name === 'confirmacionCierre')!

// ─── Step Definitions ─────────────────────────────────────────────────────────
const steps = [{ title: 'Cierre' }]

// ─── State ────────────────────────────────────────────────────────────────────
const isSubmitting = ref(false)
const isSubmitted = ref(false)
const submitError = ref<string | null>(null)

// ─── Auto-save ────────────────────────────────────────────────────────────────
const { debouncedSave, autoSaveError, lastSaveTime } = useAutoSave(
  () => store.formData,
  '/api/sbo9/cierre/draft',
  2000,
)

const autoSaveStatus = computed(() => {
  if (autoSaveError.value) return `Error: ${autoSaveError.value}`
  if (lastSaveTime.value) return `Guardado: ${formatTime(lastSaveTime.value)}`
  return null
})

function formatTime(date: Date | null): string {
  if (!date) return ''
  return date.toLocaleTimeString()
}

function handleNotasInput(event: Event) {
  store.setField('NotasCierre', (event.target as HTMLTextAreaElement).value)
}

// Watch form changes to trigger auto-save
watch(
  () => store.formData,
  () => debouncedSave(),
  { deep: true },
)

// ─── On mount: sequence check + load draft ────────────────────────────────────
onMounted(async () => {
  // Sequencing enforcement
  const seq = await checkSequence('', userId.value)
  if (!seq.allowed) {
    showToast('warning', seq.reason ?? 'Debes completar los formularios anteriores primero')
    router.push(seq.redirectTo ?? '/entrega')
    return
  }

  // Load draft
  try {
    const localKey = `draft:cierre:${store.formData.callID ?? 'default'}`
    const local = localStorage.getItem(localKey)
    if (local) {
      const parsed = JSON.parse(local)
      store.loadDraft({ formData: parsed, draftId: 'local', savedAt: new Date().toISOString() })
      return
    }

    const draft = await $fetch('/api/sbo9/cierre/draft', { method: 'GET' })
    if (draft && typeof draft === 'object') {
      store.loadDraft({ formData: draft as Record<string, unknown>, draftId: 'api', savedAt: new Date().toISOString() })
    }
  } catch {
    // Draft loading is best-effort — silent failure
  }
})

// ─── Step validation ──────────────────────────────────────────────────────────
function canProceedToStep(_step: number): boolean {
  return true
}

// ─── Submit ───────────────────────────────────────────────────────────────────
async function handleSubmit(): Promise<void> {
  isSubmitting.value = true
  submitError.value = null
  try {
    // Validate before submit
    const validation = await validateForm(store.formData)
    if (!validation.valid) {
      showToast('error', validation.errors?.[0] ?? 'Por favor corrige los errores del formulario')
      return
    }

    await $fetch('/api/sbo9/cierre/submit', {
      method: 'POST',
      body: { ...store.formData, userId: userId.value },
    })

    await markFormSubmitted()
    isSubmitted.value = true
    showToast('success', '¡Solicitud cerrada exitosamente!')
  } catch (err) {
    submitError.value = err instanceof Error ? err.message : 'Error al cerrar la solicitud'
  } finally {
    isSubmitting.value = false
  }
}

function handleNuevaSolicitud() {
  store.clearDraft()
  router.push('/ingreso')
}

// Expose for testing
defineExpose({ handleSubmit, submitError, isSubmitted })
</script>
