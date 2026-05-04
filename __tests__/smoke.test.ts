/**
 * TDD: Phase 1 SETUP - Smoke / Integration validation tests
 * Validates that all Phase 1 infrastructure files and structure are in place.
 * These tests run in CI without Docker (no exec to docker build).
 */
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { execSync } from 'child_process'

const ROOT = resolve(__dirname, '..')

describe('Phase 1 SETUP - File Integrity', () => {
  it('Dockerfile exists and has FROM instruction', () => {
    const filePath = resolve(ROOT, 'Dockerfile')
    expect(existsSync(filePath)).toBe(true)
    const content = readFileSync(filePath, 'utf-8')
    expect(content).toContain('FROM')
  })

  it('docker-compose.yml exists', () => {
    expect(existsSync(resolve(ROOT, 'docker-compose.yml'))).toBe(true)
  })

  it('docker-compose.dev.yml exists', () => {
    expect(existsSync(resolve(ROOT, 'docker-compose.dev.yml'))).toBe(true)
  })

  it('docker/nginx.conf exists', () => {
    expect(existsSync(resolve(ROOT, 'docker/nginx.conf'))).toBe(true)
  })

  it('.env.example exists and contains required variables', () => {
    const filePath = resolve(ROOT, '.env.example')
    expect(existsSync(filePath)).toBe(true)
    const content = readFileSync(filePath, 'utf-8')
    expect(content).toContain('NUXT_API_SECRET')
    expect(content).toContain('SAP_API_URL')
  })

  it('SSL cert placeholder or real cert exists', () => {
    const certPath = resolve(ROOT, 'docker/certs/cert.pem')
    const gitkeepPath = resolve(ROOT, 'docker/certs/.gitkeep')
    const certsDir = resolve(ROOT, 'docker/certs')
    // At least the certs directory must exist
    expect(existsSync(certsDir)).toBe(true)
    // Either cert.pem or .gitkeep must exist
    expect(existsSync(certPath) || existsSync(gitkeepPath)).toBe(true)
  })
})

describe('Phase 1 SETUP - Endpoint Structure', () => {
  it('server/api/health.get.ts exists', () => {
    expect(existsSync(resolve(ROOT, 'server/api/health.get.ts'))).toBe(true)
  })

  it('server/api/ready.get.ts exists', () => {
    expect(existsSync(resolve(ROOT, 'server/api/ready.get.ts'))).toBe(true)
  })

  it('server/api/sbo9/_middleware.ts exists', () => {
    expect(existsSync(resolve(ROOT, 'server/api/sbo9/_middleware.ts'))).toBe(true)
  })

  it('server/api/sbo9/documents stub exists', () => {
    const docDir = resolve(ROOT, 'server/api/sbo9/documents')
    expect(existsSync(docDir)).toBe(true)
  })
})

describe('Phase 1 SETUP - Page Stubs', () => {
  const pages = ['index.vue', 'ingreso.vue', 'control.vue', 'entrega.vue']

  pages.forEach((page) => {
    it(`pages/${page} exists`, () => {
      expect(existsSync(resolve(ROOT, 'pages', page))).toBe(true)
    })
  })

  it('has at least 4 page stubs', () => {
    const existing = pages.filter((p) => existsSync(resolve(ROOT, 'pages', p)))
    expect(existing.length).toBeGreaterThanOrEqual(4)
  })
})

describe('Phase 1 SETUP - Configuration Files', () => {
  it('nuxt.config.ts exists', () => {
    expect(existsSync(resolve(ROOT, 'nuxt.config.ts'))).toBe(true)
  })

  it('vitest.config.ts exists', () => {
    expect(existsSync(resolve(ROOT, 'vitest.config.ts'))).toBe(true)
  })

  it('package.json has required scripts', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf-8'))
    expect(pkg.scripts).toHaveProperty('dev')
    expect(pkg.scripts).toHaveProperty('build')
    expect(pkg.scripts).toHaveProperty('test')
    expect(pkg.scripts).toHaveProperty('lint')
  })

  it('openspec/config.yaml exists', () => {
    expect(existsSync(resolve(ROOT, 'openspec/config.yaml'))).toBe(true)
  })
})

describe('Phase 1 SETUP - Documentation', () => {
  it('PHASE_1_SETUP.md exists', () => {
    expect(existsSync(resolve(ROOT, 'PHASE_1_SETUP.md'))).toBe(true)
  })

  it('README.md contains Phase 1 status', () => {
    const content = readFileSync(resolve(ROOT, 'README.md'), 'utf-8')
    expect(content).toContain('Phase 1 SETUP')
  })
})

describe('Phase 1 SETUP - Type Check', () => {
  it('TypeScript compilation passes', () => {
    expect(() => {
      execSync('npm run type-check', {
        cwd: ROOT,
        encoding: 'utf-8',
        stdio: 'pipe',
      })
    }).not.toThrow()
  }, 30000)
})
