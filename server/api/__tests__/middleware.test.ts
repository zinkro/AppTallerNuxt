/**
 * TDD: sbo9 Auth Middleware Stub tests
 */
import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { validateAuthToken, buildRequestLog } from '../sbo9/_middleware'

const ROOT = resolve(__dirname, '../../..')

describe('sbo9 Middleware - File exists', () => {
  it('server/api/sbo9/_middleware.ts file exists', () => {
    const filePath = resolve(ROOT, 'server/api/sbo9/_middleware.ts')
    expect(existsSync(filePath)).toBe(true)
  })
})

describe('sbo9 Middleware - Auth validation', () => {
  it('throws 401 error when token is undefined', () => {
    expect(() => validateAuthToken(undefined)).toThrowError()
    try {
      validateAuthToken(undefined)
    } catch (err: unknown) {
      const httpError = err as { statusCode?: number }
      expect(httpError.statusCode).toBe(401)
    }
  })

  it('throws 401 error when token is null', () => {
    expect(() => validateAuthToken(null as unknown as string)).toThrowError()
    try {
      validateAuthToken(null as unknown as string)
    } catch (err: unknown) {
      const httpError = err as { statusCode?: number }
      expect(httpError.statusCode).toBe(401)
    }
  })

  it('does not throw when token is a non-empty string', () => {
    expect(() => validateAuthToken('valid-token-abc123')).not.toThrow()
  })

  it('does not throw when token is a short token', () => {
    expect(() => validateAuthToken('x')).not.toThrow()
  })
})

describe('sbo9 Middleware - Request logging', () => {
  it('builds log message containing method and path', () => {
    const log = buildRequestLog('GET', '/api/sbo9/documents/1/100', 'token-abc123')
    expect(log).toContain('GET')
    expect(log).toContain('/api/sbo9/documents/1/100')
  })

  it('truncates token to 10 chars in log message', () => {
    const token = 'secret-token-full-value'
    const log = buildRequestLog('POST', '/api/sbo9/x', token)
    expect(log).toContain(token.slice(0, 10))
    expect(log).not.toContain(token) // full token must not appear
  })
})
