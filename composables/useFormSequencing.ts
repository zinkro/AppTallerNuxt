/**
 * useFormSequencing — Phase 4 PR2
 * Enforces INGRESO → CONTROL → ENTREGA → CIERRE order.
 */

export type FormType = 'ingreso' | 'control' | 'entrega' | 'cierre'

export interface SequenceCheckResult {
  allowed: boolean
  redirectTo?: string
  reason?: string
}

const FORM_ORDER: FormType[] = ['ingreso', 'control', 'entrega', 'cierre']

const FORM_ROUTES: Record<FormType, string> = {
  ingreso: '/ingreso',
  control: '/control',
  entrega: '/entrega',
  cierre: '/cierre',
}

export function useFormSequencing(currentForm: FormType) {
  function getCurrentFormIndex(): number {
    return FORM_ORDER.indexOf(currentForm)
  }

  function canGoBackward(): boolean {
    return getCurrentFormIndex() > 0
  }

  async function checkSequence(callId: string, userId: string): Promise<SequenceCheckResult> {
    const idx = getCurrentFormIndex()

    // First form has no prerequisites
    if (idx === 0) {
      return { allowed: true }
    }

    // Check that the previous form was submitted
    const previousForm = FORM_ORDER[idx - 1]
    const draftData = await ($fetch as (url: string, opts?: unknown) => Promise<{status?: string} | null>)(`/api/sbo9/${previousForm}/draft.get`, {
      query: { callId, userId },
    })

    if (draftData?.status === 'submitted') {
      return { allowed: true }
    }

    return {
      allowed: false,
      redirectTo: FORM_ROUTES[previousForm],
      reason: `Form "${previousForm}" must be submitted before accessing "${currentForm}"`,
    }
  }

  async function markFormSubmitted(): Promise<void> {
    // No-op stub — real implementation updates Redis via submit endpoint
  }

  return { checkSequence, markFormSubmitted, getCurrentFormIndex, canGoBackward }
}
