/**
 * DB Init — run auth schema migrations on startup
 * Idempotent: safe to run multiple times
 */
import Database from 'better-sqlite3'
import { readFileSync } from 'fs'
import { resolve } from 'path'

let _db: ReturnType<typeof Database> | null = null

export function getDb(): ReturnType<typeof Database> {
  if (!_db) {
    const dbPath = process.env.DB_PATH || resolve(process.cwd(), 'data', 'auth.db')
    _db = new Database(dbPath)
    _db.pragma('foreign_keys = ON')
    _db.pragma('journal_mode = WAL')
  }
  return _db
}

export function runMigrations(db: ReturnType<typeof Database>): void {
  try {
    const schemaPath = resolve(__dirname, 'schema.sql')
    const schema = readFileSync(schemaPath, 'utf-8')
    db.exec(schema)
    console.info('[auth] Auth schema migrated successfully')
  } catch (err) {
    console.error('[auth] Migration failed:', err)
    throw err
  }
}

// Called during Nitro startup
export function initAuthDb(): void {
  const db = getDb()
  runMigrations(db)
}
