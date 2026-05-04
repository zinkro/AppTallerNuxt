import { describe, it, expect } from 'vitest'
import {
  fieldDefinitions,
  ingresoFormSchema,
  stepSchemas,
  defaultFormValues,
} from '../../utils/ingresoFieldDefinitions'

// Minimal valid form data for testing
const validFormData = {
  // Step 1 — all strings (read-only)
  docEntry: 'DOC-001',
  docStatus: 'O',
  docDate: '2026-05-01',
  cardCode: 'C001',
  cardName: 'Cliente Test',
  itemCode: 'IT001',
  itemName: 'Toyota Corolla',
  serialNumber: 'SN001',
  km: '50000',
  color: 'Blanco',
  year: '2020',
  placa: 'ABC-123',
  vin: '1HGBH41JXMN109186',

  // Step 2 — tablero
  tableroCondicion: 8,
  tableroLimpieza: 7,
  tablerodanos: 2,
  tableroFoto: null,

  // Step 3 — accesorios
  accesorios: { rueda_repuesto: 'si', gato: 'no', kit_herramientas: 'ninguno' },
  accesorioComentarios: {},

  // Step 4 — inspección
  inspeccionChecks: {},
  carroceriaDiagrama: null,
  parabrisasDiagrama: null,
  inspeccionFotos: [],

  // Step 5 — aceptación
  aceptacionEmail: 'cliente@test.com',
  aceptacionNombre: 'Juan Test',
  aceptacionComentario: '',
  firma: null,
}

describe('ingresoFieldDefinitions', () => {
  // ─── fieldDefinitions array ────────────────────────────────────────────────

  it('exports fieldDefinitions array with at least 20 entries', () => {
    expect(Array.isArray(fieldDefinitions)).toBe(true)
    expect(fieldDefinitions.length).toBeGreaterThanOrEqual(20)
  })

  it('each field definition has required name and label properties', () => {
    for (const field of fieldDefinitions) {
      expect(typeof field.name).toBe('string')
      expect(field.name.length).toBeGreaterThan(0)
      expect(typeof field.label).toBe('string')
      expect(field.label.length).toBeGreaterThan(0)
    }
  })

  it('step 1 fields are marked as readonly', () => {
    const step1Fields = fieldDefinitions.filter((f) => f.step === 1)
    expect(step1Fields.length).toBeGreaterThan(0)
    for (const field of step1Fields) {
      expect(field.readonly).toBe(true)
    }
  })

  it('step 2 fields include tableroCondicion, tableroLimpieza, tablerodanos', () => {
    const step2Fields = fieldDefinitions.filter((f) => f.step === 2)
    const names = step2Fields.map((f) => f.name)
    expect(names).toContain('tableroCondicion')
    expect(names).toContain('tableroLimpieza')
    expect(names).toContain('tablerodanos')
  })

  // ─── defaultFormValues ─────────────────────────────────────────────────────

  it('defaultFormValues has empty strings for step 1 fields', () => {
    expect(defaultFormValues.docEntry).toBe('')
    expect(defaultFormValues.vin).toBe('')
  })

  it('defaultFormValues has 0 for numeric tablero fields', () => {
    expect(defaultFormValues.tableroCondicion).toBe(0)
    expect(defaultFormValues.tableroLimpieza).toBe(0)
  })

  // ─── ingresoFormSchema ─────────────────────────────────────────────────────

  it('full schema validates correct form data', () => {
    const result = ingresoFormSchema.safeParse(validFormData)
    expect(result.success).toBe(true)
  })

  it('schema rejects email with invalid format', () => {
    const data = { ...validFormData, aceptacionEmail: 'not-an-email' }
    const result = ingresoFormSchema.safeParse(data)
    expect(result.success).toBe(false)
    if (!result.success) {
      const emailError = result.error.issues.find((i) => i.path.includes('aceptacionEmail'))
      expect(emailError).toBeDefined()
    }
  })

  it('schema rejects tableroCondicion above 10', () => {
    const data = { ...validFormData, tableroCondicion: 15 }
    const result = ingresoFormSchema.safeParse(data)
    expect(result.success).toBe(false)
    if (!result.success) {
      const rangeError = result.error.issues.find((i) => i.path.includes('tableroCondicion'))
      expect(rangeError).toBeDefined()
    }
  })

  it('schema rejects tableroCondicion below 0', () => {
    const data = { ...validFormData, tableroCondicion: -1 }
    const result = ingresoFormSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  // ─── stepSchemas ──────────────────────────────────────────────────────────

  it('stepSchemas has entries for steps 1 through 5', () => {
    expect(stepSchemas[1]).toBeDefined()
    expect(stepSchemas[2]).toBeDefined()
    expect(stepSchemas[3]).toBeDefined()
    expect(stepSchemas[4]).toBeDefined()
    expect(stepSchemas[5]).toBeDefined()
  })

  it('stepSchemas[2] validates tablero data correctly', () => {
    const step2Data = {
      tableroCondicion: 5,
      tableroLimpieza: 5,
      tablerodanos: 5,
    }
    const result = stepSchemas[2].safeParse(step2Data)
    expect(result.success).toBe(true)
  })

  it('stepSchemas[2] rejects invalid tablero range', () => {
    const step2Data = {
      tableroCondicion: 11,
      tableroLimpieza: 5,
      tablerodanos: 5,
    }
    const result = stepSchemas[2].safeParse(step2Data)
    expect(result.success).toBe(false)
  })

  it('stepSchemas[5] validates aceptacion with valid email', () => {
    const step5Data = {
      aceptacionEmail: 'test@example.com',
      aceptacionNombre: 'Juan',
      aceptacionComentario: '',
    }
    const result = stepSchemas[5].safeParse(step5Data)
    expect(result.success).toBe(true)
  })

  it('stepSchemas[5] rejects aceptacion with invalid email', () => {
    const step5Data = {
      aceptacionEmail: 'bad-email',
      aceptacionNombre: 'Juan',
      aceptacionComentario: '',
    }
    const result = stepSchemas[5].safeParse(step5Data)
    expect(result.success).toBe(false)
  })
})
