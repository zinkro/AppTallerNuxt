/**
 * TDD: Ingreso Draft endpoint tests
 * Updated for Phase 3.A — tests new exported helpers.
 */
import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { buildDraftId } from '../sbo9/ingreso/draft.post'

const ROOT = resolve(__dirname, '../../..')

describe('Ingreso Draft Endpoint - File exists', () => {
  it('server/api/sbo9/ingreso/draft.post.ts file exists', () => {
    expect(existsSync(resolve(ROOT, 'server/api/sbo9/ingreso/draft.post.ts'))).toBe(true)
  })
})

describe('buildDraftId', () => {
  it('returns a draftId string with INGRESO prefix', () => {
    const result = buildDraftId('CALL-001')
    expect(result).toBe('draft:INGRESO:CALL-001')
  })

  it('includes the callId verbatim', () => {
    const result = buildDraftId('MY-TEST-CALL')
    expect(result).toMatch(/MY-TEST-CALL/)
  })

  it('two different callIds produce different draftIds', () => {
    const r1 = buildDraftId('CALL-AAA')
    const r2 = buildDraftId('CALL-BBB')
    expect(r1).not.toBe(r2)
  })
})
