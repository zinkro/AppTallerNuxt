/**
 * Logout endpoint — POST /api/auth/logout
 * Revokes refresh token, clears httpOnly cookie (idempotent)
 */
import type { H3Event } from 'h3'
import { createUserRepository } from '@/server/utils/auth/userRepository'
import { verifyRefreshToken } from '@/server/utils/auth/jwtManager'
import { getDb } from '@/server/db/init'

export interface LogoutDeps {
  getCookie: (event: H3Event, name: string) => string | undefined
  revokeUserRefreshTokens: (userId: string) => Promise<void>
  deleteCookie: (event: H3Event, name: string, options?: Record<string, unknown>) => void
}

export async function handleLogoutPost(event: H3Event, deps?: LogoutDeps): Promise<{ success: true }> {
  const d = deps ?? buildDefaultDeps()

  const rawRefresh = d.getCookie(event, 'refreshToken')

  if (rawRefresh) {
    try {
      const payload = verifyRefreshToken(rawRefresh)
      await d.revokeUserRefreshTokens(payload.sub)
    } catch {
      // Token invalid/expired — still proceed with logout (idempotent)
    }
  }

  d.deleteCookie(event, 'refreshToken', { path: '/', httpOnly: true })

  return { success: true }
}

function buildDefaultDeps(): LogoutDeps {
  const db = getDb()
  const repo = createUserRepository(db)
  return {
    getCookie: (event, name) => getCookie(event, name),
    revokeUserRefreshTokens: repo.revokeUserRefreshTokens,
    deleteCookie: (event, name, opts) => deleteCookie(event, name, opts as Parameters<typeof deleteCookie>[2]),
  }
}

export default defineEventHandler((event) => handleLogoutPost(event))
