/**
 * TDD RED: Nginx configuration validation
 * Verifies nginx.conf has proper SSL/TLS, security headers, and proxy config.
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'

const ROOT = resolve(__dirname, '..')
const NGINX_CONF = resolve(ROOT, 'docker/nginx.conf')

describe('docker/nginx.conf', () => {
  let content: string

  beforeAll(() => {
    content = readFileSync(NGINX_CONF, 'utf-8')
  })

  it('nginx.conf exists', () => {
    expect(existsSync(NGINX_CONF)).toBe(true)
  })

  it('listens on port 80 (HTTP)', () => {
    expect(content).toContain('listen 80')
  })

  it('listens on port 443 (HTTPS)', () => {
    expect(content).toContain('listen 443 ssl')
  })

  it('redirects HTTP to HTTPS', () => {
    expect(content).toContain('301')
    expect(content).toContain('https://')
  })

  it('has SSL certificate paths', () => {
    expect(content).toContain('ssl_certificate')
    expect(content).toContain('ssl_certificate_key')
  })

  it('has Strict-Transport-Security header', () => {
    expect(content).toContain('Strict-Transport-Security')
  })

  it('has X-Frame-Options header', () => {
    expect(content).toContain('X-Frame-Options')
  })

  it('has X-Content-Type-Options header', () => {
    expect(content).toContain('X-Content-Type-Options')
  })

  it('has upstream pointing to app:3000', () => {
    expect(content).toContain('app:3000')
  })

  it('has gzip enabled', () => {
    expect(content).toContain('gzip on')
  })
})

describe('docker/certs', () => {
  it('certs directory exists', () => {
    expect(existsSync(resolve(ROOT, 'docker/certs'))).toBe(true)
  })

  it('.gitkeep placeholder exists', () => {
    expect(existsSync(resolve(ROOT, 'docker/certs/.gitkeep'))).toBe(true)
  })
})
