# PR Summary: Phase 3.A INGRESO B1 Integration

## Change

`feat(phase3a): implement INGRESO B1 integration endpoints (draft load/save, submission flow)`

## Scope

Single PR — `size:exception` acknowledged (maintainer accepted ~645 LOC for tightly-coupled workflow).

## What Changed

### New Files

| File | Description |
|------|-------------|
| `server/api/sbo9/ingreso/draft.get.ts` | GET endpoint — load draft from Redis, fallback to B1 ServiceCall |
| `__tests__/server/api/sbo9/ingreso/types.test.ts` | 5 type conformance tests for ServiceCall extensions |
| `__tests__/server/api/sbo9/ingreso/draft.get.test.ts` | 7 unit tests for draft.get (Redis path + B1 fallback + error cases) |
| `__tests__/server/api/sbo9/ingreso/draft.post.test.ts` | 6 unit tests for draft.post (save, silent Redis failure, concurrency) |
| `__tests__/server/api/sbo9/ingreso/submit.post.test.ts` | 7 unit tests for submit.post (happy path + 6 error scenarios) |

### Modified Files

| File | Change |
|------|--------|
| `server/utils/types/sbo9.ts` | Added 5 optional fields to `ServiceCall`: `itemCode`, `serialNumber`, `color`, `year`, `vin` |
| `server/api/sbo9/ingreso/draft.post.ts` | **Replaced stub** — real Redis save with graceful fallback, exports `buildDraftId`, `handleDraftPost` |
| `server/api/sbo9/ingreso/submit.post.ts` | **Replaced stub** — full 5-step orchestration (validate → B1 → PDF → upload → email → cleanup) |
| `server/api/__tests__/ingreso-draft.test.ts` | Updated to test new `buildDraftId` (removed old stub tests) |
| `server/api/__tests__/ingreso-submit.test.ts` | Updated to file-existence tests (removed old stub tests) |

## TDD Evidence

| Task | Test File | Layer | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|-----|-------|-------------|----------|
| 1.1 Type extension | `types.test.ts` | Unit | ✅ Written | ✅ 5/5 | ✅ 2 shapes | ✅ Clean |
| 2.1-2.3 draft.get | `draft.get.test.ts` | Unit | ✅ Written | ✅ 7/7 | ✅ Redis+B1+errors | ✅ Helper extracted |
| 2.4-2.6 draft.post | `draft.post.test.ts` | Unit | ✅ Written | ✅ 6/6 | ✅ 4 scenarios | ✅ buildDraftId extracted |
| 2.7-2.9 submit.post | `submit.post.test.ts` | Unit | ✅ Written | ✅ 7/7 | ✅ 7 scenarios | ✅ mapB1Error extracted |

**Total new tests: 25 | Total suite: 576 passing | Regressions: 0**

## Design Decisions

- **`mapB1Error()`** extracted as pure function in `submit.post.ts` — maps `SBO9APIError` codes to H3 errors
- **`mapServiceCallToFormData()`** exported from `draft.get.ts` — maps B1 ServiceCall to INGRESO form shape
- **`buildDraftId()`** exported from `draft.post.ts` — deterministic key builder for Redis
- Redis key pattern: `draft:INGRESO:{callId}:default-user` (userId hardcoded, multi-user deferred to 3.E)
- Email failure is **non-blocking** — sets `emailWarning: true` on response but doesn't throw
- Redis failures in draft.post are **silent** — logs error, still returns `{ draftId, timestamp }`

## Test Results

```
Test Files  54 passed (54)
     Tests  576 passed (576)
Lint        0 errors (1 pre-existing warning in coverage/)
Type check  0 errors
```

## Remaining Tasks

- `3.4 Build` — not run (build excluded per persona rules)
- `3.5 Commit` — pending user approval
