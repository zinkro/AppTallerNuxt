export async function buildReadyResponse() {
  return {
    ready: true,
    app: 'healthy',
    cache: 'disabled (Phase 3)',
    database: 'disabled (Phase 3)',
    timestamp: new Date().toISOString(),
  }
}

export default defineEventHandler(async () => {
  try {
    return await buildReadyResponse()
  } catch (error) {
    throw createError({
      statusCode: 503,
      message: 'Service unavailable',
      data: { error: (error as Error).message },
    })
  }
})
