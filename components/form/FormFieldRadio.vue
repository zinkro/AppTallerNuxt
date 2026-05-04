<template>
  <fieldset class="form-field-radio">
    <legend>{{ label }}</legend>
    <label v-for="opt in options" :key="opt.value" class="radio-option">
      <input
        type="radio"
        :value="opt.value"
        :checked="modelValue === opt.value"
        @change="$emit('update:modelValue', opt.value)"
      />
      {{ opt.label }}
    </label>
    <div v-if="error" class="text-error">{{ error }}</div>
  </fieldset>
</template>

<script setup lang="ts">
defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  options: {
    type: Array as () => { label: string; value: string }[],
    default: () => [],
  },
  error: { type: String, default: '' },
})

defineEmits(['update:modelValue'])
</script>
