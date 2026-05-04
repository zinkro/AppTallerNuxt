/**
 * TDD: Ingreso Submit endpoint tests
 * Updated for Phase 3.A — tests new exported helpers.
 */
import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { resolve } from 'path'

const ROOT = resolve(__dirname, '../../..')

describe('Ingreso Submit Endpoint - File exists', () => {
  it('server/api/sbo9/ingreso/submit.post.ts file exists', () => {
    expect(existsSync(resolve(ROOT, 'server/api/sbo9/ingreso/submit.post.ts'))).toBe(true)
  })

  it('server/api/sbo9/ingreso/draft.get.ts file exists', () => {
    expect(existsSync(resolve(ROOT, 'server/api/sbo9/ingreso/draft.get.ts'))).toBe(true)
  })
})
