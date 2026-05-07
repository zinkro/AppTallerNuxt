<template>
  <div class="ingreso-page">
    <h1>Ingreso de Vehículos</h1>

    <FormContainer
      :steps="steps"
      :can-proceed="canProceedToStep"
      :is-submitting="isSubmitting"
      @submit="handleSubmit"
    >
      <!-- Step 1: Identificación -->
      <template #step-0>
        <div class="form-step">
          <FormFieldText
            v-for="field in step1Fields"
            :key="field.name"
            :label="field.label"
            :model-value="String(formStore.form[field.name as keyof typeof formStore.form] ?? '')"
            :readonly="field.readonly"
            :help="field.help"
            @update:model-value="formStore.setField(field.name, $event)"
          />
        </div>
      </template>

      <!-- Step 2: Tablero -->
      <template #step-1>
        <v-card flat>
          <v-card-title class="text-h5 pa-0 mb-4">
            <v-icon start color="primary">mdi-gauge</v-icon>
            Control del Vehículo
          </v-card-title>
          <v-card-subtitle class="pa-0 mb-4">
            Complete los datos de control del vehículo
          </v-card-subtitle>
          
          <div class="form-step">
          <!-- Fuel Gauge -->
          <FuelGauge
            label="Nivel de Combustible"
            :model-value="formStore.form.combustible"
            @update:model-value="formStore.setField('combustible', $event)"
          />

          <v-divider class="my-6" />

          <!-- Kilometers Input -->
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field
                :model-value="formStore.form.km"
                label="Kilometraje Actual"
                type="number"
                prefix="KM"
                variant="outlined"
                hide-details
                @update:model-value="formStore.setField('km', Number($event))"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                :model-value="formStore.form.nivelMotor"
                label="Nivel de Aceite Motor"
                type="number"
                suffix="mm"
                variant="outlined"
                hide-details
                @update:model-value="formStore.setField('nivelMotor', Number($event))"
              />
            </v-col>
          </v-row>

          <v-divider class="my-6" />

          <!-- Dashboard Photo - to check for alarms/warnings -->
          <v-card variant="outlined" class="mb-4">
            <v-card-title class="text-subtitle-1">
              <v-icon start color="warning">mdi-alert-circle</v-icon>
              Foto del Tablero (Alarmas)
            </v-card-title>
            <v-card-text>
              <p class="text-body-2 text-grey mb-4">
                Tome una foto del tablero para registrar posibles alarmas o warnings.
              </p>
              <PhotoUpload
                label="Foto Tablero / Panel"
                :max-files="1"
                accept="image/*"
                @change="formStore.setField('tableroFoto', $event)"
              />
            </v-card-text>
          </v-card>

          <!-- Condition Sliders -->
          <v-row class="mt-4">
            <v-col cols="12" md="6">
              <v-card variant="tonal" class="pa-4">
                <div class="text-subtitle-2 mb-2">Condición General</div>
                <v-slider
                  :model-value="formStore.form.tableroCondicion"
                  :min="0"
                  :max="10"
                  :step="1"
                  show-ticks="always"
                  tick-size="4"
                  color="primary"
                  @update:model-value="formStore.setField('tableroCondicion', $event)"
                >
                  <template #append>
                    <v-chip color="primary" size="small">
                      {{ formStore.form.tableroCondicion }}/10
                    </v-chip>
                  </template>
                </v-slider>
              </v-card>
            </v-col>
            <v-col cols="12" md="6">
              <v-card variant="tonal" class="pa-4">
                <div class="text-subtitle-2 mb-2">Limpieza</div>
                <v-slider
                  :model-value="formStore.form.tableroLimpieza"
                  :min="0"
                  :max="10"
                  :step="1"
                  show-ticks="always"
                  tick-size="4"
                  color="success"
                  @update:model-value="formStore.setField('tableroLimpieza', $event)"
                >
                  <template #append>
                    <v-chip color="success" size="small">
                      {{ formStore.form.tableroLimpieza }}/10
                    </v-chip>
                  </template>
                </v-slider>
              </v-card>
            </v-col>
          </v-row>

          <DiagramPad label="Diagrama de Daños" />
          
          <!-- Photo Upload - Check alarms/warnings -->
          <v-alert
            type="info"
            variant="tonal"
            class="mt-6"
            density="compact"
          >
            <template #prepend>
              <v-icon>mdi-camera</v-icon>
            </template>
            La foto del tablero permite registrar alarmas o warningsdel panel
          </v-alert>
        </div>
        </v-card>
      </template>

      <!-- Step 3: Accesorios -->
      <template #step-2>
        <div class="form-step">
          <FormFieldRadio
            v-for="field in accesorioFields"
            :key="field.name"
            :label="field.label"
            :model-value="String(formStore.form.accesorios[field.name.replace('accesorios.', '')] ?? '')"
            :options="field.options ?? []"
            @update:model-value="formStore.setField(field.name, $event)"
          />
        </div>
      </template>

      <!-- Step 4: Inspección Exterior -->
      <template #step-3>
        <div class="form-step">
          <DiagramPad
            label="Diagrama Carrocería"
            bg-image="carroceria"
          />
          <DiagramPad
            label="Diagrama Parabrisas"
            bg-image="parabrisas"
          />
          <PhotoUpload
            v-for="n in 3"
            :key="n"
            :label="`Foto Inspección ${n}`"
          />
        </div>
      </template>

      <!-- Step 5: Aceptación -->
      <template #step-4>
        <div class="form-step">
          <!-- Summary from previous steps -->
          <div class="form-summary pa-4 mb-4">
            <h3 class="text-h6 mb-3">Resumen del Vehículo</h3>
            <v-row class="text-body-2">
              <v-col v-for="field in step1Fields.slice(0, 6)" :key="field.name" cols="6">
                <span class="text-grey">{{ field.label }}:</span>
                <div class="font-weight-medium">{{ formStore.form[field.name as keyof typeof formStore.form] ?? '-' }}</div>
              </v-col>
            </v-row>
          </div>

          <FormFieldText
            label="Email"
            type="email"
            :model-value="formStore.form.aceptacionEmail"
            @update:model-value="formStore.setField('aceptacionEmail', $event)"
          />
          <FormFieldText
            label="Nombre"
            :model-value="formStore.form.aceptacionNombre"
            @update:model-value="formStore.setField('aceptacionNombre', $event)"
          />
          <FirmaPad
            label="Firma"
          />
        </div>
      </template>

      <!-- Step 6: Documentos (new) -->
      <template #step-5>
        <div class="form-step">
          <h3 class="text-h6 mb-4">Documentos Adjuntos</h3>
          
          <FormFieldText
            label="Número de Seguro"
            :model-value="formStore.form.numeroSeguro"
            @update:model-value="formStore.setField('numeroSeguro', $event)"
          />
          
          <FormFieldText
            label="Compañía de Seguros"
            :model-value="formStore.form.compañiaSeguros"
            @update:model-value="formStore.setField('compañiaSeguros', $event)"
          />
          
          <FormFieldText
            label="Tipo de Servicio"
            :model-value="formStore.form.tipoServicio"
            @update:model-value="formStore.setField('tipoServicio', $event)"
          />
          
          <FormFieldText
            label="Observaciones"
            :model-value="formStore.form.observaciones"
            @update:model-value="formStore.setField('observaciones', $event)"
          />
        </div>
      </template>
    </FormContainer>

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
import { useIngresoFormStore } from '@/stores/ingresoFormStore'
import { useAutoSave } from '@/composables/useAutoSave'
import { useFormValidation } from '@/composables/useFormValidation'
import { useFormSequencing } from '@/composables/useFormSequencing'
import { useToastNotifier } from '@/composables/useToastNotifier'
import { useMultiUser } from '@/composables/useMultiUser'
import { fieldDefinitions } from '@/utils/ingresoFieldDefinitions'
import FormContainer from '@/components/form/FormContainer.vue'
import FormFieldText from '@/components/form/FormFieldText.vue'
import FormFieldRange from '@/components/form/FormFieldRange.vue'
import FormFieldRadio from '@/components/form/FormFieldRadio.vue'
import PhotoUpload from '@/components/form/PhotoUpload.vue'
import DiagramPad from '@/components/form/DiagramPad.vue'
import FirmaPad from '@/components/form/FirmaPad.vue'
import FuelGauge from '@/components/form/FuelGauge.vue'

