<template>
  <div class="form-field-range">
    <label>{{ label }} <span class="range-value">{{ modelValue }}</span></label>
    <input
      type="range"
      :min="min"
      :max="max"
      :value="modelValue"
      @input="$emit('update:modelValue', Number(($event.target as HTMLInputElement).value))"
    />
    <div v-if="error" class="text-error">{{ error }}</div>
  </div>
</template>

<script setup lang="ts">
defineProps({
  modelValue: { type: Number, default: 0 },
  label: { type: String, default: '' },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 10 },
  error: { type: String, default: '' },
})

defineEmits(['update:modelValue'])
</script>
