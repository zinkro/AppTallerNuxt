# Tasks: Phase 3.0 — Foundation Infrastructure

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~970 LOC (520 source + 450 tests) |
| 400-line budget risk | **HIGH** |
| Chained PRs recommended | **YES** |
| Suggested split | PR1: Types + sbo9Client (~300 LOC) → PR2: redisClient + pdfGenerator + fixtures (~300 LOC) |
| Delivery strategy | single-pr (approval may require exception or chaining) |

**Decision needed before apply: YES** — Maintainer approval for either:
- Option A: Single PR with `size:exception` label
- Option B: Proceed with PR1 (Types + sbo9Client), then PR2 (remaining utilities + fixtures + tests)

**Chained PRs recommended: YES**
**400-line budget risk: HIGH**

---

## Implementation Order & Dependency Chain

1. **Types first** (Tier 1) — all other components depend on ServiceCall, SBO9APIError interfaces
2. **HTTP client + Redis client parallel** (Tier 2) — independent utilities
3. **PDF generator** (Tier 2) — uses types only, no dependency on HTTP/Redis
4. **Fixtures + Integration** (Tier 3) — mocks for all three utilities
5. **Dependencies + Config** (Tier 4) — env setup, package.json updates

---

## Phase 1: Type Definitions (Prerequisite — no dependencies)

- [x] 1.1 **Create `types/sbo9.ts`** — ServiceCall, SBO9APIError, ErrorCode discriminated union, FormSubmissionRequest, SBO9APIResponse interfaces
  - Export all 5 interfaces, 1 type union
  - Est: ~60 LOC (pure types)
  
- [x] 1.2 **Write tests for `types/sbo9.ts`** — type exhaustiveness, discriminated union coverage
  - Test: ErrorCode union exhaustive (red-green via `never` type check)
  - Test: ServiceCall interface shape conformance
  - Est: ~50 LOC tests
  - **Risk: LOW** (no logic, pure declarations)

---

## Phase 2a: HTTP Client Utility (Tier 2 — depends on 1.x)

- [x] 2a.1 **Write test: sbo9Client happy path** — RED test for `getServiceCall(callId)` returns mocked ServiceCall
  - Mock $fetch success: 200 → ServiceCall object
  - Assert: returns ServiceCall with correct shape
  - Est: ~25 LOC test

- [x] 2a.2 **Implement `server/utils/sbo9Client.ts`** — HTTP wrapper with native $fetch
  - Export: `getServiceCall(callId)`, `uploadAttachment(callId, file)`, `notifyEmail(callId, data)`
  - Auth: X-Internal-Secret header from env.SBO9_API_SECRET
  - Timeout: 5s hardcoded or from env
  - Est: ~80 LOC (GREEN)

- [x] 2a.3 **Write retry logic tests** — RED test for 3x exponential backoff on 502/timeout
  - Mock $fetch: fail (502) 2x, then succeed
  - Assert: sbo9Client retries exactly 2 times, then returns success
  - Assert: retry delays are [0ms, 500ms, 1000ms]
  - Est: ~35 LOC test

- [x] 2a.4 **Implement retry logic in sbo9Client** — RED/GREEN phase complete
  - Add internal `_fetch(url, opts, retries=0)` with backoff
  - Call from all 3 exports
  - Est: ~40 LOC (retry wrapper)

- [x] 2a.5 **Write error path tests** — RED test for 404, 502, timeout, network errors
  - Mock: all 4 error scenarios
  - Assert: each throws SBO9APIError with correct .code
  - Assert: timeout throws SBO9APIError(code: 'TIMEOUT')
  - Est: ~40 LOC test

- [x] 2a.6 **Implement error handling in sbo9Client**
  - Catch $fetch errors, map to SBO9APIError
  - Test exhaustion: after 3 retries, throw SBO9APIError(code: 'MAX_RETRIES')
  - Est: ~30 LOC (GREEN)

