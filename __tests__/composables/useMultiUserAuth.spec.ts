/**
 * useMultiUser — Phase 5 auth integration tests
 * Tests NUXT_PUBLIC_ENABLE_AUTH flag behavior
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { extractUserIdWithAuth } from '@/composables/useMultiUser'

describe('extractUserIdWithAuth — Phase 5 NUXT_PUBLIC_ENABLE_AUTH', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('when auth enabled + JWT userId provided → returns JWT userId', () => {
    const result = extractUserIdWithAuth(
      { query: {}, headers: {}, auth: null },
      { enabled: true, jwtUserId: 'jwt-user-123' }
    )
    expect(result).toBe('jwt-user-123')
  })

  it('when auth disabled → returns default-user fallback', () => {
    const result = extractUserIdWithAuth(
      { query: {}, headers: {}, auth: null },
      { enabled: false, jwtUserId: null }
    )
    expect(result).toBe('default-user')
  })

  it('when auth enabled but no JWT userId → falls back to extractUserId', () => {
    const result = extractUserIdWithAuth(
      { query: { userId: 'from-query' }, headers: {}, auth: null },
      { enabled: true, jwtUserId: null }
    )
    expect(result).toBe('from-query')
  })

  it('when auth enabled, no JWT, no query/header → default-user', () => {
    const result = extractUserIdWithAuth(
      { query: {}, headers: {}, auth: null },
      { enabled: true, jwtUserId: null }
    )
    expect(result).toBe('default-user')
  })

  it('JWT userId takes precedence over query param when auth enabled', () => {
    const result = extractUserIdWithAuth(
      { query: { userId: 'from-query' }, headers: {}, auth: null },
      { enabled: true, jwtUserId: 'jwt-user-456' }
    )
    expect(result).toBe('jwt-user-456')
  })
})
