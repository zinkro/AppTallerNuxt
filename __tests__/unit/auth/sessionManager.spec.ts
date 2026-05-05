/**
 * Task 4: sessionManager tests (in-memory mode)
 */
import { createSessionManager } from '@/server/utils/auth/sessionManager'

describe('sessionManager — revokeToken / isTokenRevoked', () => {
  it('token not revoked initially', async () => {
    const sm = createSessionManager()
    const result = await sm.isTokenRevoked('some-token')
    expect(result).toBe(false)
  })

  it('revokeToken adds token to blacklist', async () => {
    const sm = createSessionManager()
    await sm.revokeToken('token-abc', 60)
    const revoked = await sm.isTokenRevoked('token-abc')
    expect(revoked).toBe(true)
  })

  it('isTokenRevoked returns false for different token', async () => {
    const sm = createSessionManager()
    await sm.revokeToken('token-xyz', 60)
    const result = await sm.isTokenRevoked('token-other')
    expect(result).toBe(false)
  })

  it('revoking same token twice does not throw', async () => {
    const sm = createSessionManager()
    await sm.revokeToken('dup-token', 60)
    await expect(sm.revokeToken('dup-token', 60)).resolves.not.toThrow()
  })

  it('token auto-expires after TTL (short TTL)', async () => {
    const sm = createSessionManager()
    await sm.revokeToken('expire-token', 1) // 1 second TTL
    expect(await sm.isTokenRevoked('expire-token')).toBe(true)
    await new Promise((r) => setTimeout(r, 1100))
    expect(await sm.isTokenRevoked('expire-token')).toBe(false)
  })
})

describe('sessionManager — revokeUserSessions', () => {
  it('revokeUserSessions marks userId as having all sessions revoked', async () => {
    const sm = createSessionManager()
    await sm.revokeUserSessions('user-1')
    const revoked = await sm.isUserSessionsRevoked('user-1')
    expect(revoked).toBe(true)
  })

  it('different user not affected', async () => {
    const sm = createSessionManager()
    await sm.revokeUserSessions('user-1')
    const result = await sm.isUserSessionsRevoked('user-2')
    expect(result).toBe(false)
  })

  it('concurrent revocations do not race', async () => {
    const sm = createSessionManager()
    const tokens = ['t1', 't2', 't3', 't4', 't5']
    await Promise.all(tokens.map((t) => sm.revokeToken(t, 60)))
    const results = await Promise.all(tokens.map((t) => sm.isTokenRevoked(t)))
    expect(results.every((r) => r === true)).toBe(true)
  })

  it('revokeUserSessions twice does not throw', async () => {
    const sm = createSessionManager()
    await sm.revokeUserSessions('user-1')
    await expect(sm.revokeUserSessions('user-1')).resolves.not.toThrow()
  })
})
