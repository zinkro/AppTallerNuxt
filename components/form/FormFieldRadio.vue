<template>
  <v-radio-group
    :model-value="modelValue"
    :label="label"
    :error="!!error"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <v-radio
      v-for="opt in options"
      :key="opt.value"
      :label="opt.label"
      :value="opt.value"
    />
  </v-radio-group>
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