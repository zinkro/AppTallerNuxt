/**
 * TDD RED: Docker infrastructure validation tests
 * Verifies Dockerfile and docker-compose files exist and have correct structure.
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'

const ROOT = resolve(__dirname, '..')

describe('Dockerfile', () => {
  let dockerfileContent: string

  beforeAll(() => {
    dockerfileContent = readFileSync(resolve(ROOT, 'Dockerfile'), 'utf-8')
  })

  it('Dockerfile exists', () => {
    expect(existsSync(resolve(ROOT, 'Dockerfile'))).toBe(true)
  })

  it('has builder stage from node:20-alpine', () => {
    expect(dockerfileContent).toContain('FROM node:20-alpine AS builder')
  })

  it('has prod stage', () => {
    expect(dockerfileContent).toContain('AS prod')
  })

  it('has dev stage', () => {
    expect(dockerfileContent).toContain('AS dev')
  })

  it('prod stage uses dumb-init', () => {
    expect(dockerfileContent).toContain('dumb-init')
  })

  it('has HEALTHCHECK in prod', () => {
    expect(dockerfileContent).toContain('HEALTHCHECK')
  })

  it('exposes port 3000', () => {
    expect(dockerfileContent).toContain('EXPOSE 3000')
  })
})

describe('.dockerignore', () => {
  it('.dockerignore exists', () => {
    expect(existsSync(resolve(ROOT, '.dockerignore'))).toBe(true)
  })

  it('ignores node_modules', () => {
    const content = readFileSync(resolve(ROOT, '.dockerignore'), 'utf-8')
    expect(content).toContain('node_modules')
  })

  it('ignores .nuxt', () => {
    const content = readFileSync(resolve(ROOT, '.dockerignore'), 'utf-8')
    expect(content).toContain('.nuxt')
  })
})

describe('docker-compose.yml', () => {
  it('docker-compose.yml exists', () => {
    expect(existsSync(resolve(ROOT, 'docker-compose.yml'))).toBe(true)
  })

  it('has app service', () => {
    const content = readFileSync(resolve(ROOT, 'docker-compose.yml'), 'utf-8')
    expect(content).toContain('app:')
  })

  it('has nginx service', () => {
    const content = readFileSync(resolve(ROOT, 'docker-compose.yml'), 'utf-8')
    expect(content).toContain('nginx:')
  })

  it('has apptaller-net network', () => {
    const content = readFileSync(resolve(ROOT, 'docker-compose.yml'), 'utf-8')
    expect(content).toContain('apptaller-net')
  })
})

describe('docker-compose.dev.yml', () => {
  it('docker-compose.dev.yml exists', () => {
    expect(existsSync(resolve(ROOT, 'docker-compose.dev.yml'))).toBe(true)
  })

  it('overrides target to dev', () => {
    const content = readFileSync(resolve(ROOT, 'docker-compose.dev.yml'), 'utf-8')
    expect(content).toContain('target: dev')
  })

  it('has redis service', () => {
    const content = readFileSync(resolve(ROOT, 'docker-compose.dev.yml'), 'utf-8')
    expect(content).toContain('redis:')
  })
})
