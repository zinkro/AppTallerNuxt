/**
 * Session Manager — token revocation blacklist (in-memory for dev, Redis for prod)
 */

interface RevokedEntry {
  expiresAt: number
}

export interface SessionManager {
  revokeToken(token: string, ttlSeconds: number): Promise<void>
  isTokenRevoked(token: string): Promise<boolean>
  revokeUserSessions(userId: string): Promise<void>
  isUserSessionsRevoked(userId: string): Promise<boolean>
}

export function createSessionManager(): SessionManager {
  const blacklist = new Map<string, RevokedEntry>()
  const revokedUsers = new Set<string>()

  function prune() {
    const now = Date.now()
    for (const [key, entry] of blacklist.entries()) {
      if (entry.expiresAt <= now) {
        blacklist.delete(key)
      }
    }
  }

  return {
    async revokeToken(token: string, ttlSeconds: number): Promise<void> {
      blacklist.set(token, { expiresAt: Date.now() + ttlSeconds * 1000 })
    },

    async isTokenRevoked(token: string): Promise<boolean> {
      prune()
      return blacklist.has(token)
    },

    async revokeUserSessions(userId: string): Promise<void> {
      revokedUsers.add(userId)
    },

    async isUserSessionsRevoked(userId: string): Promise<boolean> {
      return revokedUsers.has(userId)
    },
  }
}

// Default singleton for production use
export const sessionManager = createSessionManager()
