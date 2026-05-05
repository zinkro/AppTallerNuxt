/**
 * PATCH /api/users/[id] — Update user profile (name)
 */
import type { H3Event } from 'h3'
import type { User } from '@/server/utils/auth/types'
import { createUserRepository } from '@/server/utils/auth/userRepository'
import { getDb } from '@/server/db/init'

export interface PatchUserDeps {
  getRouteParam: (event: H3Event, name: string) => string | undefined
  readBody: (event: H3Event) => Promise<unknown>
  getUserById: (id: string) => Promise<User | null>
  updateUser: (id: string, updates: Partial<Pick<User, 'name'>>) => Promise<User>
  createError: (opts: { statusCode: number; statusMessage: string }) => Error
}

export async function handlePatchUser(event: H3Event, deps?: PatchUserDeps): Promise<{ user: User }> {
  const d = deps ?? buildDefaultDeps()

  const ctxUser = event.context.user as { id: string; role: string } | undefined
  if (!ctxUser) {
    throw d.createError({ statusCode: 401, statusMessage: 'Authentication required' })
  }

  const targetId = d.getRouteParam(event, 'id')
  if (!targetId) {
    throw d.createError({ statusCode: 400, statusMessage: 'User ID required' })
  }

  if (ctxUser.id !== targetId && ctxUser.role !== 'admin') {
    throw d.createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  const existing = await d.getUserById(targetId)
  if (!existing) {
    throw d.createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  const body = await d.readBody(event)
  const { name } = (body ?? {}) as Record<string, unknown>
  const updates: Partial<Pick<User, 'name'>> = {}
  if (name && typeof name === 'string') updates.name = name

  const updated = await d.updateUser(targetId, updates)
  return { user: updated }
}

function buildDefaultDeps(): PatchUserDeps {
  const db = getDb()
  const repo = createUserRepository(db)
  return {
    getRouteParam: (event, name) => getRouterParam(event, name),
    readBody: (event) => readBody(event),
    getUserById: repo.getUserById,
    updateUser: repo.updateUser,
    createError: (opts) => createError(opts),
  }
}

export default defineEventHandler((event) => handlePatchUser(event))
