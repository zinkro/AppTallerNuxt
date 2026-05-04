import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useAutoSave } from '../../composables/useAutoSave'

// ─── $fetch mock ──────────────────────────────────────────────────────────────

vi.stubGlobal('$fetch', vi.fn())

describe('useAutoSave', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // ─── Initial state ────────────────────────────────────────────────────────

  it('initializes with idle state', () => {
    const { isAutoSaving, autoSaveError, lastSaveTime, saveAttempts } = useAutoSave(
      () => ({}),
      '/api/test',
      2000
    )
    expect(isAutoSaving.value).toBe(false)
    expect(autoSaveError.value).toBeNull()
    expect(lastSaveTime.value).toBeNull()
    expect(saveAttempts.value).toBe(0)
  })

  // ─── Debounce ─────────────────────────────────────────────────────────────

  it('debouncedSave does NOT call API immediately', () => {
    const fetchData = vi.fn().mockReturnValue({ name: 'test' })
    const { debouncedSave } = useAutoSave(fetchData, '/api/test', 2000)
    debouncedSave()
    expect($fetch).not.toHaveBeenCalled()
  })

  it('debouncedSave calls API after debounce delay', async () => {
    vi.mocked($fetch).mockResolvedValueOnce({ ok: true })
    const fetchData = vi.fn().mockReturnValue({ name: 'test' })
    const { debouncedSave } = useAutoSave(fetchData, '/api/test', 2000)
    debouncedSave()
    await vi.runAllTimersAsync()
    expect($fetch).toHaveBeenCalledWith('/api/test', {
      method: 'POST',
      body: { name: 'test' },
    })
  })

  it('multiple rapid debouncedSave calls result in only ONE API call', async () => {
    vi.mocked($fetch).mockResolvedValue({ ok: true })
    const fetchData = vi.fn().mockReturnValue({ val: 1 })
    const { debouncedSave } = useAutoSave(fetchData, '/api/test', 2000)
    debouncedSave()
    debouncedSave()
    debouncedSave()
    await vi.runAllTimersAsync()
    expect($fetch).toHaveBeenCalledTimes(1)
  })

  // ─── Success ──────────────────────────────────────────────────────────────

  it('on success: sets lastSaveTime and clears error', async () => {
    vi.mocked($fetch).mockResolvedValueOnce({ ok: true })
    const { debouncedSave, lastSaveTime, autoSaveError } = useAutoSave(
      () => ({}),
      '/api/test',
      2000
    )
    debouncedSave()
    await vi.runAllTimersAsync()
    expect(lastSaveTime.value).toBeInstanceOf(Date)
    expect(autoSaveError.value).toBeNull()
  })

  it('on success: resets saveAttempts to 0', async () => {
    vi.mocked($fetch).mockResolvedValueOnce({ ok: true })
    const { debouncedSave, saveAttempts } = useAutoSave(() => ({}), '/api/test', 2000)
    debouncedSave()
    await vi.runAllTimersAsync()
    expect(saveAttempts.value).toBe(0)
  })

  // ─── Failure ─────────────────────────────────────────────────────────────

  it('on failure: sets autoSaveError', async () => {
    vi.mocked($fetch).mockRejectedValue(new Error('Network error'))
    const { debouncedSave, autoSaveError } = useAutoSave(() => ({}), '/api/test', 2000)
    debouncedSave()
    await vi.runAllTimersAsync()
    expect(autoSaveError.value).toBe('Network error')
  })

  it('on failure: increments saveAttempts', async () => {
    vi.mocked($fetch).mockRejectedValue(new Error('fail'))
    const { debouncedSave, saveAttempts } = useAutoSave(() => ({}), '/api/test', 2000)
    debouncedSave()
    await vi.runAllTimersAsync()
    expect(saveAttempts.value).toBeGreaterThan(0)
  })

  // ─── clearError ───────────────────────────────────────────────────────────

  it('clearError resets autoSaveError to null', async () => {
    vi.mocked($fetch).mockRejectedValue(new Error('fail'))
    const { debouncedSave, autoSaveError, clearError } = useAutoSave(() => ({}), '/api/test', 2000)
    debouncedSave()
    await vi.runAllTimersAsync()
    expect(autoSaveError.value).not.toBeNull()
    clearError()
    expect(autoSaveError.value).toBeNull()
  })

  // ─── saveNow ─────────────────────────────────────────────────────────────

  it('saveNow calls API immediately without debounce', async () => {
    vi.mocked($fetch).mockResolvedValueOnce({ ok: true })
    const { saveNow } = useAutoSave(() => ({ x: 1 }), '/api/test', 2000)
    await saveNow()
    expect($fetch).toHaveBeenCalledTimes(1)
  })

  // ─── dispose ─────────────────────────────────────────────────────────────

  it('dispose cancels pending debounce timer', async () => {
    vi.mocked($fetch).mockResolvedValue({ ok: true })
    const { debouncedSave, dispose } = useAutoSave(() => ({}), '/api/test', 2000)
    debouncedSave()
    dispose()
    await vi.runAllTimersAsync()
    expect($fetch).not.toHaveBeenCalled()
  })
})
