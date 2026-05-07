<template>
  <v-text-field
    :model-value="modelValue"
    :label="label"
    :type="type"
    :placeholder="placeholder"
    :readonly="readonly"
    :error="!!error"
    :variant="readonly ? 'outlined' : 'outlined'"
    :density="compact"
    :hide-details="!error && !help"
    persistent-hint
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <template v-if="help" #hint>
      {{ help }}
    </template>
    <template v-if="error" #validation-message>
      {{ error }}
    </template>
  </v-text-field>
</template>

<script setup lang="ts">
defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  type: { type: String, default: 'text' },
  error: { type: String, default: '' },
  help: { type: String, default: '' },
  readonly: { type: Boolean, default: false },
})

defineEmits(['update:modelValue'])
</script>