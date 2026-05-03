/**
 * TDD: Readiness endpoint tests
 * Tests the buildReadyResponse pure function directly.
 */
import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { buildReadyResponse } from '../ready.get'

const ROOT = resolve(__dirname, '../../..')

describe('Readiness Endpoint - File exists', () => {
  it('server/api/ready.get.ts file exists', () => {
    const filePath = resolve(ROOT, 'server/api/ready.get.ts')
    expect(existsSync(filePath)).toBe(true)
  })
})

describe('Readiness Endpoint - Response shape', () => {
  it('returns ready true', async () => {
    const result = await buildReadyResponse()
    expect(result.ready).toBe(true)
  })

  it('returns app healthy', async () => {
    const result = await buildReadyResponse()
    expect(result.app).toBe('healthy')
  })

  it('indicates cache is disabled for Phase 3', async () => {
    const result = await buildReadyResponse()
    expect(result.cache).toContain('disabled')
    expect(result.cache).toContain('Phase 3')
  })

  it('indicates database is disabled for Phase 3', async () => {
    const result = await buildReadyResponse()
    expect(result.database).toContain('disabled')
    expect(result.database).toContain('Phase 3')
  })

  it('returns a valid ISO 8601 timestamp', async () => {
    const result = await buildReadyResponse()
    const date = new Date(result.timestamp)
    expect(date.toISOString()).toBe(result.timestamp)
  })
})
