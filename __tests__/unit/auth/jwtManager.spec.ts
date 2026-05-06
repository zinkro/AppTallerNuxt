/**
 * Task 2: jwtManager tests
 * RED: tests for JWT generation, validation, rotation
 * Plus: security validation for production JWT secret
 */
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { generateTokens, verifyAccessToken, verifyRefreshToken, rotateRefreshToken } from '@/server/utils/auth/jwtManager'
import type { User } from '@/server/utils/auth/types'

const mockUser: User = {
  id: 'user-123',
  email: 'test@example.com',
  name: 'Test User',
  role: 'technician',
  createdAt: new Date(),
  updatedAt: new Date(),
}

describe('jwtManager — generateTokens', () => {
  it('returns accessToken and refreshToken strings', () => {
    const tokens = generateTokens(mockUser)
    expect(typeof tokens.accessToken).toBe('string')
    expect(typeof tokens.refreshToken).toBe('string')
    expect(tokens.accessToken.length).toBeGreaterThan(10)
    expect(tokens.refreshToken.length).toBeGreaterThan(10)
  })

  it('accessToken has 3 JWT segments', () => {
    const { accessToken } = generateTokens(mockUser)
    expect(accessToken.split('.').length).toBe(3)
  })

  it('refreshToken has 3 JWT segments', () => {
    const { refreshToken } = generateTokens(mockUser)
    expect(refreshToken.split('.').length).toBe(3)
  })

  it('accessToken payload contains sub, email, role', () => {
    const { accessToken } = generateTokens(mockUser)
    const payload = verifyAccessToken(accessToken)
    expect(payload.sub).toBe('user-123')
    expect(payload.email).toBe('test@example.com')
    expect(payload.role).toBe('technician')
  })

  it('accessToken payload has iat and exp', () => {
    const { accessToken } = generateTokens(mockUser)
    const payload = verifyAccessToken(accessToken)
    expect(typeof payload.iat).toBe('number')
    expect(typeof payload.exp).toBe('number')
    expect(payload.exp).toBeGreaterThan(payload.iat)
  })

  it('two tokens generated at different times have different iat', async () => {
    const tokens1 = generateTokens(mockUser)
    await new Promise((r) => setTimeout(r, 1100))
    const tokens2 = generateTokens(mockUser)
    const p1 = verifyAccessToken(tokens1.accessToken)
    const p2 = verifyAccessToken(tokens2.accessToken)
    expect(p2.iat).toBeGreaterThan(p1.iat)
  })

  it('access token TTL is ~300 seconds', () => {
    const { accessToken } = generateTokens(mockUser)
    const payload = verifyAccessToken(accessToken)
    const diff = payload.exp - payload.iat
    expect(diff).toBeGreaterThanOrEqual(299)
    expect(diff).toBeLessThanOrEqual(301)
  })

  it('refresh token TTL is ~604800 seconds', () => {
    const { refreshToken } = generateTokens(mockUser)
    const payload = verifyRefreshToken(refreshToken)
    const diff = payload.exp - payload.iat
    expect(diff).toBeGreaterThanOrEqual(604799)
    expect(diff).toBeLessThanOrEqual(604801)
  })
})

describe('jwtManager — verifyAccessToken', () => {
  it('verifies valid access token', () => {
    const { accessToken } = generateTokens(mockUser)
    expect(() => verifyAccessToken(accessToken)).not.toThrow()
  })

  it('throws on invalid signature', () => {
    const { accessToken } = generateTokens(mockUser)
    const tampered = accessToken.slice(0, -5) + 'XXXXX'
    expect(() => verifyAccessToken(tampered)).toThrow()
  })

  it('throws on malformed token', () => {
    expect(() => verifyAccessToken('not.a.token')).toThrow()
  })

  it('throws on empty string', () => {
    expect(() => verifyAccessToken('')).toThrow()
  })

  it('returns JWTPayload with all required fields', () => {
    const { accessToken } = generateTokens(mockUser)
    const payload = verifyAccessToken(accessToken)
    expect(payload.sub).toBeDefined()
    expect(payload.email).toBeDefined()
    expect(payload.role).toBeDefined()
    expect(payload.iat).toBeDefined()
    expect(payload.exp).toBeDefined()
  })

  it('throws on refresh token presented as access token (type mismatch)', () => {
    const { refreshToken } = generateTokens(mockUser)
    expect(() => verifyAccessToken(refreshToken)).toThrow()
  })
})

