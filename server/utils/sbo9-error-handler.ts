// server/utils/sbo9-error-handler.ts

export interface Sbo9ErrorResponse {
  error: string
  upstream: string
  timestamp: string
  requestId?: string
}

export function handleSbo9Error(error: unknown): Sbo9ErrorResponse {
  const message = error instanceof Error ? error.message : String(error)
  return {
    error: message,
    upstream: 'sbo9dataapi',
    timestamp: new Date().toISOString(),
  }
}

export function createSbo9GatewayError(message: string) {
  return createError({
    statusCode: 502,
    message: 'Bad Gateway - sbo9dataapi unreachable',
    data: handleSbo9Error(new Error(message)),
  })
}
