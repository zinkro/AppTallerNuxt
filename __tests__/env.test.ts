/**
 * TDD RED: Environment configuration tests
 */
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'

const ROOT = resolve(__dirname, '..')

describe('.env.example', () => {
  it('exists', () => {
    expect(existsSync(resolve(ROOT, '.env.example'))).toBe(true)
  })

  it('contains NODE_ENV', () => {
    const content = readFileSync(resolve(ROOT, '.env.example'), 'utf-8')
    expect(content).toContain('NODE_ENV')
  })

  it('contains NUXT_API_SECRET', () => {
    const content = readFileSync(resolve(ROOT, '.env.example'), 'utf-8')
    expect(content).toContain('NUXT_API_SECRET')
  })

  it('contains SAP_API_URL', () => {
    const content = readFileSync(resolve(ROOT, '.env.example'), 'utf-8')
    expect(content).toContain('SAP_API_URL')
  })

  it('contains REDIS_URL', () => {
    const content = readFileSync(resolve(ROOT, '.env.example'), 'utf-8')
    expect(content).toContain('REDIS_URL')
  })
})

describe('.env.local', () => {
  it('exists', () => {
    expect(existsSync(resolve(ROOT, '.env.local'))).toBe(true)
  })

  it('is gitignored (.gitignore contains .env.local)', () => {
    const gitignore = readFileSync(resolve(ROOT, '.gitignore'), 'utf-8')
    expect(gitignore).toContain('.env.local')
  })

  it('has NODE_ENV=development', () => {
    const content = readFileSync(resolve(ROOT, '.env.local'), 'utf-8')
    expect(content).toContain('NODE_ENV=development')
  })
})
