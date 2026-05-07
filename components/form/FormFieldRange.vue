<template>
  <div class="form-field-range">
    <v-slider
      :model-value="modelValue"
      :label="label"
      :min="min"
      :max="max"
      :step="1"
      :thumb-label="true"
      :show-thumb="true"
      color="primary"
      tick-off
      @update:model-value="$emit('update:modelValue', $event)"
    >
      <template #append>
        <span class="text-h6 font-weight-bold">{{ modelValue }}</span>
      </template>
    </v-slider>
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

<style scoped>
.form-field-range {
  padding: 8px 0;
}
</style>