- [x] 2a.7 **TRIANGULATE sbo9Client** — edge cases, refactor for clarity
  - Ensure retry counter resets per call
  - Validate auth header always present
  - Test: auth header in all 3 methods
  - Est: ~20 LOC (refactor + 20 LOC edge case tests)

**Subtotal Phase 2a: ~150 LOC (source) + ~120 LOC (tests) = ~270 LOC**

---

## Phase 2b: Redis Client Utility (Tier 2 — depends on 1.x)

- [ ] 2b.1 **Write test: redis happy path** — RED test for `saveDraft(key, data)` saves to Redis
  - Mock ioredis: Client instance with `.set(key, value, 'EX', ttl)`
  - Assert: key saved with value + 24h TTL
  - Est: ~20 LOC test

- [ ] 2b.2 **Implement `server/utils/redisClient.ts`** — Draft persistence with fallback
  - Export: `saveDraft(key, data)`, `loadDraft(key)`, `deleteDraft(key)`
  - TTL: 24h from env.REDIS_TTL_HOURS or default 24
  - Connect: ioredis client from env.REDIS_URL
  - Est: ~70 LOC (GREEN)

- [ ] 2b.3 **Write fallback tests** — RED test for when Redis is unavailable (no-op mode)
  - Mock ioredis: throw connection error on `new Redis()`
  - Assert: redisClient returns no-op implementations
  - Assert: saveDraft/loadDraft don't throw, return null/undefined
  - Est: ~35 LOC test

- [ ] 2b.4 **Implement fallback behavior in redisClient**
  - Try-catch on Redis init, fall back to no-op functions
  - saveDraft/loadDraft return Promise<void>/Promise<null> when unavailable
  - Est: ~25 LOC (GREEN)

- [ ] 2b.5 **Write TTL + load/delete tests** — RED test for loadDraft retrieval + deleteDraft removal
  - Mock: saveDraft → loadDraft returns same data
  - Mock: deleteDraft → loadDraft returns null
  - Assert: TTL expiry (mock with time advancement if needed)
  - Est: ~30 LOC test

- [ ] 2b.6 **Implement load/delete in redisClient**
  - loadDraft: `.get(key)` and JSON.parse
  - deleteDraft: `.del(key)`
  - EST: ~25 LOC (GREEN)

- [ ] 2b.7 **TRIANGULATE redisClient** — error edge cases, JSON serialization
  - Test: corrupt Redis data → graceful null return
  - Test: JSON parse failure → silent fail, return null
  - Refactor: extract JSON helpers for clarity
  - Est: ~20 LOC (refactor + 25 LOC edge case tests)

**Subtotal Phase 2b: ~120 LOC (source) + ~100 LOC (tests) = ~220 LOC**

---

## Phase 2c: PDF Generator Utility (Tier 2 — depends on 1.x)

- [ ] 2c.1 **Write test: PDF output structure** — RED test for `generateIngresoReceipt()` returns Buffer
  - Assert: output is Buffer instance
  - Assert: Buffer length > 0
  - Est: ~15 LOC test

- [ ] 2c.2 **Implement `server/utils/pdfGenerator.ts`** — Base PDF templates for 4 form types
  - Export: `generateIngresoReceipt(data)`, `generateControlReport(data)`, `generateEntregaReceipt(data)`, `generateCierreReport(data)`
  - All return Buffer
  - Use @pdf-lib/pdf-lib with StandardFonts.Helvetica
  - Minimal templates: title + form data as key-value pairs
  - Est: ~110 LOC (GREEN)

- [ ] 2c.3 **Write document structure tests** — RED test for PDF contains expected fields
  - (Cannot easily test PDF text without OCR, so test: document page count, font presence)
  - Assert: 4 methods produce valid PDF Buffers (not corrupted)
  - Assert: no external HTTP calls during generation
  - Est: ~25 LOC test

- [ ] 2c.4 **Ensure no external resources in pdfGenerator**
  - Verify: StandardFonts.Helvetica only (no @font-face or network fonts)
  - Test: mock $fetch to ensure it's never called during PDF generation
  - Est: ~15 LOC test

