/**
 * useCrossFormPrefill — Strict TDD RED phase
 * Task 4.4.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mapPrefillFields, EXCLUDED_FIELDS, useCrossFormPrefill } from '../../composables/useCrossFormPrefill'

describe('mapPrefillFields (pure)', () => {
  const ingresoData = {
    nombreCliente: 'Juan Pérez',
    telefono: '912345678',
    email: 'juan@example.com',
    marca: 'Toyota',
    modelo: 'Corolla',
    patente: 'ABCD12',
    photo: 'base64...',
    signature: 'sig-data',
    notasPrivadas: 'internal note',
  }

  it('maps ingreso fields to control prefill (excludes photo/signature/private)', () => {
    const result = mapPrefillFields('ingreso', 'control', ingresoData)
    expect(result.nombreCliente).toBe('Juan Pérez')
    expect(result.patente).toBe('ABCD12')
    expect(result.marca).toBe('Toyota')
  })

  it('excludes photo field from prefill', () => {
    const result = mapPrefillFields('ingreso', 'control', ingresoData)
    expect('photo' in result).toBe(false)
  })

  it('excludes signature field from prefill', () => {
    const result = mapPrefillFields('ingreso', 'control', ingresoData)
    expect('signature' in result).toBe(false)
  })

  it('excludes private notes from prefill', () => {
    const result = mapPrefillFields('ingreso', 'control', ingresoData)
    expect('notasPrivadas' in result).toBe(false)
  })

  it('returns empty object when source data is empty', () => {
    const result = mapPrefillFields('ingreso', 'control', {})
    expect(result).toEqual({})
  })

  it('EXCLUDED_FIELDS contains photo, signature, notasPrivadas', () => {
    expect(EXCLUDED_FIELDS).toContain('photo')
    expect(EXCLUDED_FIELDS).toContain('signature')
    expect(EXCLUDED_FIELDS).toContain('notasPrivadas')
  })
})

describe('useCrossFormPrefill composable', () => {
  const mockFetch = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('$fetch', mockFetch)
    vi.clearAllMocks()
  })

  it('loadPrefill returns prefill data from previous form draft', async () => {
    mockFetch.mockResolvedValue({
      data: { nombreCliente: 'Maria', patente: 'XY1234', marca: 'Hyundai', photo: 'data...' },
    })
    const { loadPrefill } = useCrossFormPrefill('control')
    const result = await loadPrefill('CALL-001', 'user-1')
    expect(result.nombreCliente).toBe('Maria')
    expect(result.patente).toBe('XY1234')
    // photo must be excluded
    expect('photo' in result).toBe(false)
  })

  it('loadPrefill returns empty object when no previous draft exists', async () => {
    mockFetch.mockResolvedValue({ data: null })
    const { loadPrefill } = useCrossFormPrefill('control')
    const result = await loadPrefill('CALL-001', 'user-1')
    expect(result).toEqual({})
  })

  it('applyPrefill merges prefill into existing form data', () => {
    const { applyPrefill } = useCrossFormPrefill('control')
    const formData: Record<string, unknown> = { kilometraje: 50000 }
    applyPrefill(formData, { nombreCliente: 'Pedro', marca: 'Ford' })
    expect(formData.nombreCliente).toBe('Pedro')
    expect(formData.marca).toBe('Ford')
    expect(formData.kilometraje).toBe(50000) // existing field preserved
  })

  it('applyPrefill does not override existing non-empty fields', () => {
    const { applyPrefill } = useCrossFormPrefill('control')
    const formData: Record<string, unknown> = { nombreCliente: 'Original' }
    applyPrefill(formData, { nombreCliente: 'Override' })
    expect(formData.nombreCliente).toBe('Original')
  })

  it('loadPrefill for ENTREGA uses CONTROL as source', async () => {
    mockFetch.mockResolvedValue({ data: { nombreCliente: 'Ana' } })
    const { loadPrefill } = useCrossFormPrefill('entrega')
    await loadPrefill('CALL-002', 'user-1')
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/control/'),
      expect.any(Object),
    )
  })
})
