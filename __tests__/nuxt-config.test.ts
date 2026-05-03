/**
 * TDD RED: nuxt.config.ts validation tests
 * Verifies that nuxt.config has proper TypeScript strict, aliases, and imports config.
 * Written BEFORE modifying nuxt.config.ts.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

const ROOT = resolve(__dirname, '..')

describe('nuxt.config.ts configuration', () => {
  let configContent: string

  beforeEach(() => {
    configContent = readFileSync(resolve(ROOT, 'nuxt.config.ts'), 'utf-8')
  })

  it('enables TypeScript strict mode', () => {
    expect(configContent).toContain('strict: true')
  })

  it('configures path alias for @components', () => {
    expect(configContent).toContain('@components')
  })

  it('configures path alias for @', () => {
    expect(configContent).toContain("'@':")
  })

  it('enables component auto-import', () => {
    expect(configContent).toContain('autoImport')
  })
})