- [ ] 2c.5 **TRIANGULATE pdfGenerator** — edge cases, data validation
  - Test: null/undefined data → graceful handling
  - Test: large data → doesn't crash PDF generation
  - Refactor: extract common PDF setup into helper
  - Est: ~20 LOC (refactor + 25 LOC edge case tests)

**Subtotal Phase 2c: ~110 LOC (source) + ~80 LOC (tests) = ~190 LOC**

---

## Phase 3: Testing Infrastructure (Tier 3 — depends on 1.x + 2.x)

- [ ] 3.1 **Create `server/__tests__/fixtures/sbo9dataapi/` directory**
  - Add JSON fixture files: `serviceCall.success.json`, `serviceCall.404.json`, `serviceCall.502.json`, `serviceCall.timeout.json`, `adjuntos.success.json`, `notificacion.success.json`
  - Each fixture: valid schema matching types/sbo9.ts
  - Est: ~60 LOC (6 JSON files × ~10 LOC each)

- [ ] 3.2 **Create `server/__tests__/mocks/sbo9Handlers.ts`** — MSW request handlers for all fixtures
  - Export: `handlers` array with 4 sbo9dataapi handlers (success, 404, 502, timeout)
  - Use fixtures from 3.1
  - Setup: server, beforeAll/afterEach MSW lifecycle
  - Est: ~40 LOC

- [ ] 3.3 **Write integration test `server/__tests__/integration/foundation.test.ts`**
  - Test suite: "Phase 3.0 Foundation"
  - 3 sub-suites: sbo9Client, redisClient, pdfGenerator
  - All mocks: MSW for HTTP, ioredis mock for Redis, no real IO
  - Est: ~100 LOC tests

  - **sbo9Client sub-suite**:
    - ✓ getServiceCall happy path + retry exhaustion
    - ✓ uploadAttachment timeout scenario
    - ✓ notifyEmail 502 scenario
    - ✓ All error types map to SBO9APIError
  
  - **redisClient sub-suite**:
    - ✓ saveDraft + loadDraft roundtrip
    - ✓ deleteDraft removes key
    - ✓ fallback when Redis unavailable
  
  - **pdfGenerator sub-suite**:
    - ✓ All 4 methods return valid Buffers
    - ✓ No external HTTP calls during generation
    - ✓ StandardFonts only (no network fonts)

**Subtotal Phase 3: ~100 LOC (fixtures + handlers) + ~100 LOC (integration tests) = ~200 LOC**

---

## Phase 4: Dependencies & Environment Setup (Tier 4 — depends on 3.x)

- [ ] 4.1 **Update `package.json`** — add runtime + dev dependencies
  - Runtime: `@pdf-lib/pdf-lib` (latest)
  - Dev: `@types/ioredis` (latest), `msw` (if not already present)
  - Note: ioredis will be imported conditionally in redisClient (no direct runtime dep if Redis unavailable)
  - Est: ~5 LOC

- [ ] 4.2 **Run `npm install`** to verify no conflicts
  - Ensure: all 494+ existing tests still pass after new deps
  - Est: ~1 min runtime

- [ ] 4.3 **Update `.env.example`** — add Phase 3 configuration
  - `SBO9_API_URL=http://localhost:3001/api/sbo9`
  - `SBO9_API_SECRET=dev-secret-key`
  - `REDIS_URL=redis://localhost:6379`
  - `REDIS_TTL_HOURS=24`
  - Est: ~5 LOC

- [ ] 4.4 **Verify `.env.local`** — ensure Phase 3 config present in dev environment
  - If missing, update with same values as .env.example
  - Est: ~1 LOC

**Subtotal Phase 4: ~10 LOC (config) + ~1 min runtime**

---

## Phase 5: Verification & Cleanup (Tier 5 — depends on all)

- [ ] 5.1 **Run full test suite** — `npm run test`
  - Assert: 494+ existing tests + ~350 new Phase 3 tests = ~844 total pass
  - Coverage: 100% for sbo9Client, redisClient, pdfGenerator
  - Est: ~3 min runtime

