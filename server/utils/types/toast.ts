/**
 * Phase 4 PR1 — Toast types
 */

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export type Toast = {
  id: string
  type: ToastType
  message: string
  duration?: number
}

export type ToastOptions = {
  duration?: number
  onClose?: () => void
}
