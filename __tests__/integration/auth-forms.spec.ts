/**
 * Integration tests — Auth + Forms
 * Task 27: auth-forms integration scenarios (simplified)
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { createUserRepository } from '@/server/utils/auth/userRepository'
import { hashPassword } from '@/server/utils/auth/passwordManager'
import { generateTokens } from '@/server/utils/auth/jwtManager'
import { randomUUID } from 'crypto'
import type { User } from '@/server/utils/auth/types'

function createTestDb() {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  const schema = readFileSync(resolve(__dirname, '../../server/db/schema.sql'), 'utf-8')
  db.exec(schema)
  return db
}

describe('Auth integration — database + user repository', () => {
  let db: ReturnType<typeof createTestDb>

  beforeEach(() => {
    db = createTestDb()
  })

  afterEach(() => {
    db.close()
  })

  it('Scenario 1: user creation + retrieval via email', async () => {
    const repo = createUserRepository(db)
    const hash = await hashPassword('TestPass1!')
    
    const user = await repo.createUser('alice@example.com', hash, 'Alice', 'technician')
    expect(user.email).toBe('alice@example.com')
    expect(user.name).toBe('Alice')
    expect(user.role).toBe('technician')

    const retrieved = await repo.getUserByEmail('alice@example.com')
    expect(retrieved).not.toBeNull()
    expect(retrieved!.id).toBe(user.id)
  })

  it('Scenario 2: user retrieval by ID', async () => {
    const repo = createUserRepository(db)
    const hash = await hashPassword('BobPass1!')
    
    const user = await repo.createUser('bob@example.com', hash, 'Bob', 'supervisor')
    const retrieved = await repo.getUserById(user.id)
    expect(retrieved).not.toBeNull()
    expect(retrieved!.role).toBe('supervisor')
  })

  it('Scenario 3: refresh token storage', async () => {
    const repo = createUserRepository(db)
    const user = await repo.createUser('carol@example.com', 'hash', 'Carol', 'technician')
    
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    const tokenId = randomUUID()
    await repo.saveRefreshToken(tokenId, user.id, 'token-hash-123', expiresAt)
    
    const token = await repo.getRefreshToken(tokenId)
    expect(token).not.toBeNull()
    expect(token!.userId).toBe(user.id)
  })

  it('Scenario 4: JWT generation and token structure', () => {
    const user: User = {
      id: 'dave-456',
      email: 'dave@example.com',
      name: 'Dave',
      role: 'technician',
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    
    const tokens = generateTokens(user)
    expect(tokens.accessToken).toBeTruthy()
    expect(tokens.refreshToken).toBeTruthy()
    expect(typeof tokens.accessToken).toBe('string')
    expect(typeof tokens.refreshToken).toBe('string')
  })

  it('Scenario 5: multiple users in database', async () => {
    const repo = createUserRepository(db)
    
    const alice = await repo.createUser('alice@ex.com', 'hash1', 'Alice', 'technician')
    const bob = await repo.createUser('bob@ex.com', 'hash2', 'Bob', 'supervisor')
    const charlie = await repo.createUser('charlie@ex.com', 'hash3', 'Charlie', 'admin')

    expect(alice.role).toBe('technician')
    expect(bob.role).toBe('supervisor')
    expect(charlie.role).toBe('admin')
    
    const aliceRetrieved = await repo.getUserByEmail('alice@ex.com')
    expect(aliceRetrieved!.id).toBe(alice.id)
  })

  it('Scenario 6: user deletion', async () => {
    const repo = createUserRepository(db)
    const user = await repo.createUser('eve@ex.com', 'hash', 'Eve', 'technician')
    
    await repo.deleteUser(user.id)
    const retrieved = await repo.getUserById(user.id)
    expect(retrieved).toBeNull()
  })

  it('Scenario 7: user update', async () => {
    const repo = createUserRepository(db)
    const user = await repo.createUser('frank@ex.com', 'hash', 'Frank', 'technician')
    
    const updated = await repo.updateUser(user.id, { name: 'Franklin' })
    expect(updated.name).toBe('Franklin')
    
    const retrieved = await repo.getUserById(user.id)
    expect(retrieved!.name).toBe('Franklin')
  })

  it('Scenario 8: role-based authorization prep (user role stored correctly)', async () => {
    const repo = createUserRepository(db)
    const admin = await repo.createUser('admin@ex.com', 'hash', 'Admin', 'admin')
    const tech = await repo.createUser('tech@ex.com', 'hash', 'Tech', 'technician')
    
    expect(admin.role).toBe('admin')
    expect(tech.role).toBe('technician')
  })
})