- [ ] 5.2 **Run linter & type check** — `npm run lint` + `npm run type-check`
  - Assert: 0 ESLint errors
  - Assert: 0 TypeScript type errors
  - Est: ~2 min runtime

- [ ] 5.3 **Verify build succeeds** — `npm run build`
  - Assert: 0 warnings, 0 errors
  - Assert: .output/ generated successfully
  - Est: ~3 min runtime

- [ ] 5.4 **Document Phase 3.0 completion**
  - Confirm all 11 files created
  - Confirm all 31 spec scenarios covered (7+7+8+5+4 across specs)
  - Confirm 0 external HTTP calls in test suite
  - Est: ~5 LOC comment/doc update

**Subtotal Phase 5: ~8 min runtime + verification**

---

## Success Criteria (All must PASS before PR)

| Criterion | Status |
|-----------|--------|
| ✅ All 11 files created (types, sbo9Client, redisClient, pdfGenerator, fixtures, handlers, integration test, package.json, env) | Must PASS |
| ✅ 100% test coverage for sbo9Client (happy path + all 3 error scenarios + retry exhaustion) | Must PASS |
| ✅ 100% test coverage for redisClient (save/load/delete + fallback + TTL) | Must PASS |
| ✅ PDF generator produces valid Buffer for all 4 form types | Must PASS |
| ✅ All 31 spec scenarios covered by tests | Must PASS |
| ✅ 0 lint errors (`npm run lint`) | Must PASS |
| ✅ 0 type errors (`npm run type-check`) | Must PASS |
| ✅ 0 external HTTP calls in test suite (all mocked via MSW) | Must PASS |
| ✅ `npm run test` passes: 844+ tests green | Must PASS |
| ✅ `npm run build` succeeds with zero warnings | Must PASS |
| ✅ All 494 existing tests still pass (no regressions) | Must PASS |

---

## Estimated Timeline

| Phase | Duration | Notes |
|-------|----------|-------|
| Phase 1 (Types) | ~30 min | Pure types, no logic |
| Phase 2a (HTTP Client) | ~1h 15 min | Most complex: retry + error handling |
| Phase 2b (Redis Client) | ~50 min | Fallback logic, simpler than 2a |
| Phase 2c (PDF Generator) | ~45 min | Template setup, minimal layout |
| Phase 3 (Fixtures + Integration) | ~30 min | Static data + test harness |
| Phase 4 (Dependencies) | ~15 min | npm install + env config |
| Phase 5 (Verification) | ~8 min | test + lint + build |
| **Total** | **~3h 50 min** | Excludes waiting for test runs |

---

## Deployment Strategy

**Recommended approach** (based on 400-line budget risk = HIGH):

**Option A: Single PR with maintainer exception**
- Use `size:exception` label
- Merge all 6-8 tasks as one PR
- Reviewer aware: ~970 LOC infrastructure (intentional, not feature bloat)

**Option B: Chained PRs (RECOMMENDED)**
- **PR #1**: Types (1.x) + sbo9Client (2a.x) + tests
  - ~300 LOC total
  - Reviewable in ~20 min
  - Can merge immediately
  
- **PR #2**: redisClient (2b.x) + pdfGenerator (2c.x) + fixtures + integration (3.x–5.x) + config (4.x) + tests
  - ~300 LOC total
  - Depends on PR #1 merge
  - Full verification suite included
  - Can merge once PR #1 is verified

**Choice**: Recommend **Option B (chained PRs)** to reduce per-PR complexity and allow earlier feedback.

---

## Notes

- **Strict TDD**: All tasks follow RED → GREEN → TRIANGULATE pattern
- **Mock-first**: Zero real HTTP/Redis calls in tests (MSW + ioredis mock)
- **No phase changes**: All 11 files are infrastructure, none affect existing Pages/Components/API stubs
- **Backward compatible**: Existing Phase 2 form stubs unchanged; Phase 3.A–3.D will call new utilities by import
- **Risk**: MEDIUM (Redis fallback edge cases, PDF structure compatibility with B1 requirements)
