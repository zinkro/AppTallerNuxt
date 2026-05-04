/**
 * Phase 3.0 — sbo9 $fetch stubs for integration tests
 *
 * Provides mock responses matching fixture files in ../fixtures/sbo9dataapi/.
 * Used instead of MSW since the project relies on Nuxt's $fetch (not native fetch).
 *
 * Usage:
 *   import { makeSbo9Stub, SBO9_SCENARIOS } from '../mocks/sbo9Handlers'
 *   vi.stubGlobal('$fetch', makeSbo9Stub(SBO9_SCENARIOS.SUCCESS))
 */

import { vi } from 'vitest'
import serviceCallSuccess from '../fixtures/sbo9dataapi/serviceCall.success.json'
import serviceCall404 from '../fixtures/sbo9dataapi/serviceCall.404.json'
import serviceCall502 from '../fixtures/sbo9dataapi/serviceCall.502.json'
import adjuntosSuccess from '../fixtures/sbo9dataapi/adjuntos.success.json'
import notificacionSuccess from '../fixtures/sbo9dataapi/notificacion.success.json'

export { serviceCallSuccess, serviceCall404, serviceCall502, adjuntosSuccess, notificacionSuccess }

export type Sbo9Scenario = 'SUCCESS' | 'NOT_FOUND' | 'BAD_GATEWAY' | 'TIMEOUT'

/**
 * Create a $fetch stub that simulates sbo9dataapi responses.
 *
 * @param scenario - Controls which response to simulate
 * @param callSequence - Optional: specify response per call index for retry testing
 */
export function makeSbo9Stub(
  scenario: Sbo9Scenario,
  callSequence?: Sbo9Scenario[],
): ReturnType<typeof vi.fn> {
  let callCount = 0

  return vi.fn(async (url: string) => {
    const seq = callSequence?.[callCount] ?? scenario
    callCount++

    if (url.includes('/adjuntos')) {
      return adjuntosSuccess
    }

    if (url.includes('/notificacion')) {
      return notificacionSuccess
    }

    // ServiceCall endpoint
    switch (seq) {
      case 'SUCCESS':
        return serviceCallSuccess

      case 'NOT_FOUND': {
        const err = Object.assign(new Error('Not Found'), { statusCode: 404 })
        throw err
      }

      case 'BAD_GATEWAY': {
        const err = Object.assign(new Error('Bad Gateway'), { statusCode: 502 })
        throw err
      }

      case 'TIMEOUT':
        return new Promise<never>(() => {}) // never resolves — triggers timeout race
    }
  })
}
