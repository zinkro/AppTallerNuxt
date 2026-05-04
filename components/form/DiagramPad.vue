<template>
  <div class="diagram-pad">
    <label v-if="label">{{ label }}</label>
    <canvas
      ref="canvasRef"
      @mousedown="canvas.startDraw"
      @mousemove="canvas.continueDraw"
      @mouseup="canvas.endDraw"
      @touchstart.prevent="handleTouchStart"
      @touchmove.prevent="handleTouchMove"
      @touchend="canvas.endDraw"
    ></canvas>
    <div class="diagram-pad__buttons">
      <button :disabled="!canvas.canUndo.value || undefined" @click="canvas.undo">Undo</button>
      <button @click="canvas.clear">Clear</button>
      <button @click="handleSave">Save</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useDrawingCanvas } from '@/composables/useDrawingCanvas'

const props = defineProps({
  modelValue: { type: Object as () => Blob | null, default: null },
  bgImage: { type: String, default: '' },
  label: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const canvasRef = ref<HTMLCanvasElement | null>(null)
const canvas = useDrawingCanvas(canvasRef)

onMounted(async () => {
  if (props.bgImage) {
    await canvas.loadImage(props.bgImage)
  }
})

onBeforeUnmount(() => {
  canvas.dispose()
})

function handleTouchStart(e: TouchEvent) {
  const touch = e.touches[0]
  canvas.startDraw(new MouseEvent('mousedown', { clientX: touch.clientX, clientY: touch.clientY }))
}

function handleTouchMove(e: TouchEvent) {
  const touch = e.touches[0]
  canvas.continueDraw(new MouseEvent('mousemove', { clientX: touch.clientX, clientY: touch.clientY }))
}

async function handleSave() {
  const blob = await canvas.exportBlob()
  emit('update:modelValue', blob)
}
</script>
