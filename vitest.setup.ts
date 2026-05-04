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
  message,
  data,
}: {
  statusCode: number
  message: string
  data?: unknown
}): Error & { statusCode: number; data?: unknown } => {
  const err = new Error(message) as Error & { statusCode: number; data?: unknown }
  err.statusCode = statusCode
  err.data = data
  return err
}