definePageMeta({
  layout: 'default',
})

// ─── Router & Store ───────────────────────────────────────────────────────────
const router = useRouter()
const formStore = useIngresoFormStore()

// ─── Composables ──────────────────────────────────────────────────────────────
const { validateForm } = useFormValidation('ingreso')
const { checkSequence, markFormSubmitted } = useFormSequencing('ingreso')
const { showToast } = useToastNotifier()
const { userId } = useMultiUser()

// ─── Field Definitions ────────────────────────────────────────────────────────
const step1Fields = fieldDefinitions.filter((f) => f.step === 1)
const accesorioFields = fieldDefinitions.filter((f) => f.step === 3 && f.type === 'radio')

// ─── Step Definitions ─────────────────────────────────────────────────────────
const steps = [
  { title: 'Identificación' },
  { title: 'Tablero' },
  { title: 'Accesorios' },
  { title: 'Inspección Exterior' },
  { title: 'Aceptación' },
  { title: 'Documentos' },
]

// ─── Submitting state ─────────────────────────────────────────────────────────
const isSubmitting = ref(false)

// ─── Auto-save ────────────────────────────────────────────────────────────────
const { debouncedSave, autoSaveError, lastSaveTime } = useAutoSave(
  () => formStore.form,
  '/api/sbo9/ingreso/draft',
  500,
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
  () => formStore.form,
  () => debouncedSave(),
  { deep: true },
)

