/**
 * POST /api/users/[id]/password — Change user password
 */
import type { H3Event } from 'h3'
import { verifyPassword, hashPassword } from '@/server/utils/auth/passwordManager'
import { getDb } from '@/server/db/init'

function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters'
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter'
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number'
  return null
}

export interface ChangePasswordDeps {
  getRouteParam: (event: H3Event, name: string) => string | undefined
  readBody: (event: H3Event) => Promise<unknown>
  getPasswordHash: (userId: string) => Promise<string | null>
  verifyPwd: (password: string, hash: string) => Promise<boolean>
  hashPwd: (password: string) => Promise<string>
  updatePasswordHash: (userId: string, newHash: string) => Promise<void>
  createError: (opts: { statusCode: number; statusMessage: string }) => Error
}

export async function handleChangePassword(event: H3Event, deps?: ChangePasswordDeps): Promise<{ success: true }> {
  const d = deps ?? buildDefaultDeps()

  const ctxUser = event.context.user as { id: string; role: string } | undefined
  if (!ctxUser) {
    throw d.createError({ statusCode: 401, statusMessage: 'Authentication required' })
  }

  const userId = d.getRouteParam(event, 'id')
  const body = await d.readBody(event)
  const { oldPassword, newPassword } = (body ?? {}) as Record<string, unknown>

  if (!oldPassword || typeof oldPassword !== 'string') {
    throw d.createError({ statusCode: 400, statusMessage: 'Old password is required' })
  }
  if (!newPassword || typeof newPassword !== 'string') {
    throw d.createError({ statusCode: 400, statusMessage: 'New password is required' })
  }

  const pwdError = validatePassword(newPassword)
  if (pwdError) {
    throw d.createError({ statusCode: 400, statusMessage: pwdError })
  }

  const targetId = userId ?? ctxUser.id
  const currentHash = await d.getPasswordHash(targetId)
  if (!currentHash) {
    throw d.createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  const valid = await d.verifyPwd(oldPassword, currentHash)
  if (!valid) {
    throw d.createError({ statusCode: 400, statusMessage: 'Old password is incorrect' })
  }

  const newHash = await d.hashPwd(newPassword)
  await d.updatePasswordHash(targetId, newHash)

  return { success: true }
}

function buildDefaultDeps(): ChangePasswordDeps {
  const db = getDb()
  return {
    getRouteParam: (event, name) => getRouterParam(event, name),
    readBody: (event) => readBody(event),
    getPasswordHash: async (userId) => {
      const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as
        | { password_hash: string }
        | undefined
      return row?.password_hash ?? null
    },
    verifyPwd: verifyPassword,
    hashPwd: hashPassword,
    updatePasswordHash: async (userId, newHash) => {
      db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
        newHash,
        new Date().toISOString(),
        userId,
      )
    },
    createError: (opts) => createError(opts),
  }
}

export default defineEventHandler((event) => handleChangePassword(event))
