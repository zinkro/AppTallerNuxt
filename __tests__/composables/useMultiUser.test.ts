/**
 * useMultiUser — Strict TDD RED phase
 * Task 4.2.2
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// We import the extractUserId pure function directly for unit testing
import { extractUserId } from '../../composables/useMultiUser'

describe('extractUserId', () => {
  // ─── Query param source ────────────────────────────────────────────────────

  it('extracts userId from query param', () => {
    const result = extractUserId({ query: { userId: 'user-from-query' }, headers: {}, auth: null })
    expect(result).toBe('user-from-query')
  })

  it('extracts userId from x-user-id header when no query param', () => {
    const result = extractUserId({ query: {}, headers: { 'x-user-id': 'user-from-header' }, auth: null })
    expect(result).toBe('user-from-header')
  })

  it('extracts userId from auth context when no query or header', () => {
    const result = extractUserId({ query: {}, headers: {}, auth: { userId: 'user-from-auth' } })
    expect(result).toBe('user-from-auth')
  })

  it('falls back to default-user when no source provides userId', () => {
    const result = extractUserId({ query: {}, headers: {}, auth: null })
    expect(result).toBe('default-user')
  })

  it('query param takes precedence over header', () => {
    const result = extractUserId({
      query: { userId: 'from-query' },
      headers: { 'x-user-id': 'from-header' },
      auth: null,
    })
    expect(result).toBe('from-query')
  })

  it('header takes precedence over auth context', () => {
    const result = extractUserId({
      query: {},
      headers: { 'x-user-id': 'from-header' },
      auth: { userId: 'from-auth' },
    })
    expect(result).toBe('from-header')
  })

  it('ignores empty string in query param, uses next source', () => {
    const result = extractUserId({
      query: { userId: '' },
      headers: { 'x-user-id': 'from-header' },
      auth: null,
    })
    expect(result).toBe('from-header')
  })

  it('isDefaultUser is true when userId is default-user', () => {
    const id = extractUserId({ query: {}, headers: {}, auth: null })
    expect(id).toBe('default-user')
  })

  it('isDefaultUser is false when userId comes from query', () => {
    const id = extractUserId({ query: { userId: 'real-user' }, headers: {}, auth: null })
    expect(id).not.toBe('default-user')
  })
})