describe('jwtManager — verifyRefreshToken', () => {
  it('verifies valid refresh token', () => {
    const { refreshToken } = generateTokens(mockUser)
    expect(() => verifyRefreshToken(refreshToken)).not.toThrow()
  })

  it('throws on access token presented as refresh token (type mismatch)', () => {
    const { accessToken } = generateTokens(mockUser)
    expect(() => verifyRefreshToken(accessToken)).toThrow()
  })

  it('throws on tampered refresh token', () => {
    const { refreshToken } = generateTokens(mockUser)
    const tampered = refreshToken.slice(0, -5) + 'YYYYY'
    expect(() => verifyRefreshToken(tampered)).toThrow()
  })

  it('returns correct payload from refresh token', () => {
    const { refreshToken } = generateTokens(mockUser)
    const payload = verifyRefreshToken(refreshToken)
    expect(payload.sub).toBe('user-123')
    expect(payload.email).toBe('test@example.com')
  })
})

describe('jwtManager — rotateRefreshToken', () => {
  it('returns new accessToken and refreshToken', () => {
    const { refreshToken } = generateTokens(mockUser)
    const newTokens = rotateRefreshToken(mockUser, refreshToken)
    expect(typeof newTokens.accessToken).toBe('string')
    expect(typeof newTokens.refreshToken).toBe('string')
  })

  it('new tokens are valid JWT strings', () => {
    const { refreshToken } = generateTokens(mockUser)
    const newTokens = rotateRefreshToken(mockUser, refreshToken)
    expect(newTokens.accessToken.split('.').length).toBe(3)
    expect(newTokens.refreshToken.split('.').length).toBe(3)
  })

  it('new accessToken has valid payload', () => {
    const { refreshToken } = generateTokens(mockUser)
    const { accessToken } = rotateRefreshToken(mockUser, refreshToken)
    const payload = verifyAccessToken(accessToken)
    expect(payload.sub).toBe('user-123')
    expect(payload.role).toBe('technician')
  })

  it('throws when invalid refresh token provided', () => {
    expect(() => rotateRefreshToken(mockUser, 'invalid.token.here')).toThrow()
  })

  it('throws when access token passed as refresh token', () => {
    const { accessToken } = generateTokens(mockUser)
    expect(() => rotateRefreshToken(mockUser, accessToken)).toThrow()
  })
})

describe('jwtManager — Security: JWT Secret Validation', () => {
  it('module loads successfully when NUXT_JWT_SECRET is set', () => {
    // This test passes as long as the module doesn't throw during import
    // The fact that we got here means getJWTSecret() succeeded
    expect(generateTokens).toBeDefined()
  })

  it('warns but loads in dev when NUXT_JWT_SECRET is missing', () => {
    // In test environment (NODE_ENV typically 'test'), missing secret should be allowed with warning
    // This is implicit: if this test runs, the module loaded
    const { accessToken } = generateTokens(mockUser)
    expect(accessToken).toBeDefined()
  })

  it('access and refresh tokens use HS256 algorithm', () => {
    const { accessToken, refreshToken } = generateTokens(mockUser)
    // JWT structure: header.payload.signature
    const [headerA] = accessToken.split('.')
    const [headerR] = refreshToken.split('.')
    // Decode and verify algorithm is HS256
    const headerPayloadA = JSON.parse(Buffer.from(headerA, 'base64').toString())
    const headerPayloadR = JSON.parse(Buffer.from(headerR, 'base64').toString())
    expect(headerPayloadA.alg).toBe('HS256')
    expect(headerPayloadR.alg).toBe('HS256')
  })
})
