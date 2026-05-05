/**
 * User Repository — CRUD operations for users and refresh tokens
 */
import { randomUUID } from 'crypto'
import type { User, Role, RefreshTokenRecord } from './types'

type DbInstance = {
  prepare(sql: string): {
    run(...params: unknown[]): { lastInsertRowid: number | bigint; changes: number }
    get(...params: unknown[]): unknown
    all(...params: unknown[]): unknown[]
  }
}

interface UserRow {
  id: string
  email: string
  password_hash: string
  name: string
  role: string
  created_at: string
  updated_at: string
}

interface RefreshTokenRow {
  id: string
  user_id: string
  token_hash: string
  expires_at: string
  used_at: string | null
  created_at: string
}

function rowToUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role as Role,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

function rowToRefreshToken(row: RefreshTokenRow): RefreshTokenRecord {
  return {
    id: row.id,
    userId: row.user_id,
    tokenHash: row.token_hash,
    expiresAt: new Date(row.expires_at),
    usedAt: row.used_at ? new Date(row.used_at) : null,
    createdAt: new Date(row.created_at),
  }
}

export interface UserRepository {
  createUser(email: string, passwordHash: string, name: string, role: Role): Promise<User>
  getUserById(id: string): Promise<User | null>
  getUserByEmail(email: string): Promise<User | null>
  updateUser(id: string, updates: Partial<Pick<User, 'name' | 'role' | 'email'>>): Promise<User>
  deleteUser(id: string): Promise<void>
  getAllUsers(): Promise<User[]>
  saveRefreshToken(id: string, userId: string, tokenHash: string, expiresAt: Date): Promise<void>
  getRefreshToken(tokenId: string): Promise<RefreshTokenRecord | null>
  markRefreshTokenUsed(tokenId: string): Promise<void>
  revokeUserRefreshTokens(userId: string): Promise<void>
}

export function createUserRepository(db: DbInstance): UserRepository {
  return {
    async createUser(email, passwordHash, name, role): Promise<User> {
      const id = randomUUID()
      const now = new Date().toISOString()
      db.prepare(
        'INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(id, email, passwordHash, name, role, now, now)
      return rowToUser({
        id,
        email,
        password_hash: passwordHash,
        name,
        role,
        created_at: now,
        updated_at: now,
      })
    },

    async getUserById(id): Promise<User | null> {
      const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined
      return row ? rowToUser(row) : null
    },

    async getUserByEmail(email): Promise<User | null> {
      const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined
      return row ? rowToUser(row) : null
    },

    async updateUser(id, updates): Promise<User> {
      const now = new Date().toISOString()
      const fields = Object.entries(updates)
        .map(([k]) => `${k === 'name' ? 'name' : k === 'role' ? 'role' : k === 'email' ? 'email' : k} = ?`)
        .join(', ')
      const values = Object.values(updates)
      db.prepare(`UPDATE users SET ${fields}, updated_at = ? WHERE id = ?`).run(...values, now, id)
      const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow
      return rowToUser(row)
    },

    async deleteUser(id): Promise<void> {
      db.prepare('DELETE FROM users WHERE id = ?').run(id)
    },

    async getAllUsers(): Promise<User[]> {
      const rows = db.prepare('SELECT * FROM users').all() as UserRow[]
      return rows.map(rowToUser)
    },

    async saveRefreshToken(id, userId, tokenHash, expiresAt): Promise<void> {
      const now = new Date().toISOString()
      db.prepare(
        'INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(id, userId, tokenHash, expiresAt.toISOString(), now)
    },

    async getRefreshToken(tokenId): Promise<RefreshTokenRecord | null> {
      const row = db.prepare('SELECT * FROM refresh_tokens WHERE id = ?').get(tokenId) as
        | RefreshTokenRow
        | undefined
      return row ? rowToRefreshToken(row) : null
    },

    async markRefreshTokenUsed(tokenId): Promise<void> {
      const now = new Date().toISOString()
      db.prepare('UPDATE refresh_tokens SET used_at = ? WHERE id = ?').run(now, tokenId)
    },

    async revokeUserRefreshTokens(userId): Promise<void> {
      db.prepare('DELETE FROM refresh_tokens WHERE user_id = ?').run(userId)
    },
  }
}
