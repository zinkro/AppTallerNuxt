/**
 * Phase 4 PR1 — Sequencing types
 * Note: FormState here ('not_started' | 'draft' | 'submitted' | 'failed') is distinct
 * from the Phase 3 FormState ('draft' | 'submitted' | 'pending') in sbo9.ts.
 */

export type FormState = 'not_started' | 'draft' | 'submitted' | 'failed'

export type SequenceState = Record<'ingreso' | 'control' | 'entrega' | 'cierre', FormState>

export type SequenceTransition = {
  from: FormState
  to: FormState
  action: 'save_draft' | 'submit' | 'load_draft' | 'retry'
}
