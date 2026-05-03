/**
 * Vitest setup — provides Nuxt/H3 auto-import stubs for unit tests.
 * Full Nuxt integration tests should use @nuxt/test-utils instead.
 */

// Stub Nuxt/H3 server composables used in event handlers
// These are auto-imported in Nuxt but not available in plain vitest
global.defineEventHandler = (handler: Function) => handler
global.getCookie = (_event: unknown, name: string) => {
  const cookies = (global as any).__test_cookies__ ?? {}
  return cookies[name] ?? undefined
}
global.getRouterParams = (_event: unknown) => {
  return (global as any).__test_router_params__ ?? {}
}
global.createError = ({
  statusCode,
  message,
  data,
}: {
  statusCode: number
  message: string
  data?: unknown
}) => {
  const err = new Error(message) as any
  err.statusCode = statusCode
  err.data = data
  return err
}
