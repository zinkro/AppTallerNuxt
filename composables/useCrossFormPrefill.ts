/**
 * useCrossFormPrefill — Phase 4 PR2
 * Loads and maps prefill data from previous form to current form.
 */

export type FormType = 'ingreso' | 'control' | 'entrega' | 'cierre'

const FORM_ORDER: FormType[] = ['ingreso', 'control', 'entrega', 'cierre']

/**
 * Fields that must never be prefilled (files, private data).
 */
export const EXCLUDED_FIELDS: readonly string[] = [
  'photo',
  'signature',
  'notasPrivadas',
  'privateNotes',
  'internalNotes',
]

/**
 * Pure function — returns a prefill-safe copy of sourceData for the target form.
 * Removes excluded fields; callers can further filter by target form requirements.
 */
export function mapPrefillFields(
  _sourceForm: FormType,
  _targetForm: FormType,
  sourceData: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(sourceData)) {
    if (!EXCLUDED_FIELDS.includes(key)) {
      result[key] = value
    }
  }
  return result
}

/**
 * Composable — loads prefill data from the previous form's draft.
 */
export function useCrossFormPrefill(currentForm: FormType) {
  const idx = FORM_ORDER.indexOf(currentForm)
  const previousForm: FormType | null = idx > 0 ? FORM_ORDER[idx - 1] : null

  async function loadPrefill(callId: string, userId: string): Promise<Record<string, unknown>> {
    if (!previousForm) return {}

    const response = await ($fetch as (url: string, opts?: unknown) => Promise<unknown>)(`/api/sbo9/${previousForm}/draft.get`, {
      query: { callId, userId },
    })

    const rawData = response?.data
    if (!rawData || typeof rawData !== 'object') return {}

    return mapPrefillFields(previousForm, currentForm, rawData as Record<string, unknown>)
  }

  function applyPrefill(
    formData: Record<string, unknown>,
    prefill: Record<string, unknown>,
  ): void {
    for (const [key, value] of Object.entries(prefill)) {
      // Do not overwrite existing non-empty fields
      const existing = formData[key]
      if (existing === undefined || existing === null || existing === '') {
        formData[key] = value
      }
    }
  }

  return { loadPrefill, applyPrefill }
}