// ─── On mount: check sequence + load draft ────────────────────────────────────
onMounted(async () => {
  // Check sequencing (ingreso is always first — but call for UI consistency)
  const seq = await checkSequence('', userId.value)
  if (!seq.allowed) {
    showToast('warning', seq.reason ?? 'Acceso no permitido')
    if (seq.redirectTo) router.push(seq.redirectTo)
    return
  }

  // Load draft
  try {
    const draft = await $fetch('/api/sbo9/ingreso/draft', { method: 'GET' })
    if (draft && typeof draft === 'object') {
      Object.assign(formStore.form, draft)
    }
  } catch {
    // Draft loading is best-effort — silent failure
  }
})

// ─── Step validation ──────────────────────────────────────────────────────────
function canProceedToStep(step: number): boolean {
  const stepFields = fieldDefinitions.filter((f) => f.step === step && f.required === true)

  for (const field of stepFields) {
    const value = formStore.form[field.name as keyof typeof formStore.form]
    if (value === undefined || value === null || value === '') {
      return false
    }
  }

  return true
}

// ─── Submit ───────────────────────────────────────────────────────────────────
async function handleSubmit(): Promise<void> {
  // Validate full form
  const validationResult = await validateForm(formStore.form as Record<string, unknown>)
  if (!validationResult.valid) {
    showToast('error', 'Por favor corrija los errores del formulario')
    return
  }

  isSubmitting.value = true
  try {
    await $fetch('/api/sbo9/ingreso/submit', {
      method: 'POST',
      body: { ...formStore.form, userId: userId.value },
    })

    await markFormSubmitted()
    showToast('success', 'Formulario enviado exitosamente')

    // Success: redirect to /control
    setTimeout(() => router.push('/control'), 2000)
  } catch (err) {
    showToast('error', `Error al enviar: ${err instanceof Error ? err.message : 'Error desconocido'}`)
  } finally {
    isSubmitting.value = false
  }
}

// Expose handleSubmit for testing
defineExpose({ handleSubmit })
</script>

<style scoped>
.form-summary {
  background: rgb(var(--v-theme-surface));
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid rgba(0, 0, 0, 0.12);
}
</style>
