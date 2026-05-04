<template>
  <div class="form-container">
    <!-- Step titles -->
    <div class="form-container__steps">
      <span
        v-for="(step, idx) in steps"
        :key="idx"
        class="form-container__step-title"
        :class="{ active: currentStep === idx }"
      >
        {{ step.title }}
      </span>
    </div>

    <!-- Current step content -->
    <div
      v-for="(step, idx) in steps"
      v-show="currentStep === idx"
      :key="idx"
      :data-testid="`step-content-${idx}`"
    >
      <slot :name="`step-${idx}`"></slot>
    </div>

    <!-- Navigation buttons -->
    <div class="form-container__nav">
      <button
        v-if="currentStep > 0"
        data-testid="btn-back"
        @click="previousStep"
      >Back</button>

      <button
        v-if="currentStep < steps.length - 1"
        data-testid="btn-next"
        :disabled="!canProceedToStep(currentStep) || undefined"
        @click="nextStep"
      >Next</button>

      <button
        v-else
        data-testid="btn-submit"
        :disabled="isSubmitting || undefined"
        @click="handleSubmit"
      >Submit</button>
    </div>
  </div>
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

const currentStep = ref(0)

function canProceedToStep(step: number): boolean {
  if (!props.canProceed) return true
  return props.canProceed(step)
}

function nextStep() {
  if (canProceedToStep(currentStep.value) && currentStep.value < props.steps.length - 1) {
    currentStep.value++
  }
}

function previousStep() {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

function handleSubmit() {
  emit('submit')
}
</script>
