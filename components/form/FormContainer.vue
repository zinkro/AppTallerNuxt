<template>
  <v-card class="form-container" elevation="2">
    <v-tabs v-model="currentStep" bg-color="primary">
      <v-tab v-for="(s, idx) in steps" :key="idx" :value="idx + 1">
        {{ s.title }}
      </v-tab>
    </v-tabs>

    <v-window v-model="currentStep">
      <v-window-item v-for="(s, idx) in steps" :key="idx" :value="idx + 1">
        <v-card-text>
          <slot :name="`step-${idx}`"/>
        </v-card-text>
      </v-window-item>
    </v-window>

    <v-divider />

    <v-card-actions>
      <v-btn
        v-if="currentStep > 1"
        variant="outlined"
        prepend-icon="mdi-arrow-left"
        @click="previousStep"
      >
        Back
      </v-btn>
      <v-spacer />
      <v-btn
        v-if="currentStep < steps.length"
        color="primary"
        append-icon="mdi-arrow-right"
        :disabled="!canProceedToStep(currentStep)"
        @click="nextStep"
      >
        Next
      </v-btn>
      <v-btn
        v-if="currentStep === steps.length"
        color="success"
        :loading="isSubmitting"
        @click="handleSubmit"
      >
        Submit
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps({
  steps: {
    type: Array as () => { title: string }[],
    default: () => [],
  },
  isSubmitting: { type: Boolean, default: false },
  canProceed: { type: Function as unknown as () => (step: number) => boolean, default: null },
})

const emit = defineEmits(['submit'])

const currentStep = ref(1)

function canProceedToStep(step: number): boolean {
  if (!props.canProceed) return true
  return props.canProceed(step - 1)
}

function nextStep() {
  if (canProceedToStep(currentStep.value) && currentStep.value < props.steps.length) {
    currentStep.value++
  }
}

function previousStep() {
  if (currentStep.value > 1) {
    currentStep.value--
  }
}

function handleSubmit() {
  emit('submit')
}
</script>

<style scoped>
.form-container {
  margin: 16px 0;
}
</style>