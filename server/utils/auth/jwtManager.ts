/**
 * JWT Manager — generate, verify, rotate JWT tokens
 */
import jwt from 'jsonwebtoken'
import type { User, JWTPayload } from './types'

const ACCESS_TTL = 300 // 5 minutes
const REFRESH_TTL = 604800 // 7 days

// Validate JWT secret before allowing any token operations
function getJWTSecret(): string {
  const secret = process.env.NUXT_JWT_SECRET
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'CRITICAL: NUXT_JWT_SECRET environment variable is required in production. ' +
        'Set it before starting the application.',
      )
    }
    // Dev environment: use unsafe secret but warn
    console.warn('[auth] DEV MODE: Using unsafe JWT secret. Set NUXT_JWT_SECRET for production.')
    return 'dev-secret-unsafe-do-not-use-in-prod'
  }
  return secret
}

const JWT_SECRET = getJWTSecret()

function buildPayload(user: User, type: 'access' | 'refresh'): Omit<JWTPayload, 'iat' | 'exp'> {
  return {
    sub: user.id,
    email: user.email,
    role: user.role,
    type,
  }
}

export function generateTokens(user: User): { accessToken: string; refreshToken: string } {
  const accessToken = jwt.sign(buildPayload(user, 'access'), JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: ACCESS_TTL,
  })

  const refreshToken = jwt.sign(buildPayload(user, 'refresh'), JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: REFRESH_TTL,
  })

  return { accessToken, refreshToken }
}

export function verifyAccessToken(token: string): JWTPayload {
  const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as JWTPayload
  if (payload.type !== 'access') {
    throw new Error('Token type mismatch: expected access token')
  }
  return payload
}

export function verifyRefreshToken(token: string): JWTPayload {
  const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as JWTPayload
  if (payload.type !== 'refresh') {
    throw new Error('Token type mismatch: expected refresh token')
  }
  return payload
}

export function rotateRefreshToken(user: User, oldRefreshToken: string): { accessToken: string; refreshToken: string } {
  // This throws if old token is invalid/expired/wrong type
  verifyRefreshToken(oldRefreshToken)
  return generateTokens(user)
}
