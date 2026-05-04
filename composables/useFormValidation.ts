import { reactive, computed, type Ref } from 'vue'
import type { ZodTypeAny } from 'zod'

export interface FormValidation {
  /** Get the error message for a specific field */
  getFieldError(fieldName: string): string | undefined
  /** Set an error message for a specific field */
  setFieldError(fieldName: string, message: string): void
  /** Clear the error for a specific field */
  clearFieldError(fieldName: string): void
  /** Validate a single field value against a schema */
  validateField(fieldName: string, value: unknown, schema: ZodTypeAny): Promise<boolean>
  /** Validate all fields for a step */
  validateStep(
    stepIndex: number,
    data: Record<string, unknown>,
    schema: ZodTypeAny,
  ): Promise<boolean>
  /** Get all current errors */
  getAllErrors(): Record<string, string>
  /** Reactive flag: true when there are no errors */
  isValid: Ref<boolean>
}

/**
 * useFormValidation — lightweight validation layer wrapping zod schemas.
 * Maintains a reactive error map. Integrates with step schemas from
 * ingresoFieldDefinitions. Designed to be used alongside the Pinia store.
 */
export function useFormValidation(): FormValidation {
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
    // Build a minimal object with only this field and parse a partial schema
    const singleFieldSchema = schema.pick?.({ [fieldName]: true }) ?? schema
    const obj = { [fieldName]: value }
    const result = singleFieldSchema.safeParse(obj)
    if (result.success) {
      clearFieldError(fieldName)
      return true
    }
    // Find the error specific to this field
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
      // Clear any step-related errors that are now valid
      for (const key of Object.keys(data)) {
        clearFieldError(key)
      }
      return true
    }
    // Map zod errors to field errors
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
