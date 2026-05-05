<template>
  <div class="entrega-page">
    <h1>Entrega a Cliente</h1>

    <FormContainer
      :steps="steps"
      :can-proceed="canProceedToStep"
      :is-submitting="isSubmitting"
      @submit="handleSubmit"
    >
      <!-- Step 0: Formulario Entrega -->
      <template #step-0>
        <div class="form-step">
          <!-- Read-only header fields -->
          <FormFieldText
            v-for="field in readonlyFields"
            :key="field.name"
            :label="field.label"
            :model-value="String(store.formData[field.name as keyof typeof store.formData] ?? '')"
            :readonly="true"
            :help="field.help"
            @update:model-value="store.setField(field.name as keyof typeof store.formData, $event)"
          />

          <!-- Editable fields -->
          <FormFieldText
            label="Nombre Recepción"
            :model-value="store.formData.NombreRecepcion ?? ''"
            :error="store.errors.NombreRecepcion"
            @update:model-value="store.setField('NombreRecepcion', $event)"
          />

          <FormFieldText
            label="RUT Recepción"
            :model-value="store.formData.RutRecepcion ?? ''"
            :error="store.errors.RutRecepcion"
            help="Formato: 12.345.678-9"
            @update:model-value="store.setField('RutRecepcion', $event)"
          />

          <FormFieldText
            label="Email Recepción"
            :model-value="store.formData.EmailRecepcion ?? ''"
            :error="store.errors.EmailRecepcion"
            @update:model-value="store.setField('EmailRecepcion', $event)"
          />

          <FormFieldRadio
            label="Estado Vidrio"
            :model-value="store.formData.inputVidrio01 ?? ''"
            :options="vidrioOptions"
            :error="store.errors.inputVidrio01"
            @update:model-value="store.setField('inputVidrio01', $event)"
          />

          <!-- Cliente No Disponible checkbox -->
          <div class="form-field">
            <label>
              <input
                type="checkbox"
                :checked="store.formData.inputClienteNoDisponible01"
                @change="store.setField('inputClienteNoDisponible01', ($event.target as HTMLInputElement).checked)"
              >
              Cliente No Disponible
            </label>
          </div>

          <!-- Firma (conditional) -->
          <div
            v-if="!store.formData.inputClienteNoDisponible01"
            class="form-field"
          >
            <label>Firma Cliente</label>
            <textarea
              :value="store.formData.canvasFirma ?? ''"
              placeholder="Firma (base64)"
              @input="store.setField('canvasFirma', ($event.target as HTMLTextAreaElement).value)"
            />
            <span
              v-if="store.errors.canvasFirma"
              class="field-error"
            >{{ store.errors.canvasFirma }}</span>
          </div>

          <!-- Foto Entrega -->
          <PhotoUpload
            label="Foto Entrega"
            :min-files="0"
            :max-files="5"
            @change="store.setField('FotoEntrega', $event)"
          />
        </div>
      </template>
    </FormContainer>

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
import { useEntregaFormStore } from '@/stores/entregaFormStore'
import { useAutoSave } from '@/composables/useAutoSave'
import { useFormValidation } from '@/composables/useFormValidation'
import { useFormSequencing } from '@/composables/useFormSequencing'
import { useCrossFormPrefill } from '@/composables/useCrossFormPrefill'
import { useToastNotifier } from '@/composables/useToastNotifier'
import { useMultiUser } from '@/composables/useMultiUser'
import { allFields } from '@/utils/entregaFieldDefinitions'
import FormContainer from '@/components/form/FormContainer.vue'
import FormFieldText from '@/components/form/FormFieldText.vue'
import FormFieldRadio from '@/components/form/FormFieldRadio.vue'
import PhotoUpload from '@/components/form/PhotoUpload.vue'

definePageMeta({
  layout: 'default',
})

// ─── Router & Store ───────────────────────────────────────────────────────────
const router = useRouter()
const store = useEntregaFormStore()

// ─── Composables ──────────────────────────────────────────────────────────────
const { validateForm } = useFormValidation('entrega')
const { checkSequence, markFormSubmitted } = useFormSequencing('entrega')
const { loadPrefill, applyPrefill } = useCrossFormPrefill('entrega')
const { showToast } = useToastNotifier()
const { userId } = useMultiUser()

// ─── Field Definitions ────────────────────────────────────────────────────────
const readonlyFields = allFields.filter((f) => f.readonly)

const vidrioOptions = [
  { label: 'Colocado', value: 'co' },
  { label: 'Con Clip', value: 'cc' },
  { label: 'Reparado', value: 're' },
]

// ─── Step Definitions ─────────────────────────────────────────────────────────
const steps = [{ title: 'Entrega' }]

// ─── State ────────────────────────────────────────────────────────────────────
const isSubmitting = ref(false)
const submitError = ref<string | null>(null)

// ─── Auto-save ────────────────────────────────────────────────────────────────
const { debouncedSave, autoSaveError, lastSaveTime } = useAutoSave(
  () => store.formData,
  '/api/sbo9/entrega/draft',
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

// Watch form changes to trigger auto-save
watch(
  () => store.formData,
  () => debouncedSave(),
  { deep: true },
)

// ─── On mount: check sequence + load draft + prefill ─────────────────────────
onMounted(async () => {
  // Check sequencing
  const seq = await checkSequence('', userId.value)
  if (!seq.allowed) {
    showToast('warning', seq.reason ?? 'Debe completar el formulario anterior primero')
    if (seq.redirectTo) router.push(seq.redirectTo)
    return
  }

  // Load draft
  try {
    const localKey = `draft:entrega:${store.formData.callID ?? 'default'}`
    const local = localStorage.getItem(localKey)
    if (local) {
      const parsed = JSON.parse(local)
      store.loadDraft({ formData: parsed, draftId: 'local', savedAt: new Date().toISOString() })
    } else {
      const draft = await $fetch('/api/sbo9/entrega/draft', { method: 'GET' })
      if (draft && typeof draft === 'object') {
        store.loadDraft({ formData: draft as Record<string, unknown>, draftId: 'api', savedAt: new Date().toISOString() })
      }
    }
  } catch {
    // Draft loading is best-effort — silent failure
  }

  // Load and apply cross-form prefill from CONTROL
  const prefill = await loadPrefill('', userId.value)
  applyPrefill(store.formData as Record<string, unknown>, prefill)
})

// ─── Step validation ──────────────────────────────────────────────────────────
function canProceedToStep(_step: number): boolean {
  return true
}

// ─── Submit ───────────────────────────────────────────────────────────────────
async function handleSubmit(): Promise<void> {
  // Validate full form
  const validationResult = await validateForm(store.formData as Record<string, unknown>)
  if (!validationResult.valid) {
    showToast('error', 'Por favor corrija los errores del formulario')
    return
  }

  isSubmitting.value = true
  submitError.value = null
  try {
    await $fetch('/api/sbo9/entrega/submit', {
      method: 'POST',
      body: { ...store.formData, userId: userId.value },
    })

    await markFormSubmitted()
    showToast('success', 'Entrega registrada exitosamente')

    // Success: redirect to /cierre
    setTimeout(() => router.push('/cierre'), 2000)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error al enviar el formulario'
    submitError.value = msg
    showToast('error', msg)
  } finally {
    isSubmitting.value = false
  }
}

// Expose for testing
defineExpose({ handleSubmit, submitError })
</script>
