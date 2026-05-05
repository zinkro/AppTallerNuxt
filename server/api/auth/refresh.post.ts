/**
 * Refresh endpoint — POST /api/auth/refresh
 * Rotates refresh token, issues new access token
 */
import type { H3Event } from 'h3'
import { verifyRefreshToken, generateTokens } from '@/server/utils/auth/jwtManager'
import type { User, RefreshTokenRecord } from '@/server/utils/auth/types'
import { createUserRepository } from '@/server/utils/auth/userRepository'
import { getDb } from '@/server/db/init'
import { randomUUID, createHash } from 'crypto'

const REFRESH_TTL = 604800

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export interface RefreshDeps {
  getCookie: (event: H3Event, name: string) => string | undefined
  verifyRefreshJWT: (token: string) => { sub: string; jti?: string }
  hashToken: (token: string) => string
  getRefreshToken: (id: string) => Promise<RefreshTokenRecord | null>
  markUsed: (id: string) => Promise<void>
  getUserById: (id: string) => Promise<User | null>
  genTokens: (user: User) => { accessToken: string; refreshToken: string }
  saveRefreshToken: (id: string, userId: string, tokenHash: string, expiresAt: Date) => Promise<void>
  setCookie: (event: H3Event, name: string, value: string, options: Record<string, unknown>) => void
  createError: (opts: { statusCode: number; statusMessage: string }) => Error
}

export async function handleRefreshPost(event: H3Event, deps?: RefreshDeps): Promise<{ accessToken: string }> {
  const d = deps ?? buildDefaultDeps()

  const rawRefresh = d.getCookie(event, 'refreshToken')
  if (!rawRefresh) {
    throw d.createError({ statusCode: 401, statusMessage: 'No refresh token provided' })
  }

  let payload: { sub: string; jti?: string }
  try {
    payload = d.verifyRefreshJWT(rawRefresh)
  } catch {
    throw d.createError({ statusCode: 401, statusMessage: 'Invalid refresh token' })
  }

  // Look up by jti (token ID embedded in JWT) or by hash
  const tokenHash = d.hashToken(rawRefresh)
  // We use jti as the record ID if present, otherwise fall back to hash lookup
  const recordId = payload.jti ?? tokenHash
  const record = await d.getRefreshToken(recordId)

  if (!record) {
    throw d.createError({ statusCode: 401, statusMessage: 'Refresh token not found' })
  }

  if (record.usedAt !== null) {
    throw d.createError({ statusCode: 401, statusMessage: 'Refresh token already used — replay attack detected' })
  }

  await d.markUsed(record.id)

  const user = await d.getUserById(payload.sub)
  if (!user) {
    throw d.createError({ statusCode: 401, statusMessage: 'User not found' })
  }

  const tokens = d.genTokens(user)
  const newId = randomUUID()
  const expiresAt = new Date(Date.now() + REFRESH_TTL * 1000)
  await d.saveRefreshToken(newId, user.id, hashToken(tokens.refreshToken), expiresAt)

  const isProduction = process.env.NODE_ENV === 'production'
  d.setCookie(event, 'refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    maxAge: REFRESH_TTL,
    path: '/',
  })

  return { accessToken: tokens.accessToken }
}

function buildDefaultDeps(): RefreshDeps {
  const db = getDb()
  const repo = createUserRepository(db)
  return {
    getCookie: (event, name) => getCookie(event, name),
    verifyRefreshJWT: verifyRefreshToken,
    hashToken,
    getRefreshToken: repo.getRefreshToken,
    markUsed: repo.markRefreshTokenUsed,
    getUserById: repo.getUserById,
    genTokens: generateTokens,
    saveRefreshToken: repo.saveRefreshToken,
    setCookie: (event, name, value, opts) => setCookie(event, name, value, opts as Parameters<typeof setCookie>[3]),
    createError: (opts) => createError(opts),
  }
}

export default defineEventHandler((event) => handleRefreshPost(event))
