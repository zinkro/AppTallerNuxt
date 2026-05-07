<template>
  <v-card class="form-container" elevation="2">
    <v-row no-gutters>
      <!-- Vertical Navigation Sidebar -->
      <v-col cols="12" md="3">
        <v-list nav class="form-sidebar">
          <v-list-subheader>Progreso</v-list-subheader>
          
          <v-list-item
            v-for="(step, idx) in steps"
            :key="idx"
            :value="idx + 1"
            :active="currentStep === idx + 1"
            @click="goToStep(idx + 1)"
          >
            <template #prepend>
              <v-icon v-if="completedSteps.includes(idx + 1)" color="success">
                mdi-check-circle
              </v-icon>
              <v-icon v-else-if="currentStep === idx + 1" color="primary">
                mdi-circle-half-full
              </v-icon>
              <v-icon v-else>
                mdi-circle-outline
              </v-icon>
            </template>
            
            <v-list-item-title>{{ step.title }}</v-list-item-title>
            
            <template #append>
              <v-chip
                v-if="completedSteps.includes(idx + 1)"
                color="success"
                size="x-small"
                variant="text"
              >
                Listo
              </v-chip>
            </template>
          </v-list-item>

          <!-- Taller auto-fill display -->
          <v-divider class="my-2" />
          
          <v-list-item v-if="tallerData" class="taller-info">
            <template #prepend>
              <v-icon color="info">mdi-garage</v-icon>
            </template>
            <v-list-item-title class="text-caption">
              Taller
            </v-list-item-title>
            <v-list-item-subtitle class="font-weight-bold">
              {{ tallerData }}
            </v-list-item-subtitle>
          </v-list-item>
        </v-list>
      </v-col>

      <!-- Main Content -->
      <v-col cols="12" md="9">
        <!-- Horizontal tabs -->
        <v-tabs v-model="currentStep" bg-color="primary" :items="tabItems" />

        <v-window v-model="currentStep">
          <v-window-item
            v-for="(step, idx) in steps"
            :key="idx"
            :value="idx + 1"
          >
            <v-card-text>
              <slot :name="`step-${idx}`" />
            </v-card-text>
          </v-window-item>
        </v-window>

        <!-- Navigation Actions -->
        <v-divider />

        <v-card-actions>
          <v-btn
            v-if="currentStep > 1"
            variant="outlined"
            prepend-icon="mdi-arrow-left"
            @click="previousStep"
          >
            Volver
          </v-btn>
          
          <v-spacer />

          <v-btn
            v-if="currentStep < steps.length"
            color="primary"
            append-icon="mdi-arrow-right"
            :disabled="!canProceedToStep(currentStep)"
            @click="nextStep"
          >
            Siguiente
          </v-btn>

          <v-btn
            v-if="currentStep === steps.length"
            color="success"
            :loading="isSubmitting"
            @click="handleSubmit"
          >
            Registrar Ingreso
          </v-btn>
        </v-card-actions>
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

const props = defineProps({
  steps: {
    type: Array as () => { title: string }[],
    default: () => [],
  },
  isSubmitting: { type: Boolean, default: false },
  canProceed: { type: Function as unknown as () => (step: number) => boolean, default: null },
})

const emit = defineEmits(['submit'])

// Current step
const currentStep = ref(1)

// Completed steps (for checkmarks)
const completedSteps = ref<number[]>([])

// Taller from API (auto-filled)
const tallerData = ref<string>('')

// Tab items for horizontal tabs
const tabItems = computed(() => props.steps.map((s, i) => ({ title: s.title, value: i + 1 })))

// Fetch taller data on mount
onMounted(async () => {
  try {
    const data = await $fetch('/api/sbo9/ingreso/taller', { method: 'GET' })
    if (data && typeof data === 'object' && 'taller' in data) {
      tallerData.value = (data as { taller: string }).taller
    }
  } catch {
    // Taller is optional - silent fail
  }
})

// Check if can proceed
function canProceedToStep(step: number): boolean {
  if (!props.canProceed) return true
  return props.canProceed(step - 1)
}

// Mark step as completed
function markStepComplete(step: number) {
  if (!completedSteps.value.includes(step)) {
    completedSteps.value.push(step)
  }
}

// Navigation
function nextStep() {
  if (canProceedToStep(currentStep.value)) {
    markStepComplete(currentStep.value)
    if (currentStep.value < props.steps.length) {
      currentStep.value++
    }
  }
}

function previousStep() {
  if (currentStep.value > 1) {
    currentStep.value--
  }
}

function goToStep(step: number) {
  // Can only go to completed steps or current+1
  if (step <= currentStep.value || completedSteps.value.includes(step - 1)) {
    currentStep.value = step
  }
}

function handleSubmit() {
  markStepComplete(currentStep.value)
  emit('submit')
}
</script>

<style scoped>
.form-container {
  margin: 16px 0;
}

.form-sidebar {
  background: rgb(var(--v-theme-surface));
  border-right: 1px solid rgba(0, 0, 0, 0.12);
  min-height: 500px;
}

.taller-info {
  background: rgba(var(--v-theme-primary), 0.1);
  border-radius: 8px;
  margin: 8px;
}

@media (max-width: 960px) {
  .form-sidebar {
    border-right: none;
    border-bottom: 1px solid rgba(0, 0, 0, 0.12);
    min-height: auto;
  }
}
</style>