/**
 * Vitest setup — provides Nuxt/H3 auto-import stubs for unit tests.
 * Full Nuxt integration tests should use @nuxt/test-utils instead.
 */

// Stub Nuxt/H3 server composables used in event handlers
// These are auto-imported in Nuxt but not available in plain vitest
global.defineEventHandler = (handler: (event: unknown) => unknown) => handler
global.getCookie = (_event: unknown, name: string): string | undefined => {
  const cookies = (global as Record<string, unknown>).__test_cookies__ as Record<string, string> | undefined ?? {}
  return cookies[name]
}
global.getRouterParams = (_event: unknown): Record<string, unknown> => {
  return (global as Record<string, unknown>).__test_router_params__ as Record<string, unknown> | undefined ?? {}
}
global.readBody = async (_event: unknown): Promise<unknown> => {
  return (global as Record<string, unknown>).__test_body__ ?? {}
}
global.createError = ({
  statusCode,
  statusMessage,
  message,
  data,
}: {
  statusCode: number
  statusMessage?: string
  message?: string
  data?: unknown
}): Error & { statusCode: number; data?: unknown } => {
  const msg = statusMessage ?? message ?? 'Error'
  const err = new Error(msg) as Error & { statusCode: number; data?: unknown }
  err.statusCode = statusCode
  err.data = data
  return err
}

// Nuxt page/route composables stubs
global.definePageMeta = (_meta: unknown): void => {}
global.defineNuxtRouteMiddleware = (fn: unknown) => fn
global.navigateTo = (_path: string | unknown): unknown => _path
global.getRouterParam = (_event: unknown, name: string): string | undefined => {
  const params = (global as Record<string, unknown>).__test_router_params__ as Record<string, string> | undefined ?? {}
  return params[name]
}
global.setCookie = (_event: unknown, _name: string, _value: string, _opts?: unknown): void => {}
global.deleteCookie = (_event: unknown, _name: string, _opts?: unknown): void => {}
