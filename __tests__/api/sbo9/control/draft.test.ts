/**
 * control/draft.post — updated for Phase 3.B real implementation
 * Old stub tests replaced by the new TDD tests in
 * __tests__/server/api/sbo9/control/draft.post.test.ts
 *
 * These smoke tests verify the module still exports correctly.
 */
import { describe, it, expect } from 'vitest'
import { buildDraftId } from '../../../../server/api/sbo9/control/draft.post'

describe('control draft.post — buildDraftId', () => {
  it('buildDraftId returns "draft:CONTROL:{callId}" format', () => {
    const id = buildDraftId('CALL-001')
    expect(id).toBe('draft:CONTROL:CALL-001')
  })

  it('buildDraftId uses the provided callId verbatim', () => {
    const id = buildDraftId('SC-999')
    expect(id).toBe('draft:CONTROL:SC-999')
  })
})
