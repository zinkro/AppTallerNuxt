/**
 * TDD: Health endpoint tests
 * Tests the buildHealthResponse pure function directly.
 */
import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { buildHealthResponse } from '../health.get'

const ROOT = resolve(__dirname, '../../..')

describe('Health Endpoint - File exists', () => {
  it('server/api/health.get.ts file exists', () => {
    const filePath = resolve(ROOT, 'server/api/health.get.ts')
    expect(existsSync(filePath)).toBe(true)
  })
})

describe('Health Endpoint - Response shape', () => {
  it('returns status ok', () => {
    const result = buildHealthResponse()
    expect(result.status).toBe('ok')
  })

  it('returns app name AppTallerNuxt', () => {
    const result = buildHealthResponse()
    expect(result.app).toBe('AppTallerNuxt')
  })

  it('returns version 1.0.0-phase-1', () => {
    const result = buildHealthResponse()
    expect(result.version).toBe('1.0.0-phase-1')
  })

  it('returns uptime as non-negative number', () => {
    const result = buildHealthResponse()
    expect(typeof result.uptime).toBe('number')
    expect(result.uptime).toBeGreaterThanOrEqual(0)
  })

  it('returns valid ISO 8601 timestamp', () => {
    const result = buildHealthResponse()
    const date = new Date(result.timestamp)
    expect(date.toISOString()).toBe(result.timestamp)
  })

  it('returns environment field as valid value', () => {
    const result = buildHealthResponse()
    expect(['development', 'production', 'test']).toContain(result.environment)
  })
})
