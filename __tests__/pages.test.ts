/**
 * TDD: Page stubs existence tests
 */
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'

const ROOT = resolve(__dirname, '..')

describe('Page Stubs - Files exist', () => {
  it('pages/index.vue exists', () => {
    expect(existsSync(resolve(ROOT, 'pages/index.vue'))).toBe(true)
  })

  it('pages/ingreso.vue exists', () => {
    expect(existsSync(resolve(ROOT, 'pages/ingreso.vue'))).toBe(true)
  })

  it('pages/control.vue exists', () => {
    expect(existsSync(resolve(ROOT, 'pages/control.vue'))).toBe(true)
  })

  it('pages/entrega.vue exists', () => {
    expect(existsSync(resolve(ROOT, 'pages/entrega.vue'))).toBe(true)
  })
})

describe('Page Stubs - Content validation', () => {
  it('index.vue has AppTaller title content', () => {
    const content = readFileSync(resolve(ROOT, 'pages/index.vue'), 'utf-8')
    expect(content).toContain('AppTaller')
  })

  it('ingreso.vue has Ingreso title content', () => {
    const content = readFileSync(resolve(ROOT, 'pages/ingreso.vue'), 'utf-8')
    expect(content).toContain('Ingreso')
  })

  it('control.vue has Control title content', () => {
    const content = readFileSync(resolve(ROOT, 'pages/control.vue'), 'utf-8')
    expect(content).toContain('Control')
  })

  it('entrega.vue has Entrega title content', () => {
    const content = readFileSync(resolve(ROOT, 'pages/entrega.vue'), 'utf-8')
    expect(content).toContain('Entrega')
  })

  it('all page stubs contain definePageMeta', () => {
    for (const page of ['index', 'ingreso', 'control', 'entrega']) {
      const content = readFileSync(resolve(ROOT, `pages/${page}.vue`), 'utf-8')
      expect(content, `${page}.vue should call definePageMeta`).toContain('definePageMeta')
    }
  })
})
