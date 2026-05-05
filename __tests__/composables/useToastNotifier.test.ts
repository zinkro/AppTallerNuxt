/**
 * useToastNotifier — Strict TDD RED phase
 * Task 4.3.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mapErrorTypeToToast, useToastNotifier } from '../../composables/useToastNotifier'

describe('mapErrorTypeToToast (pure)', () => {
  it('maps ValidationError to error toast type', () => {
    expect(mapErrorTypeToToast('ValidationError')).toBe('error')
  })

  it('maps SoftError to warning toast type', () => {
    expect(mapErrorTypeToToast('SoftError')).toBe('warning')
  })

  it('maps Success to success toast type', () => {
    expect(mapErrorTypeToToast('Success')).toBe('success')
  })

  it('maps NetworkError to error toast type', () => {
    expect(mapErrorTypeToToast('NetworkError')).toBe('error')
  })

  it('maps Info to info toast type', () => {
    expect(mapErrorTypeToToast('Info')).toBe('info')
  })

  it('unknown type falls back to info', () => {
    expect(mapErrorTypeToToast('Unknown')).toBe('info')
  })
})

describe('useToastNotifier composable', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('showToast adds a toast to the active list', async () => {
    const { showToast, activeToasts } = useToastNotifier()
    await showToast('success', 'Operation completed')
    expect(activeToasts.value).toHaveLength(1)
    expect(activeToasts.value[0].message).toBe('Operation completed')
    expect(activeToasts.value[0].type).toBe('success')
  })

  it('showToast assigns a unique id to each toast', async () => {
    const { showToast, activeToasts } = useToastNotifier()
    await showToast('info', 'First')
    await showToast('info', 'Second')
    const ids = activeToasts.value.map(t => t.id)
    expect(ids[0]).not.toBe(ids[1])
  })

  it('dismissToast removes the toast by id', async () => {
    const { showToast, dismissToast, activeToasts } = useToastNotifier()
    await showToast('error', 'Error message')
    const id = activeToasts.value[0].id
    dismissToast(id)
    expect(activeToasts.value).toHaveLength(0)
  })

  it('toast auto-dismisses after duration elapses', async () => {
    const { showToast, activeToasts } = useToastNotifier()
    await showToast('success', 'Done', { duration: 3000 })
    expect(activeToasts.value).toHaveLength(1)
    vi.advanceTimersByTime(3001)
    expect(activeToasts.value).toHaveLength(0)
  })

  it('showToast with error type stores correct type', async () => {
    const { showToast, activeToasts } = useToastNotifier()
    await showToast('error', 'Validation failed')
    expect(activeToasts.value[0].type).toBe('error')
  })

  it('showToast with warning type stores correct type', async () => {
    const { showToast, activeToasts } = useToastNotifier()
    await showToast('warning', 'Soft warning')
    expect(activeToasts.value[0].type).toBe('warning')
  })

  it('multiple toasts can coexist', async () => {
    const { showToast, activeToasts } = useToastNotifier()
    await showToast('success', 'A')
    await showToast('error', 'B')
    await showToast('warning', 'C')
    expect(activeToasts.value).toHaveLength(3)
  })

  it('dismissing non-existent id does not throw', () => {
    const { dismissToast } = useToastNotifier()
    expect(() => dismissToast('non-existent-id')).not.toThrow()
  })

  it('default duration is used when options not provided', async () => {
    const { showToast, activeToasts } = useToastNotifier()
    await showToast('info', 'Message')
    // Default should be 5000ms
    vi.advanceTimersByTime(4999)
    expect(activeToasts.value).toHaveLength(1)
    vi.advanceTimersByTime(2)
    expect(activeToasts.value).toHaveLength(0)
  })
})
