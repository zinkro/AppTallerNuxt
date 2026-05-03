/**
 * TDD RED: Scaffolding validation tests
 * These tests verify Nuxt 4.4 scaffolding is complete.
 * Written BEFORE scaffolding runs — will fail until Task 1.1 is complete.
 */
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'

const ROOT = resolve(__dirname, '..')

describe('Nuxt 4.4 Scaffolding', () => {
  it('has package.json with nuxt dependency', () => {
    const pkgPath = resolve(ROOT, 'package.json')
    expect(existsSync(pkgPath)).toBe(true)
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'))
    expect(pkg.dependencies?.nuxt ?? pkg.devDependencies?.nuxt).toBeTruthy()
  })

  it('has nuxt.config.ts', () => {
    expect(existsSync(resolve(ROOT, 'nuxt.config.ts'))).toBe(true)
  })

  it('has TypeScript config', () => {
    expect(existsSync(resolve(ROOT, 'tsconfig.json'))).toBe(true)
  })

  it('has .gitignore that ignores .nuxt and node_modules', () => {
    const gitignorePath = resolve(ROOT, '.gitignore')
    expect(existsSync(gitignorePath)).toBe(true)
    const content = readFileSync(gitignorePath, 'utf-8')
    expect(content).toContain('.nuxt')
    expect(content).toContain('node_modules')
  })
})
