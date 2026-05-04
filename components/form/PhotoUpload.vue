<template>
  <div class="photo-upload">
    <div v-if="!preview" class="photo-upload__area">
      <input
        type="file"
        accept="image/jpeg,image/png"
        @change="handleFileSelect"
      />
    </div>
    <div v-else class="photo-upload__preview">
      <img :src="preview" alt="Preview" />
      <button class="photo-upload__remove" @click="handleRemove">Remove</button>
    </div>
    <div v-if="errorMsg" class="text-error">{{ errorMsg }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps({
  modelValue: { type: File as unknown as () => File | null, default: null },
  maxSize: { type: Number, default: 5 * 1024 * 1024 },
})

const emit = defineEmits(['update:modelValue'])

const preview = ref<string | null>(null)
const errorMsg = ref<string | null>(null)

const ALLOWED_TYPES = ['image/jpeg', 'image/png']

function handleFileSelect(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return

  if (!ALLOWED_TYPES.includes(file.type)) {
    errorMsg.value = 'Only JPG/PNG allowed'
    return
  }

  if (file.size > props.maxSize) {
    errorMsg.value = 'File too large (max 5MB)'
    return
  }

  errorMsg.value = null
  emit('update:modelValue', file)

  const reader = new FileReader()
  reader.onload = () => {
    preview.value = reader.result as string
  }
  reader.readAsDataURL(file)
}

function handleRemove() {
  preview.value = null
  errorMsg.value = null
  emit('update:modelValue', undefined)
}
</script>
