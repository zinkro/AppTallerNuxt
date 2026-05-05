import { reactive, computed, type Ref } from 'vue'
import type { ZodTypeAny, ZodObject, ZodRawShape } from 'zod'
import type { FormStep, ValidationResult, FieldError } from '../server/utils/types/validation'
import { ingresoSchema, ingresoStepSchemas } from './schemas/ingresoSchema'
import { controlSchema, controlStepSchemas } from './schemas/controlSchema'
import { entregaSchema, entregaStepSchemas } from './schemas/entregaSchema'
import { cierreSchema, cierreStepSchemas } from './schemas/cierreSchema'

// ─── Legacy interface (preserved for backward compatibility) ───────────────────

export interface FormValidation {
  getFieldError(fieldName: string): string | undefined
  setFieldError(fieldName: string, message: string): void
  clearFieldError(fieldName: string): void
  validateField(fieldName: string, value: unknown, schema: ZodTypeAny): Promise<boolean>
  validateStep(
    stepIndex: number,
    data: Record<string, unknown>,
    schema: ZodTypeAny,
  ): Promise<boolean>
  getAllErrors(): Record<string, string>
  isValid: Ref<boolean>
}

// ─── Extended interface (Phase 4 per-form API) ─────────────────────────────────

export interface PerFormValidation {
  validateForm(data: Record<string, unknown>): Promise<ValidationResult>
  validateStep(step: FormStep, data: Record<string, unknown>): Promise<ValidationResult>
  validateField(field: string, value: unknown): Promise<{ valid: boolean; message?: string }>
  getStepSchema(step: FormStep): ZodObject<ZodRawShape>
}

// ─── Registry ─────────────────────────────────────────────────────────────────

type FormName = 'ingreso' | 'control' | 'entrega' | 'cierre'

const formSchemas: Record<FormName, ZodObject<ZodRawShape>> = {
  ingreso: ingresoSchema,
  control: controlSchema,
  entrega: entregaSchema,
  cierre: cierreSchema,
}

const formStepSchemas: Record<FormName, Record<number, ZodObject<ZodRawShape>>> = {
  ingreso: ingresoStepSchemas,
  control: controlStepSchemas,
  entrega: entregaStepSchemas,
  cierre: cierreStepSchemas,
}

// ─── Helper: zod result → ValidationResult ────────────────────────────────────

function toValidationResult(result: ReturnType<ZodObject<ZodRawShape>['safeParse']>): ValidationResult {
  if (result.success) return { valid: true, errors: [] }
  const errors: FieldError[] = result.error.issues.map(issue => ({
    field: String(issue.path[0] ?? '_root'),
    message: issue.message,
  }))
  return { valid: false, errors }
}

// ─── Overloads ────────────────────────────────────────────────────────────────

export function useFormValidation(form: FormName): PerFormValidation
export function useFormValidation(): FormValidation
export function useFormValidation(form?: FormName): FormValidation | PerFormValidation {
  if (form) {
    return buildPerFormValidation(form)
  }
  return buildLegacyValidation()
}

// ─── Per-form implementation ──────────────────────────────────────────────────

function buildPerFormValidation(form: FormName): PerFormValidation {
  const fullSchema = formSchemas[form]
  const stepSchemas = formStepSchemas[form]

  function getStepSchema(step: FormStep): ZodObject<ZodRawShape> {
    return stepSchemas[step] ?? fullSchema
  }

  async function validateForm(data: Record<string, unknown>): Promise<ValidationResult> {
    return toValidationResult(fullSchema.safeParse(data))
  }

  async function validateStep(step: FormStep, data: Record<string, unknown>): Promise<ValidationResult> {
    const schema = getStepSchema(step)
    return toValidationResult(schema.safeParse(data))
  }

  async function validateField(field: string, value: unknown): Promise<{ valid: boolean; message?: string }> {
    // Build a partial schema with just this field from the full schema
    const shape = fullSchema.shape
    if (!(field in shape)) return { valid: true }
    const fieldSchema = shape[field as keyof typeof shape]
    const result = fieldSchema.safeParse(value)
    if (result.success) return { valid: true }
    return { valid: false, message: result.error.issues[0]?.message }
  }

  return { validateForm, validateStep, validateField, getStepSchema }
}

// ─── Legacy implementation (unchanged) ───────────────────────────────────────

function buildLegacyValidation(): FormValidation {
  const errors = reactive<Record<string, string>>({})
  const isValid = computed(() => Object.keys(errors).length === 0)

  function getFieldError(fieldName: string): string | undefined {
    return errors[fieldName]
  }

  function setFieldError(fieldName: string, message: string): void {
    errors[fieldName] = message
  }

  function clearFieldError(fieldName: string): void {
    delete errors[fieldName]
  }

  function getAllErrors(): Record<string, string> {
    return { ...errors }
  }

  async function validateField(
    fieldName: string,
    value: unknown,
    schema: ZodTypeAny,
  ): Promise<boolean> {
    const singleFieldSchema = schema.pick?.({ [fieldName]: true }) ?? schema
    const obj = { [fieldName]: value }
    const result = singleFieldSchema.safeParse(obj)
    if (result.success) {
      clearFieldError(fieldName)
      return true
    }
    const fieldError = result.error.issues.find((i: { path: (string | number)[] }) =>
      i.path.includes(fieldName),
    )
    if (fieldError) {
      setFieldError(fieldName, fieldError.message)
    }
    return false
  }

  async function validateStep(
    _stepIndex: number,
    data: Record<string, unknown>,
    schema: ZodTypeAny,
  ): Promise<boolean> {
    const result = schema.safeParse(data)
    if (result.success) {
      for (const key of Object.keys(data)) {
        clearFieldError(key)
      }
      return true
    }
    for (const issue of result.error.issues) {
      const fieldName = issue.path[0] as string
      if (fieldName) {
        setFieldError(fieldName, issue.message)
      }
    }
    return false
  }

  return {
    getFieldError,
    setFieldError,
    clearFieldError,
    validateField,
    validateStep,
    getAllErrors,
    isValid: isValid as Ref<boolean>,
  }
}
