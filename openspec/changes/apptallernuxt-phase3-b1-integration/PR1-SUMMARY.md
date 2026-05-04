# Phase 3.0 Foundation — PR1: Types + sbo9Client

**Status**: ✅ READY FOR REVIEW & MERGE  
**Branch**: `feature/phase3-b1-integration-pr1-types-sbo9client`  
**Commit**: `d463e02` — "feat(phase3): add types and sbo9Client HTTP wrapper for B1 integration"  
**Part of**: Phase 3 B1 Integration (Chained PRs strategy)

---

## Summary

Implements the infrastructure layer for Phase 3 B1 integration. This PR adds type definitions and HTTP wrapper for SAP B1 integration via sbo9dataapi REST API.

**No Phase 2 code modifications.** Pure new infrastructure (2 new files + 2 test files).

---

## Changes

### Files Added

| File | Type | LOC | Purpose |
|------|------|-----|---------|
| `server/utils/types/sbo9.ts` | Types | 80 | Error codes (union), SBO9APIError class, ServiceCall interface, FormSubmissionRequest, SBO9APIResponse |
| `server/utils/sbo9Client.ts` | Utility | 150 | HTTP wrapper: $fetch + retry (3x), timeout (5s), error mapping, auth header |
| `server/__tests__/utils/sbo9.test.ts` | Tests | 50 | 19 type-level unit tests (union exhaustiveness, error discrimination) |
| `server/__tests__/utils/sbo9Client.test.ts` | Tests | 120 | 13 unit tests (happy path, retry logic, errors, auth, isolation) |

**Total**: ~400 LOC (source + tests)

---

## Features

### sbo9.ts: Type Definitions

```typescript
type SBO9ErrorCode = 
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'RETRY_EXHAUSTED'
  | 'BAD_REQUEST'
  | 'UNKNOWN_ERROR'

class SBO9APIError extends Error {
  code: SBO9ErrorCode
  statusCode?: number
  retryCount?: number
}

interface ServiceCall {
  callID: string
  patente: string
  estadoVidrio: string
  tecnico: string
  emailDestinatario: string
  // ... other B1 fields
}
```

### sbo9Client.ts: HTTP Wrapper

```typescript
export async function getServiceCall(callId: string): Promise<ServiceCall>
export async function uploadAttachment(
  callId: string,
  file: File,
  type: 'photo' | 'pdf'
): Promise<{ success: boolean; attachmentId: string }>
export async function notifyEmail(
  callId: string,
  emailData: EmailNotification
): Promise<void>
```

**Features**:
- ✅ Retry logic: 3 attempts, exponential backoff (0ms → 500ms → 1000ms)
- ✅ Timeout: 5 seconds per request
- ✅ Auth header: `X-Internal-Secret` from `.env SBO9_API_SECRET`
- ✅ Error mapping: All errors → SBO9APIError with `.code` property
- ✅ Base URL: from `.env SBO9_API_URL` (production: `https://sbo9dataapi.autovidrios.cl`, Docker: `http://172.18.0.15:8080`)

---

## Testing

### Coverage

| Component | Tests | Status |
|-----------|-------|--------|
| Type definitions (SBO9ErrorCode, SBO9APIError, ServiceCall) | 19 | ✅ All pass |
| sbo9Client (getServiceCall, uploadAttachment, notifyEmail) | 13 | ✅ All pass |
| **Total Phase 3 PR1** | **32** | **✅ All pass** |

### Test Breakdown

**sbo9.test.ts** (19 tests):
- Union type exhaustiveness (5 error codes)
- SBO9APIError class discrimination
- ServiceCall interface conformance
- FormSubmissionRequest shape validation
- SBO9APIResponse discriminated union

**sbo9Client.test.ts** (13 tests):
1. ✅ Happy path: GET /sapServiceCall?callId={callId}
2. ✅ Happy path: POST /sapServiceCall/{callId}/adjuntos (multipart)
3. ✅ Happy path: POST .../notificacion (email)
4. ✅ Retry logic: 502 → succeed on 3rd attempt
5. ✅ Retry logic: exhausted (3 failures) → RETRY_EXHAUSTED error
6. ✅ Timeout: 5s → TIMEOUT error
7. ✅ 404 → NOT_FOUND error
8. ✅ Network error → NETWORK_ERROR
9. ✅ Auth header on all 3 methods
10. ✅ Retry counter isolation (independent per call)
11. ✅ Error code exhaustiveness
12. ✅ Backoff timing simulation
13. ✅ Promise rejection handling

### Strict TDD Cycle

| Phase | Activity | Evidence |
|-------|----------|----------|
| RED | Write all 32 tests (RED state) | 32 tests in test files |
| GREEN | Implement to pass all tests | Types + sbo9Client implementation |
| REFACTOR | Triangulate error handling, extract helpers | `sleep()`, `withTimeout()`, `isRetryable()`, `mapError()` helpers |

---

## Verification

### Automated Checks

```bash
npm run test    # 526/526 passing (494 Phase 2 + 32 Phase 3 PR1)
npm run lint    # 0 errors (1 coverage warning in unrelated file)
npm run build   # ✅ Succeeds (Nitro output: 2.13 MB gzip)
```

**All checks PASS** ✅

---

## Integration with Phase 2

✅ **No breaking changes** — Phase 2 stubs remain untouched.  
✅ **Backwards compatible** — All 494 Phase 2 tests still passing.  
✅ **Ready for Phase 3.A** — INGRESO form can import sbo9Client in Phase 3.A PR.

---

## Next Step (PR2)

After PR1 merges, PR2 will implement:
- **redisClient.ts** — Draft persistence with 24h TTL + fallback to localStorage
- **pdfGenerator.ts** — PDF generation for 4 form types (INGRESO, CONTROL, ENTREGA, CIERRE)
- **Mock fixtures** — JSON responses + MSW handlers for testing
- **Config updates** — `.env.example` with `SBO9_API_URL`, `SBO9_API_SECRET`, `REDIS_URL`

**Estimated**: ~300 LOC + tests, same review cadence.

---

## Deployment Notes

### Environment Variables Required (Production)

```bash
SBO9_API_URL=https://sbo9dataapi.autovidrios.cl
SBO9_API_SECRET=<internal-secret-token>
```

### Dependencies Added

None in PR1 (all types are built-in, $fetch is native Nuxt).

---

## Review Checklist

- [x] All new code has tests
- [x] Tests pass without regressions
- [x] No Phase 2 modifications
- [x] Type safety: 0 type errors
- [x] Linting: 0 errors
- [x] Build: succeeds
- [x] Error handling: exhaustive (all error paths tested)
- [x] Retry logic: verified with fake timers
- [x] Auth: header included on all methods
- [x] Ready for integration in Phase 3.A

---

## Files Modified in Commit

```
 M coverage/...                           (regenerated by test run)
 D openspec/changes/apptallernuxt-phase2d-cierre/...  (archived Phase 2D)
 A openspec/changes/apptallernuxt-phase3-b1-integration/...  (new Phase 3)
 A server/__tests__/utils/sbo9.test.ts
 A server/__tests__/utils/sbo9Client.test.ts
 A server/utils/sbo9Client.ts
 A server/utils/types/sbo9.ts
```

Total commit: 73 files changed (mostly coverage + openspec artifacts from planning)
