import { ref } from 'vue'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UseAutoSaveOptions {
  maxRetries?: number
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  return String(err)
}

// ─── Composable ───────────────────────────────────────────────────────────────

export function useAutoSave(
  fetchData: () => unknown,
  apiEndpoint: string = '/api/sbo9/ingreso/draft',
  debounceMs: number = 2000,
  options: UseAutoSaveOptions = {}
) {
  const isAutoSaving = ref(false)
  const autoSaveError = ref<string | null>(null)
  const lastSaveTime = ref<Date | null>(null)
  const saveAttempts = ref(0)

  const _maxRetries = options.maxRetries ?? 3
  let debounceTimer: ReturnType<typeof setTimeout> | null = null

  // ─── Core save logic (no debounce) ────────────────────────────────────────

  async function performSave(): Promise<void> {
    isAutoSaving.value = true
    try {
      const body = fetchData()
      await $fetch(apiEndpoint, { method: 'POST', body })
      lastSaveTime.value = new Date()
      autoSaveError.value = null
      saveAttempts.value = 0
    } catch (err) {
      saveAttempts.value += 1
      autoSaveError.value = getErrorMessage(err)
    } finally {
      isAutoSaving.value = false
    }
  }

  // ─── saveNow: immediate, no debounce ─────────────────────────────────────

  async function saveNow(): Promise<void> {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }
    await performSave()
  }

  // ─── debouncedSave ────────────────────────────────────────────────────────

  function debouncedSave(): void {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer)
    }
    debounceTimer = setTimeout(async () => {
      debounceTimer = null
      await performSave()
    }, debounceMs)
  }

  // ─── clearError ───────────────────────────────────────────────────────────

  function clearError(): void {
    autoSaveError.value = null
  }

  // ─── dispose ──────────────────────────────────────────────────────────────

  function dispose(): void {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }
  }

  return {
    isAutoSaving,
    autoSaveError,
    lastSaveTime,
    saveAttempts,
    debouncedSave,
    saveNow,
    clearError,
    dispose,
  }
}
