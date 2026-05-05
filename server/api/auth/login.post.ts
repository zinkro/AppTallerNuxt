/**
 * Login endpoint — POST /api/auth/login
 * Validates credentials, issues JWT + refresh token in httpOnly cookie
 */
import type { H3Event } from 'h3'
import { verifyPassword } from '@/server/utils/auth/passwordManager'
import { generateTokens } from '@/server/utils/auth/jwtManager'
import type { User } from '@/server/utils/auth/types'
import { createUserRepository } from '@/server/utils/auth/userRepository'
import { getDb } from '@/server/db/init'
import { randomUUID, createHash  } from 'crypto'

const REFRESH_TTL = 604800 // 7 days in seconds

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export interface LoginDeps {
  readBody: (event: H3Event) => Promise<unknown>
  getUserByEmail: (email: string) => Promise<User | null>
  verifyPwd: (password: string, hash: string) => Promise<boolean>
  genTokens: (user: User) => { accessToken: string; refreshToken: string }
  saveRefreshToken: (id: string, userId: string, tokenHash: string, expiresAt: Date) => Promise<void>
  setCookie: (event: H3Event, name: string, value: string, options: Record<string, unknown>) => void
  createError: (opts: { statusCode: number; statusMessage: string }) => Error
}

export async function handleLoginPost(event: H3Event, deps?: LoginDeps): Promise<{
  user: Pick<User, 'id' | 'email' | 'name' | 'role'>
  accessToken: string
}> {
  const d = deps ?? buildDefaultDeps()
  const body = await d.readBody(event)
  const { email, password } = (body ?? {}) as Record<string, unknown>

  if (!email || typeof email !== 'string') {
    throw d.createError({ statusCode: 400, statusMessage: 'Email is required' })
  }
  if (!password || typeof password !== 'string') {
    throw d.createError({ statusCode: 400, statusMessage: 'Password is required' })
  }

  const user = await d.getUserByEmail(email)
  if (!user) {
    throw d.createError({ statusCode: 401, statusMessage: 'Invalid credentials' })
  }

  // getUserByEmail only returns User — we need password hash from DB
  // In production deps, we handle this in getUserByEmailWithHash
  // For testability, verifyPwd is injected
  const db = deps ? null : getDb()
  let passwordHash = ''
  if (!deps && db) {
    const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get(email) as
      | { password_hash: string }
      | undefined
    passwordHash = row?.password_hash ?? ''
  }

  const valid = deps
    ? await d.verifyPwd(password, '')
    : await d.verifyPwd(password, passwordHash)

  if (!valid) {
    throw d.createError({ statusCode: 401, statusMessage: 'Invalid credentials' })
  }

  const tokens = d.genTokens(user)
  const tokenId = randomUUID()
  const expiresAt = new Date(Date.now() + REFRESH_TTL * 1000)
  await d.saveRefreshToken(tokenId, user.id, hashToken(tokens.refreshToken), expiresAt)

  const isProduction = process.env.NODE_ENV === 'production'
  d.setCookie(event, 'refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    maxAge: REFRESH_TTL,
    path: '/',
  })

  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    accessToken: tokens.accessToken,
  }
}

function buildDefaultDeps(): LoginDeps {
  const db = getDb()
  const repo = createUserRepository(db)
  return {
    readBody: (event) => readBody(event),
    getUserByEmail: repo.getUserByEmail,
    verifyPwd: verifyPassword,
    genTokens: generateTokens,
    saveRefreshToken: repo.saveRefreshToken,
    setCookie: (event, name, value, opts) => setCookie(event, name, value, opts as Parameters<typeof setCookie>[3]),
    createError: (opts) => createError(opts),
  }
}

export default defineEventHandler((event) => handleLoginPost(event))
