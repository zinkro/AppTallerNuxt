/**
 * useToastNotifier — Phase 4 PR2
 * Maps error types to toast types, manages toast lifecycle.
 */

import { ref } from 'vue'
import type { ToastType, Toast, ToastOptions } from '../server/utils/types/toast'

type ErrorTypeName = string

const ERROR_TYPE_MAP: Record<string, ToastType> = {
  ValidationError: 'error',
  SoftError: 'warning',
  Success: 'success',
  NetworkError: 'error',
  Info: 'info',
}

const DEFAULT_DURATION = 5000

/**
 * Pure function — maps an error type name to a ToastType.
 */
export function mapErrorTypeToToast(errorType: ErrorTypeName): ToastType {
  return ERROR_TYPE_MAP[errorType] ?? 'info'
}

/**
 * Composable — manages active toast queue.
 */
export function useToastNotifier() {
  const activeToasts = ref<Toast[]>([])

  function dismissToast(id: string): void {
    activeToasts.value = activeToasts.value.filter(t => t.id !== id)
  }

  async function showToast(type: ToastType, message: string, options?: ToastOptions): Promise<void> {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`
    const duration = options?.duration ?? DEFAULT_DURATION

    const toast: Toast = { id, type, message, duration }
    activeToasts.value = [...activeToasts.value, toast]

    setTimeout(() => {
      dismissToast(id)
      options?.onClose?.()
    }, duration)
  }

  return { showToast, dismissToast, activeToasts }
}
