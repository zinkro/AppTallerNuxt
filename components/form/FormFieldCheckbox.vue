<template>
  <div class="form-field-checkbox">
    <label>
      <input
        type="checkbox"
        :checked="modelValue"
        :disabled="readonly || undefined"
        @change="$emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
      />
      {{ label }}
    </label>
    <div v-if="error" class="text-error">{{ error }}</div>
  </div>
</template>

<script setup lang="ts">
defineProps({
  modelValue: { type: Boolean, default: false },
  label: { type: String, default: '' },
  error: { type: String, default: '' },
  readonly: { type: Boolean, default: false },
})

defineEmits(['update:modelValue'])
</script>
