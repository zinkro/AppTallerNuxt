// Phase 1: STUB — returns placeholder data
// Phase 3: Will call actual sbo9dataapi + cache results in Redis

/**
 * Builds stub response for a documents request.
 * Pure function: testable without H3 event context.
 */
export function buildDocumentsStubResponse(objType: string, docEntry: string) {
  return {
    message: 'Phase 1 SETUP: sbo9dataapi integration stub',
    objType,
    docEntry,
    hint: 'Real implementation in Phase 3 (PROXY)',
    data: {
      // Phase 3 will fetch from sbo9dataapi
    },
  }
}

export default defineEventHandler(async (event) => {
  const { objType, docEntry } = getRouterParams(event)
  return buildDocumentsStubResponse(objType ?? '', docEntry ?? '')
})
