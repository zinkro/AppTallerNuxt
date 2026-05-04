/**
 * TDD Phase 3.E — Task 1.1: userContext helper unit tests
 * RED → GREEN → REFACTOR
 */
import { describe, it, expect } from 'vitest'
import { extractUserId } from '../../../server/utils/helpers/userContext'

describe('extractUserId', () => {
  it('returns userId from query param', () => {
    const result = extractUserId({ userId: 'user-from-query' })
    expect(result).toBe('user-from-query')
  })

  it('returns userId from body when no query', () => {
    const result = extractUserId(null, { userId: 'user-from-body' })
    expect(result).toBe('user-from-body')
  })

  it('returns userId from x-user-id header when no query or body', () => {
    const result = extractUserId(null, {}, 'user-from-header')
    expect(result).toBe('user-from-header')
  })

  it('returns default-user when no source provides userId', () => {
    const result = extractUserId(null, {}, undefined)
    expect(result).toBe('default-user')
  })
})
