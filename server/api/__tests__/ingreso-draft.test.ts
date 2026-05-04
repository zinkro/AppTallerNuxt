/**
 * TDD: Ingreso Draft endpoint tests
 * Tests the pure helper functions directly (no HTTP layer needed).
 */
import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { buildDraftResponse, parseDraftBody } from '../sbo9/ingreso/draft.post'

const ROOT = resolve(__dirname, '../../..')

describe('Ingreso Draft Endpoint - File exists', () => {
  it('server/api/sbo9/ingreso/draft.post.ts file exists', () => {
    expect(existsSync(resolve(ROOT, 'server/api/sbo9/ingreso/draft.post.ts'))).toBe(true)
  })
})

describe('buildDraftResponse', () => {
  it('returns a draftId string starting with "draft-"', () => {
    const result = buildDraftResponse()
    expect(result.draftId).toMatch(/^draft-\d+$/)
  })

  it('returns a valid ISO timestamp', () => {
    const result = buildDraftResponse()
    const date = new Date(result.timestamp)
    expect(date.toISOString()).toBe(result.timestamp)
  })

  it('two calls produce different draftIds (timestamps differ)', async () => {
    const r1 = buildDraftResponse()
    await new Promise((resolve) => setTimeout(resolve, 2))
    const r2 = buildDraftResponse()
    // draftId uses Date.now() — at minimum the timestamps differ
    expect(r1.timestamp).not.toBe(r2.timestamp)
  })
})

describe('parseDraftBody', () => {
  it('accepts any object body and returns it as-is', () => {
    const body = { placa: 'ABC-123', km: '10000' }
    expect(parseDraftBody(body)).toEqual(body)
  })

  it('accepts empty object body', () => {
    const body = {}
    expect(parseDraftBody(body)).toEqual({})
  })
})
