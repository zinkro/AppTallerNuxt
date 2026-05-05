/**
 * Task 7: userRepository tests
 */
import Database from 'better-sqlite3'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { createUserRepository } from '@/server/utils/auth/userRepository'

function createTestDb() {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  const schema = readFileSync(resolve(__dirname, '../../../server/db/schema.sql'), 'utf-8')
  db.exec(schema)
  return db
}

describe('userRepository — createUser', () => {
  it('inserts and returns user with id', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const user = await repo.createUser('test@example.com', 'hashedpw', 'Alice', 'technician')
    expect(user.id).toBeTruthy()
    expect(user.email).toBe('test@example.com')
    expect(user.name).toBe('Alice')
    expect(user.role).toBe('technician')
    expect(user.createdAt).toBeInstanceOf(Date)
    db.close()
  })

  it('throws on duplicate email', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    await repo.createUser('dupe@example.com', 'hash', 'Alice', 'technician')
    await expect(repo.createUser('dupe@example.com', 'hash2', 'Bob', 'admin')).rejects.toThrow()
    db.close()
  })

  it('creates user with admin role', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const user = await repo.createUser('admin@example.com', 'hash', 'Admin User', 'admin')
    expect(user.role).toBe('admin')
    db.close()
  })
})

describe('userRepository — getUserById', () => {
  it('returns user by id', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const created = await repo.createUser('find@example.com', 'hash', 'FindMe', 'technician')
    const found = await repo.getUserById(created.id)
    expect(found).not.toBeNull()
    expect(found!.email).toBe('find@example.com')
    db.close()
  })

  it('returns null for non-existent id', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const result = await repo.getUserById('nonexistent-id')
    expect(result).toBeNull()
    db.close()
  })
})

describe('userRepository — getUserByEmail', () => {
  it('returns user by email', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    await repo.createUser('lookup@example.com', 'hash', 'LookupUser', 'supervisor')
    const found = await repo.getUserByEmail('lookup@example.com')
    expect(found).not.toBeNull()
    expect(found!.name).toBe('LookupUser')
    expect(found!.role).toBe('supervisor')
    db.close()
  })

  it('returns null for non-existent email', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const result = await repo.getUserByEmail('nobody@example.com')
    expect(result).toBeNull()
    db.close()
  })
})

describe('userRepository — updateUser', () => {
  it('updates user name', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const user = await repo.createUser('update@example.com', 'hash', 'OldName', 'technician')
    const updated = await repo.updateUser(user.id, { name: 'NewName' })
    expect(updated.name).toBe('NewName')
    db.close()
  })

  it('updates user role', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const user = await repo.createUser('roleup@example.com', 'hash', 'RoleUser', 'technician')
    const updated = await repo.updateUser(user.id, { role: 'admin' })
    expect(updated.role).toBe('admin')
    db.close()
  })
})

describe('userRepository — deleteUser', () => {
  it('removes user from db', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const user = await repo.createUser('delete@example.com', 'hash', 'DeleteMe', 'technician')
    await repo.deleteUser(user.id)
    const found = await repo.getUserById(user.id)
    expect(found).toBeNull()
    db.close()
  })
})

describe('userRepository — getAllUsers', () => {
  it('returns all users', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    await repo.createUser('a@example.com', 'hash', 'Alice', 'technician')
    await repo.createUser('b@example.com', 'hash', 'Bob', 'supervisor')
    const users = await repo.getAllUsers()
    expect(users.length).toBe(2)
    db.close()
  })

  it('returns empty array when no users', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const users = await repo.getAllUsers()
    expect(users.length).toBe(0)
    db.close()
  })
})

describe('userRepository — refresh token operations', () => {
  it('saveRefreshToken stores record', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const user = await repo.createUser('rt@example.com', 'hash', 'TokenUser', 'technician')
    const expiresAt = new Date(Date.now() + 604800000)
    await repo.saveRefreshToken('token-id-1', user.id, 'token-hash-abc', expiresAt)
    const record = await repo.getRefreshToken('token-id-1')
    expect(record).not.toBeNull()
    expect(record!.tokenHash).toBe('token-hash-abc')
    expect(record!.userId).toBe(user.id)
    db.close()
  })

  it('getRefreshToken returns null for non-existent id', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const result = await repo.getRefreshToken('nonexistent')
    expect(result).toBeNull()
    db.close()
  })

  it('markRefreshTokenUsed sets used_at timestamp', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const user = await repo.createUser('mark@example.com', 'hash', 'MarkUser', 'technician')
    await repo.saveRefreshToken('tok-2', user.id, 'hash-xyz', new Date(Date.now() + 604800000))
    await repo.markRefreshTokenUsed('tok-2')
    const record = await repo.getRefreshToken('tok-2')
    expect(record!.usedAt).not.toBeNull()
    expect(record!.usedAt).toBeInstanceOf(Date)
    db.close()
  })

  it('revokeUserRefreshTokens deletes all user tokens', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const user = await repo.createUser('revoke@example.com', 'hash', 'RevokeUser', 'technician')
    await repo.saveRefreshToken('rt-a', user.id, 'hash-a', new Date(Date.now() + 604800000))
    await repo.saveRefreshToken('rt-b', user.id, 'hash-b', new Date(Date.now() + 604800000))
    await repo.revokeUserRefreshTokens(user.id)
    const a = await repo.getRefreshToken('rt-a')
    const b = await repo.getRefreshToken('rt-b')
    expect(a).toBeNull()
    expect(b).toBeNull()
    db.close()
  })

  it('concurrent saveRefreshToken operations do not race', async () => {
    const db = createTestDb()
    const repo = createUserRepository(db)
    const user = await repo.createUser('concurrent@example.com', 'hash', 'ConcUser', 'technician')
    const exp = new Date(Date.now() + 604800000)
    await Promise.all([
      repo.saveRefreshToken('ct-1', user.id, 'h1', exp),
      repo.saveRefreshToken('ct-2', user.id, 'h2', exp),
      repo.saveRefreshToken('ct-3', user.id, 'h3', exp),
    ])
    const all = await repo.getAllUsers()
    expect(all.length).toBe(1)
    // verify all 3 tokens persisted
    const r1 = await repo.getRefreshToken('ct-1')
    const r2 = await repo.getRefreshToken('ct-2')
    const r3 = await repo.getRefreshToken('ct-3')
    expect(r1).not.toBeNull()
    expect(r2).not.toBeNull()
    expect(r3).not.toBeNull()
    db.close()
  })
})
