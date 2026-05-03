export default defineEventHandler(async () => {
  // Phase 1: Health check for sbo9 proxy
  // Phase 3: Will check actual sbo9dataapi connectivity
  return {
    status: 'ok',
    service: 'sbo9-proxy',
    timestamp: new Date().toISOString(),
  }
})
