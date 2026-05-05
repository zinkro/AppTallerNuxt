/**
 * Tasks 5 & 6: DB schema and init tests
 */
import Database from 'better-sqlite3'
import { readFileSync } from 'fs'
import { resolve } from 'path'

function createTestDb() {
  const db = new Database(':memory:')
  const schema = readFileSync(resolve(__dirname, '../../../server/db/schema.sql'), 'utf-8')
  db.exec(schema)
  return db
}

describe('DB schema — users table', () => {
  it('creates users table', () => {
    const db = createTestDb()
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").get()
    expect(row).toBeTruthy()
    db.close()
  })

  it('users table has required columns', () => {
    const db = createTestDb()
    const cols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>
    const names = cols.map((c) => c.name)
    expect(names).toContain('id')
    expect(names).toContain('email')
    expect(names).toContain('password_hash')
    expect(names).toContain('name')
    expect(names).toContain('role')
    expect(names).toContain('created_at')
    expect(names).toContain('updated_at')
    db.close()
  })

  it('email column has UNIQUE constraint', () => {
    const db = createTestDb()
    db.prepare("INSERT INTO users (id, email, password_hash, name) VALUES ('u1', 'a@b.com', 'hash', 'Alice')").run()
    expect(() =>
      db.prepare("INSERT INTO users (id, email, password_hash, name) VALUES ('u2', 'a@b.com', 'hash2', 'Bob')").run()
    ).toThrow()
    db.close()
  })

  it('role defaults to technician', () => {
    const db = createTestDb()
    db.prepare("INSERT INTO users (id, email, password_hash, name) VALUES ('u1', 'c@d.com', 'hash', 'Charlie')").run()
    const user = db.prepare("SELECT role FROM users WHERE id='u1'").get() as { role: string }
    expect(user.role).toBe('technician')
    db.close()
  })

  it('is idempotent — running schema twice does not error', () => {
    const db = new Database(':memory:')
    const schema = readFileSync(resolve(__dirname, '../../../server/db/schema.sql'), 'utf-8')
    db.exec(schema)
    expect(() => db.exec(schema)).not.toThrow()
    db.close()
  })
})

describe('DB schema — refresh_tokens table', () => {
  it('creates refresh_tokens table', () => {
    const db = createTestDb()
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='refresh_tokens'").get()
    expect(row).toBeTruthy()
    db.close()
  })

  it('refresh_tokens table has required columns', () => {
    const db = createTestDb()
    const cols = db.prepare('PRAGMA table_info(refresh_tokens)').all() as Array<{ name: string }>
    const names = cols.map((c) => c.name)
    expect(names).toContain('id')
    expect(names).toContain('user_id')
    expect(names).toContain('token_hash')
    expect(names).toContain('expires_at')
    expect(names).toContain('used_at')
    expect(names).toContain('created_at')
    db.close()
  })

  it('enforces foreign key user_id → users.id', () => {
    const db = createTestDb()
    db.pragma('foreign_keys = ON')
    expect(() =>
      db
        .prepare(
          "INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES ('t1', 'nonexistent-user', 'hash', '2030-01-01')"
        )
        .run()
    ).toThrow()
    db.close()
  })
})

describe('DB schema — indexes', () => {
  it('idx_users_email index exists', () => {
    const db = createTestDb()
    const idx = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_users_email'").get()
    expect(idx).toBeTruthy()
    db.close()
  })

  it('idx_refresh_tokens_user_id index exists', () => {
    const db = createTestDb()
    const idx = db
      .prepare("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_refresh_tokens_user_id'")
      .get()
    expect(idx).toBeTruthy()
    db.close()
  })

  it('idx_refresh_tokens_expires_at index exists', () => {
    const db = createTestDb()
    const idx = db
      .prepare("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_refresh_tokens_expires_at'")
      .get()
    expect(idx).toBeTruthy()
    db.close()
  })
})
