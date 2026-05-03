export function buildHealthResponse() {
  return {
    status: 'ok',
    app: 'AppTallerNuxt',
    version: '1.0.0-phase-1',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  }
}

export default defineEventHandler(() => {
  return buildHealthResponse()
})
