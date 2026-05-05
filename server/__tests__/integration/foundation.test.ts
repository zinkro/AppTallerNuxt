/**
 * Phase 3.0 Foundation — Integration Tests
 *
 * Tests complete flows combining sbo9Client + redisClient + pdfGenerator.
 * All external I/O is mocked (no real HTTP, no real Redis).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { makeSbo9Stub, serviceCallSuccess, adjuntosSuccess } from '../mocks/sbo9Handlers'

// ─── Redis mock (same pattern as unit tests) ──────────────────────────────────

const mockGet = vi.fn()
const mockSet = vi.fn()
const mockDel = vi.fn()

vi.mock('ioredis', () => {
  function RedisMock() {
    return { get: mockGet, set: mockSet, del: mockDel, status: 'ready' }
  }
  return { default: RedisMock, Redis: RedisMock }
})

beforeEach(() => {
  vi.stubEnv('REDIS_URL', 'redis://localhost:6379')
  vi.stubEnv('SBO9_API_URL', 'http://sbo9-test.local/api')
  vi.stubEnv('SBO9_API_SECRET', 'test-secret')
  mockGet.mockReset()
  mockSet.mockReset()
  mockDel.mockReset()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetModules()
})

// ─── sbo9Client integration ───────────────────────────────────────────────────

describe('Integration — sbo9Client', () => {
  it('getServiceCall returns ServiceCall from mocked fixture', async () => {
    vi.stubGlobal('$fetch', makeSbo9Stub('SUCCESS'))

    const { getServiceCall } = await import('../../utils/sbo9Client')
    const result = await getServiceCall('SC-001')

    expect(result.callId).toBe(serviceCallSuccess.callId)
    expect(result.clientName).toBe(serviceCallSuccess.clientName)
    expect(result.vehiclePlate).toBe(serviceCallSuccess.vehiclePlate)
  })

  it('getServiceCall throws SBO9APIError NOT_FOUND on 404', async () => {
    vi.stubGlobal('$fetch', makeSbo9Stub('NOT_FOUND'))

    const { getServiceCall } = await import('../../utils/sbo9Client')
    const err = await getServiceCall('SC-MISSING').catch((e) => e)

    expect(err).toMatchObject({ name: 'SBO9APIError', code: 'NOT_FOUND' })
  })

  it('uploadAttachment returns success fixture', async () => {
    vi.stubGlobal('$fetch', makeSbo9Stub('SUCCESS'))

    const { uploadAttachment } = await import('../../utils/sbo9Client')
    const pdfBuf = Buffer.from('fake-pdf-content')
    const result = await uploadAttachment('SC-001', pdfBuf, 'PDF')

    expect(result.success).toBe(adjuntosSuccess.success)
  })

  it('retries on 502 and exhausts with RETRY_EXHAUSTED', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('$fetch', makeSbo9Stub('BAD_GATEWAY'))

    const { getServiceCall } = await import('../../utils/sbo9Client')
    const resultPromise = getServiceCall('SC-001').catch((e) => e)

    await vi.advanceTimersByTimeAsync(500)
    await vi.advanceTimersByTimeAsync(1000)
    await vi.advanceTimersByTimeAsync(2000)

    const err = await resultPromise
    expect(err).toMatchObject({ name: 'SBO9APIError', code: 'RETRY_EXHAUSTED' })
  })
})

// ─── redisClient integration ──────────────────────────────────────────────────

describe('Integration — redisClient', () => {
  it('saveDraft + loadDraft roundtrip works', async () => {
    const draftData = { plate: 'AB1234', mileage: 45000, form: 'INGRESO' }
    mockSet.mockResolvedValueOnce('OK')
    mockGet.mockResolvedValueOnce(JSON.stringify(draftData))

    const { saveDraft, loadDraft } = await import('../../utils/redisClient')
    await saveDraft('draft:INGRESO:SC-001:user1', draftData)
    const loaded = await loadDraft('draft:INGRESO:SC-001:user1')

    expect(loaded).toEqual(draftData)
    expect(mockSet).toHaveBeenCalledOnce()
    expect(mockGet).toHaveBeenCalledOnce()
  })

  it('deleteDraft removes the key', async () => {
    mockDel.mockResolvedValueOnce(1)
    mockGet.mockResolvedValueOnce(null)

    const { deleteDraft, loadDraft } = await import('../../utils/redisClient')
    await deleteDraft('draft:INGRESO:SC-001:user1')
    const result = await loadDraft('draft:INGRESO:SC-001:user1')

    expect(result).toBeNull()
    expect(mockDel).toHaveBeenCalledWith('draft:INGRESO:SC-001:user1')
  })

  it('graceful fallback when REDIS_URL is missing', async () => {
    vi.stubEnv('REDIS_URL', '')

    const { saveDraft, loadDraft, deleteDraft } = await import('../../utils/redisClient')
    await expect(saveDraft('k', { x: 1 })).resolves.toBeUndefined()
    expect(await loadDraft('k')).toBeNull()
    await expect(deleteDraft('k')).resolves.toBeUndefined()
  })
})

// ─── pdfGenerator integration ─────────────────────────────────────────────────

describe('Integration — pdfGenerator', () => {
  it('all 4 form methods produce valid non-empty Buffers', async () => {
    const {
      generateIngresoReceipt,
      generateControlReport,
      generateEntregaReceipt,
      generateCierreReport,
    } = await import('../../utils/pdfGenerator')

    const [ingreso, control, entrega, cierre] = await Promise.all([
      generateIngresoReceipt({ callId: 'SC-001', clientName: 'Juan Pérez' }),
      generateControlReport({ callId: 'SC-001', findings: 'Normal' }),
      generateEntregaReceipt({ callId: 'SC-001', totalAmount: 150000 }),
      generateCierreReport({ callId: 'SC-001', finalStatus: 'Completed' }),
    ])

    expect(ingreso).toBeInstanceOf(Buffer)
    expect(control).toBeInstanceOf(Buffer)
    expect(entrega).toBeInstanceOf(Buffer)
    expect(cierre).toBeInstanceOf(Buffer)

    expect(ingreso.length).toBeGreaterThan(500)
    expect(control.length).toBeGreaterThan(500)
    expect(entrega.length).toBeGreaterThan(500)
    expect(cierre.length).toBeGreaterThan(500)
  })

  it('PDF buffer starts with %PDF- magic bytes', async () => {
    const { generateIngresoReceipt } = await import('../../utils/pdfGenerator')
    const buf = await generateIngresoReceipt({ callId: 'SC-001' })

    // PDF magic bytes: "%PDF-"
    expect(buf.slice(0, 5).toString('ascii')).toBe('%PDF-')
  })

  it('generates distinct PDFs for different form types', async () => {
    const { generateIngresoReceipt, generateEntregaReceipt } = await import(
      '../../utils/pdfGenerator'
    )
    const a = await generateIngresoReceipt({ callId: 'SC-001' })
    const b = await generateEntregaReceipt({ callId: 'SC-001' })

    expect(a.equals(b)).toBe(false)
  })
})

// ─── Combined flow: sbo9Client → pdfGenerator → uploadAttachment ──────────────

describe('Integration — full submit flow', () => {
  it('fetches service call, generates PDF, uploads attachment', async () => {
    const fetchStub = makeSbo9Stub('SUCCESS')
    vi.stubGlobal('$fetch', fetchStub)
    mockSet.mockResolvedValue('OK')

    const { getServiceCall, uploadAttachment } = await import('../../utils/sbo9Client')
    const { generateIngresoReceipt } = await import('../../utils/pdfGenerator')
    const { saveDraft } = await import('../../utils/redisClient')

    // Step 1: Get service call
    const sc = await getServiceCall('SC-001')
    expect(sc.callId).toBe('SC-001')

    // Step 2: Save draft
    await saveDraft(`draft:INGRESO:${sc.callId}:user1`, { mileage: sc.mileage })
    // Circuit breaker recordSuccess also calls redis.set — at least 1 call expected
    expect(mockSet).toHaveBeenCalled()

    // Step 3: Generate PDF
    const pdfBuf = await generateIngresoReceipt({
      callId: sc.callId,
      clientName: sc.clientName,
      vehiclePlate: sc.vehiclePlate,
      mileage: sc.mileage,
    })
    expect(pdfBuf).toBeInstanceOf(Buffer)
    expect(pdfBuf.length).toBeGreaterThan(500)

    // Step 4: Upload attachment
    const uploadResult = await uploadAttachment(sc.callId, pdfBuf, 'PDF')
    expect(uploadResult.success).toBe(true)

    // Verify $fetch was called: 1x getServiceCall + 1x uploadAttachment = 2
    expect(fetchStub).toHaveBeenCalledTimes(2)
  })
})
