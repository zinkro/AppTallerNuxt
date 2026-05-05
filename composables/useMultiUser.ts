/**
 * useMultiUser — Phase 4 PR2 + Phase 5 auth integration
 * Extracts userId from query param, header, auth context, or falls back to 'default-user'.
 * Phase 5: NUXT_PUBLIC_ENABLE_AUTH flag integration
 */

import { computed } from 'vue'

export interface UserContext {
  query: Record<string, unknown>
  headers: Record<string, string>
  auth: { userId: string } | null
}

export interface AuthConfig {
  enabled: boolean
  jwtUserId: string | null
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
 * Pure function — Phase 5 auth-aware extraction
 * If NUXT_PUBLIC_ENABLE_AUTH is true and jwtUserId is provided, use JWT userId.
 * Otherwise fall back to extractUserId (backward compatible).
 */
export function extractUserIdWithAuth(ctx: UserContext, authConfig: AuthConfig): string {
  if (authConfig.enabled && authConfig.jwtUserId) {
    return authConfig.jwtUserId
  }
  return extractUserId(ctx)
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
