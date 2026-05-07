<template>
  <div class="fuel-gauge-container">
    <div class="text-h6 mb-4">{{ label }}</div>
    
    <!-- Fuel Gauge Display -->
    <v-card class="gauge-card" variant="outlined">
      <div class="gauge-display">
        <!-- Fuel icon based on level -->
        <v-icon 
          :color="fuelColor" 
          size="64"
          class="fuel-icon"
        >
          {{ fuelIcon }}
        </v-icon>
        
        <!-- Fuel percentage -->
        <div class="fuel-value" :style="{ color: fuelColor }">
          {{ modelValue }}%
        </div>
        
        <!-- Fuel label -->
        <div class="fuel-label">
          {{ fuelLabel }}
        </div>
      </div>
      
      <!-- Gauge bar -->
      <v-progress-linear
        :model-value="modelValue"
        :color="fuelColor"
        height="20"
        rounded
        class="fuel-bar"
      />
    </v-card>

    <!-- Slider -->
    <v-slider
      :model-value="modelValue"
      :min="0"
      :max="100"
      :step="5"
      :color="fuelColor"
      track-color="grey-lighten-2"
      class="mt-6"
      hide-details
      @update:model-value="$emit('update:modelValue', $event)"
    >
      <template #prepend>
        <v-icon color="grey">mdi-fuel</v-icon>
      </template>
      <template #append>
        <span class="text-caption text-grey">{{ modelValue }}%</span>
      </template>
    </v-slider>

    <!-- Fuel quick buttons -->
    <div class="fuel-buttons mt-2">
      <v-btn-toggle
        :model-value="modelValue"
        color="primary"
        divided
        @update:model-value="$emit('update:modelValue', $event)"
      >
        <v-btn value="0" size="small">E</v-btn>
        <v-btn value="25" size="small">1/4</v-btn>
        <v-btn value="50" size="small">1/2</v-btn>
        <v-btn value="75" size="small">3/4</v-btn>
        <v-btn value="100" size="small">F</v-btn>
      </v-btn-toggle>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: Number, default: 50 },
  label: { type: String, default: 'Nivel de Combustible' },
})

defineEmits(['update:modelValue'])

// Fuel icon based on level
const fuelIcon = computed(() => {
  if (props.modelValue <= 10) return 'mdi-fuel-empty'
  if (props.modelValue <= 25) return 'mdi-fuel'
  if (props.modelValue <= 50) return 'mdi-fuel'
  return 'mdi-gas-station'
})

// Fuel color based on level
const fuelColor = computed(() => {
  if (props.modelValue <= 10) return 'error'
  if (props.modelValue <= 25) return 'warning'
  return 'success'
})

// Fuel label text
const fuelLabel = computed(() => {
  if (props.modelValue <= 10) return 'Reserva'
  if (props.modelValue <= 25) return 'Bajo'
  if (props.modelValue <= 50) return 'Medio'
  if (props.modelValue <= 75) return 'Alto'
  return 'Lleno'
})
</script>

<style scoped>
.fuel-gauge-container {
  max-width: 400px;
  margin: 0 auto;
}

.gauge-card {
  padding: 24px;
  text-align: center;
  background: linear-gradient(135deg, rgba(0,0,0,0.03) 0%, transparent 100%);
}

.gauge-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 16px;
}

.fuel-icon {
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.fuel-value {
  font-size: 48px;
  font-weight: bold;
  line-height: 1.2;
}

.fuel-label {
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: grey;
}

.fuel-bar {
  border-radius: 10px;
}

.fuel-buttons {
  display: flex;
  justify-content: center;
}
</style>