/**
 * TDD: ESLint + Prettier configuration tests
 */
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'

const ROOT = resolve(__dirname, '..')

describe('ESLint Configuration', () => {
  it('eslint.config.mjs or eslint.config.ts exists', () => {
    const mjs = existsSync(resolve(ROOT, 'eslint.config.mjs'))
    const ts = existsSync(resolve(ROOT, 'eslint.config.ts'))
    expect(mjs || ts).toBe(true)
  })
})

describe('Prettier Configuration', () => {
  it('.prettierrc.json exists', () => {
    expect(existsSync(resolve(ROOT, '.prettierrc.json'))).toBe(true)
  })

  it('.prettierrc.json has singleQuote: true', () => {
    const config = JSON.parse(readFileSync(resolve(ROOT, '.prettierrc.json'), 'utf-8'))
    expect(config.singleQuote).toBe(true)
  })

  it('.prettierrc.json has semi: true', () => {
    const config = JSON.parse(readFileSync(resolve(ROOT, '.prettierrc.json'), 'utf-8'))
    expect(config.semi).toBe(true)
  })

  it('.prettierrc.json has tabWidth: 2', () => {
    const config = JSON.parse(readFileSync(resolve(ROOT, '.prettierrc.json'), 'utf-8'))
    expect(config.tabWidth).toBe(2)
  })

  it('.prettierrc.json has printWidth: 100', () => {
    const config = JSON.parse(readFileSync(resolve(ROOT, '.prettierrc.json'), 'utf-8'))
    expect(config.printWidth).toBe(100)
  })

  it('.prettierrc.json has trailingComma: es5', () => {
    const config = JSON.parse(readFileSync(resolve(ROOT, '.prettierrc.json'), 'utf-8'))
    expect(config.trailingComma).toBe('es5')
  })
})

describe('Package Scripts', () => {
  it('package.json has test script', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf-8'))
    expect(pkg.scripts?.test).toBeDefined()
  })

  it('package.json has lint script', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf-8'))
    expect(pkg.scripts?.lint).toBeDefined()
  })

  it('package.json has format script', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf-8'))
    expect(pkg.scripts?.format).toBeDefined()
  })

  it('package.json has type-check script', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf-8'))
    expect(pkg.scripts?.['type-check']).toBeDefined()
  })
})
