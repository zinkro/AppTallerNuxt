import { describe, it, expect } from 'vitest'
import { buildDraftResponse, validateDraftBody } from '../../../../server/api/sbo9/control/draft.post'

describe('control draft.post', () => {
  it('buildDraftResponse returns draftId starting with "control-" and a timestamp', () => {
    const response = buildDraftResponse()
    expect(response.draftId).toMatch(/^control-/)
    expect(typeof response.timestamp).toBe('string')
    expect(new Date(response.timestamp).toISOString()).toBe(response.timestamp)
  })

  it('validateDraftBody returns true when callID is present', () => {
    const body = { callID: 'CALL-001', custmrName: 'Test' }
    expect(validateDraftBody(body)).toBe(true)
  })

  it('validateDraftBody returns false when callID is missing', () => {
    const body = { custmrName: 'Test' }
    expect(validateDraftBody(body)).toBe(false)
  })
})
