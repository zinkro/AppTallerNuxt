<template>
  <div class="control-page">
    <h1>Control Visual QA</h1>

    <FormContainer
      :steps="steps"
      :can-proceed="canProceedToStep"
      :is-submitting="isSubmitting"
      @submit="handleSubmit"
    >
      <!-- Step 1: Identificación (read-only) -->
      <template #step-0>
        <div class="form-step">
          <FormFieldText
            v-for="field in step1Fields"
            :key="field.name"
            :label="field.label"
            :model-value="String(store.formData[field.name as keyof typeof store.formData] ?? '')"
            :readonly="field.readonly"
            :help="field.help"
            @update:model-value="store.setField(field.name as keyof typeof store.formData, $event)"
          />
        </div>
      </template>

      <!-- Step 2: Control QA -->
      <template #step-1>
        <div class="form-step">
          <FormFieldRadio
            v-for="field in step2RadioFields"
            :key="field.name"
            :label="field.label"
            :model-value="String(store.formData[field.name as keyof typeof store.formData] ?? '')"
            :options="field.options ?? []"
            @update:model-value="store.setField(field.name as keyof typeof store.formData, $event)"
          />
          <PhotoUpload
            label="Foto Tablero"
            :min-files="1"
            :max-files="1"
            @change="store.setField('FotoTablero', $event)"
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
import { useControlFormStore } from '@/stores/controlFormStore'
import { useAutoSave } from '@/composables/useAutoSave'
import { allFields } from '@/utils/controlFieldDefinitions'
import FormContainer from '@/components/form/FormContainer.vue'
import FormFieldText from '@/components/form/FormFieldText.vue'
import FormFieldRadio from '@/components/form/FormFieldRadio.vue'
import PhotoUpload from '@/components/form/PhotoUpload.vue'

definePageMeta({
  layout: 'default',
})

// ─── Router & Store ───────────────────────────────────────────────────────────
const router = useRouter()
const store = useControlFormStore()

// ─── Field Definitions ────────────────────────────────────────────────────────
const step1Fields = allFields.filter((f) => f.step === 1)
const step2RadioFields = allFields.filter((f) => f.step === 2 && f.type === 'radio')

// ─── Step Definitions ─────────────────────────────────────────────────────────
const steps = [
  { title: 'Identificación' },
  { title: 'Control QA' },
]

// ─── State ────────────────────────────────────────────────────────────────────
const isSubmitting = ref(false)
const submitError = ref<string | null>(null)

// ─── Auto-save ────────────────────────────────────────────────────────────────
const { debouncedSave, autoSaveError, lastSaveTime } = useAutoSave(
  () => store.formData,
  '/api/sbo9/control/draft',
  2000,
)

const autoSaveStatus = computed(() => {
  if (autoSaveError.value) return `Error: ${autoSaveError.value}`
  if (lastSaveTime.value) return `Saved: ${formatTime(lastSaveTime.value)}`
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

// ─── On mount: load draft ─────────────────────────────────────────────────────
onMounted(async () => {
  try {
    // Try localStorage draft first
    const localKey = `draft:control:${store.formData.callID ?? 'default'}`
    const local = localStorage.getItem(localKey)
    if (local) {
      const parsed = JSON.parse(local)
      store.loadDraft({ formData: parsed, draftId: 'local', savedAt: new Date().toISOString() })
      return
    }

    // Fallback: API draft endpoint
    const draft = await $fetch('/api/sbo9/control/draft', { method: 'GET' })
    if (draft && typeof draft === 'object') {
      store.loadDraft({ formData: draft as Record<string, unknown>, draftId: 'api', savedAt: new Date().toISOString() })
    }
  } catch {
    // Draft loading is best-effort — silent failure
  }

  store.setStep(0)
})

// ─── Step validation ──────────────────────────────────────────────────────────
function canProceedToStep(step: number): boolean {
  if (step < 0 || step > 1) return false
  const result = store.validateStep(step)
  return result.isValid
}

// ─── Submit ───────────────────────────────────────────────────────────────────
async function handleSubmit(): Promise<void> {
  isSubmitting.value = true
  submitError.value = null
  try {
    await $fetch('/api/sbo9/control/submit', {
      method: 'POST',
      body: store.formData,
    })

    // Success: redirect to /entrega
    setTimeout(() => router.push('/entrega'), 2000)
  } catch (err) {
    submitError.value = err instanceof Error ? err.message : 'Error al enviar el formulario'
  } finally {
    isSubmitting.value = false
  }
}

// Expose for testing
defineExpose({ handleSubmit, submitError })
</script>
