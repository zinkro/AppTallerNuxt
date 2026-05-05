/**
 * useMultiUser — Phase 4 PR2
 * Extracts userId from query param, header, auth context, or falls back to 'default-user'.
 */

import { computed } from 'vue'

export interface UserContext {
  query: Record<string, unknown>
  headers: Record<string, string>
  auth: { userId: string } | null
}

const DEFAULT_USER = 'default-user'

/**
 * Pure function — extracts userId by priority: query > header > auth > default
 */
export function extractUserId(ctx: UserContext): string {
  const fromQuery = ctx.query?.userId
  if (fromQuery && typeof fromQuery === 'string' && fromQuery.trim() !== '') {
    return fromQuery
  }

  const fromHeader = ctx.headers?.['x-user-id']
  if (fromHeader && fromHeader.trim() !== '') {
    return fromHeader
  }

  const fromAuth = ctx.auth?.userId
  if (fromAuth && fromAuth.trim() !== '') {
    return fromAuth
  }

  return DEFAULT_USER
}

/**
 * Composable — wraps extractUserId for use in Vue components.
 * In a real Nuxt context, reads from useRoute().query and useRequestHeaders().
 */
export function useMultiUser(ctx?: UserContext) {
  const resolvedCtx: UserContext = ctx ?? {
    query: {},
    headers: {},
    auth: null,
  }

  const userId = computed(() => extractUserId(resolvedCtx))
  const isDefaultUser = computed(() => userId.value === DEFAULT_USER)

  return { userId, isDefaultUser }
}
