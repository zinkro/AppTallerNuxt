/**
 * GET /api/users/[id] — Get user profile
 * Requires auth. Own profile or admin access.
 */
import type { H3Event } from 'h3'
import type { User } from '@/server/utils/auth/types'
import { createUserRepository } from '@/server/utils/auth/userRepository'
import { getDb } from '@/server/db/init'

export interface GetUserDeps {
  getRouteParam: (event: H3Event, name: string) => string | undefined
  getUserById: (id: string) => Promise<User | null>
  createError: (opts: { statusCode: number; statusMessage: string }) => Error
}

export async function handleGetUser(event: H3Event, deps?: GetUserDeps): Promise<{ user: Omit<User, never> }> {
  const d = deps ?? buildDefaultDeps()

  const ctxUser = event.context.user as { id: string; role: string } | undefined
  if (!ctxUser) {
    throw d.createError({ statusCode: 401, statusMessage: 'Authentication required' })
  }

  const targetId = d.getRouteParam(event, 'id')
  if (!targetId) {
    throw d.createError({ statusCode: 400, statusMessage: 'User ID is required' })
  }

  // Permission check: own profile or admin
  if (ctxUser.id !== targetId && ctxUser.role !== 'admin') {
    throw d.createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  const user = await d.getUserById(targetId)
  if (!user) {
    throw d.createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  return { user }
}

function buildDefaultDeps(): GetUserDeps {
  const db = getDb()
  const repo = createUserRepository(db)
  return {
    getRouteParam: (event, name) => getRouterParam(event, name),
    getUserById: repo.getUserById,
    createError: (opts) => createError(opts),
  }
}

export default defineEventHandler((event) => handleGetUser(event))
