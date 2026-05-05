/**
 * useFormSequencing — Strict TDD RED phase
 * Task 4.2.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useFormSequencing } from '../../composables/useFormSequencing'

// Stub global $fetch
const mockFetch = vi.fn()
vi.stubGlobal('$fetch', mockFetch)

describe('useFormSequencing', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ─── FORM_ORDER / getCurrentFormIndex ─────────────────────────────────────

  it('returns index 0 for INGRESO', () => {
    const { getCurrentFormIndex } = useFormSequencing('ingreso')
    expect(getCurrentFormIndex()).toBe(0)
  })

  it('returns index 1 for CONTROL', () => {
    const { getCurrentFormIndex } = useFormSequencing('control')
    expect(getCurrentFormIndex()).toBe(1)
  })

  it('returns index 2 for ENTREGA', () => {
    const { getCurrentFormIndex } = useFormSequencing('entrega')
    expect(getCurrentFormIndex()).toBe(2)
  })

  it('returns index 3 for CIERRE', () => {
    const { getCurrentFormIndex } = useFormSequencing('cierre')
    expect(getCurrentFormIndex()).toBe(3)
  })

  // ─── canGoBackward ─────────────────────────────────────────────────────────

  it('canGoBackward returns false for INGRESO (first form)', () => {
    const { canGoBackward } = useFormSequencing('ingreso')
    expect(canGoBackward()).toBe(false)
  })

  it('canGoBackward returns true for CONTROL (not first)', () => {
    const { canGoBackward } = useFormSequencing('control')
    expect(canGoBackward()).toBe(true)
  })

  it('canGoBackward returns true for CIERRE', () => {
    const { canGoBackward } = useFormSequencing('cierre')
    expect(canGoBackward()).toBe(true)
  })

  // ─── checkSequence — allowed ───────────────────────────────────────────────

  it('checkSequence: INGRESO is always allowed (no prerequisites)', async () => {
    const { checkSequence } = useFormSequencing('ingreso')
    const result = await checkSequence('CALL-001', 'user-1')
    expect(result.allowed).toBe(true)
  })

  it('checkSequence: CONTROL allowed when INGRESO is submitted', async () => {
    mockFetch.mockResolvedValue({ status: 'submitted' })
    const { checkSequence } = useFormSequencing('control')
    const result = await checkSequence('CALL-001', 'user-1')
    expect(result.allowed).toBe(true)
  })

  // ─── checkSequence — blocked ───────────────────────────────────────────────

  it('checkSequence: CONTROL blocked when INGRESO is not submitted', async () => {
    mockFetch.mockResolvedValue({ status: 'draft' })
    const { checkSequence } = useFormSequencing('control')
    const result = await checkSequence('CALL-001', 'user-1')
    expect(result.allowed).toBe(false)
    expect(result.redirectTo).toBe('/ingreso')
    expect(result.reason).toBeDefined()
  })

  it('checkSequence: CIERRE blocked when ENTREGA not submitted, redirects to ENTREGA', async () => {
    mockFetch.mockResolvedValue({ status: 'draft' })
    const { checkSequence } = useFormSequencing('cierre')
    const result = await checkSequence('CALL-001', 'user-1')
    expect(result.allowed).toBe(false)
    expect(result.redirectTo).toBe('/entrega')
  })

  it('checkSequence: ENTREGA allowed when CONTROL is submitted', async () => {
    mockFetch.mockResolvedValue({ status: 'submitted' })
    const { checkSequence } = useFormSequencing('entrega')
    const result = await checkSequence('CALL-001', 'user-1')
    expect(result.allowed).toBe(true)
  })
})
