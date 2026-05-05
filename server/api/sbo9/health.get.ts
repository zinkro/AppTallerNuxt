/**
 * Phase 3.F — GET /api/sbo9/health
 *
 * Returns system health including B1, Redis, circuit breaker checks.
 * 200 if healthy, 503 if degraded.
 */

import { getSystemHealth } from '../../utils/healthCheck'

export default defineEventHandler(async (event) => {
  const health = await getSystemHealth()

  if (health.status === 'degraded') {
    if (event) {
      setResponseStatus(event, 503)
    }
    return {
      ...health,
      message: 'One or more system components are degraded. Check checks object for details.',
    }
  }

  return health
})
