<template>
  <div class="toast-container" aria-live="polite">
    <transition-group name="toast">
      <div
        v-for="toast in activeToasts"
        :key="toast.id"
        :class="['toast', `toast--${toast.type}`]"
        role="alert"
        :data-testid="`toast-${toast.id}`"
      >
        <span class="toast__message">{{ toast.message }}</span>
        <button
          class="toast__close"
          aria-label="Dismiss"
          @click="dismissToast(toast.id)"
        >
          ✕
        </button>
      </div>
    </transition-group>
  </div>
</template>

<script setup lang="ts">
import { useToastNotifier } from '../../composables/useToastNotifier'

const { activeToasts, dismissToast } = useToastNotifier()
</script>

<style scoped>
.toast-container {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.toast {
  padding: 0.75rem 1rem;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 280px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.toast--success { background: #d4edda; color: #155724; }
.toast--error   { background: #f8d7da; color: #721c24; }
.toast--warning { background: #fff3cd; color: #856404; }
.toast--info    { background: #d1ecf1; color: #0c5460; }

.toast__close {
  margin-left: auto;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 0.9rem;
  opacity: 0.7;
}

.toast-enter-active, .toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(20px); }
</style>
