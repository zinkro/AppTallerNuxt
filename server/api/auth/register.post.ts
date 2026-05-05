/**
 * Register endpoint — POST /api/auth/register
 * Validates + creates user, issues JWT + refresh token in httpOnly cookie
 */
import type { H3Event } from 'h3'
import { hashPassword } from '@/server/utils/auth/passwordManager'
import { generateTokens } from '@/server/utils/auth/jwtManager'
import type { User, Role } from '@/server/utils/auth/types'
import { createUserRepository } from '@/server/utils/auth/userRepository'
import { getDb } from '@/server/db/init'
import { randomUUID, createHash  } from 'crypto'

const REFRESH_TTL = 604800

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters'
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter'
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number'
  return null
}

export interface RegisterDeps {
  readBody: (event: H3Event) => Promise<unknown>
  getUserByEmail: (email: string) => Promise<User | null>
  createUser: (email: string, passwordHash: string, name: string, role: Role) => Promise<User>
  hashPwd: (password: string) => Promise<string>
  genTokens: (user: User) => { accessToken: string; refreshToken: string }
  saveRefreshToken: (id: string, userId: string, tokenHash: string, expiresAt: Date) => Promise<void>
  setCookie: (event: H3Event, name: string, value: string, options: Record<string, unknown>) => void
  createError: (opts: { statusCode: number; statusMessage: string }) => Error
}

export async function handleRegisterPost(event: H3Event, deps?: RegisterDeps): Promise<{
  user: Pick<User, 'id' | 'email' | 'name' | 'role'>
  accessToken: string
}> {
  const d = deps ?? buildDefaultDeps()
  const body = await d.readBody(event)
  const { email, password, name } = (body ?? {}) as Record<string, unknown>

  if (!email || typeof email !== 'string') {
    throw d.createError({ statusCode: 400, statusMessage: 'Email is required' })
  }
  if (!name || typeof name !== 'string' || name.trim() === '') {
    throw d.createError({ statusCode: 400, statusMessage: 'Name is required' })
  }
  if (!password || typeof password !== 'string') {
    throw d.createError({ statusCode: 400, statusMessage: 'Password is required' })
  }

  const pwdError = validatePassword(password)
  if (pwdError) {
    throw d.createError({ statusCode: 400, statusMessage: pwdError })
  }

  const existing = await d.getUserByEmail(email)
  if (existing) {
    throw d.createError({ statusCode: 409, statusMessage: 'Email already registered' })
  }

  const passwordHash = await d.hashPwd(password)
  const user = await d.createUser(email, passwordHash, name.trim(), 'technician')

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

function buildDefaultDeps(): RegisterDeps {
  const db = getDb()
  const repo = createUserRepository(db)
  return {
    readBody: (event) => readBody(event),
    getUserByEmail: repo.getUserByEmail,
    createUser: repo.createUser,
    hashPwd: hashPassword,
    genTokens: generateTokens,
    saveRefreshToken: repo.saveRefreshToken,
    setCookie: (event, name, value, opts) => setCookie(event, name, value, opts as Parameters<typeof setCookie>[3]),
    createError: (opts) => createError(opts),
  }
}

export default defineEventHandler((event) => handleRegisterPost(event))
