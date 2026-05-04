# Tasks: Phase 3.A INGRESO Integration

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 645 (400 LOC source + 245 LOC tests) |
| 400-line budget risk | HIGH (~60% over budget) |
| Chained PRs recommended | No |
| Suggested split | Single PR (core form integration, cannot split workflow) |
| Delivery strategy | exception-ok (maintainer accepted via context) |

**Decision needed before apply**: No
**Chained PRs recommended**: No
**400-line budget risk**: HIGH

### Justification for Single PR Exception

This is core form integration work:
- 3 tightly coupled endpoints form the INGRESO workflow (load draft → save draft → submit)
- Cannot split without breaking form interaction patterns
- Tests are comprehensive to reduce post-merge regressions
- All utilities (sbo9Client, redisClient, pdfGenerator) from Phase 3.0 are ready

---

## Phase 1: Type System (Foundation — Prerequisite)

- [x] 1.1 Extend `server/utils/types/sbo9.ts` — Add 5 optional fields to ServiceCall interface: `itemCode`, `serialNumber`, `color`, `year`, `vin`
  - TDD RED: Write 5 type conformance tests (existing fixtures + new fields)
  - TDD GREEN: Add interface fields
  - TDD REFACTOR: Verify backward compatibility, all 600+ baseline tests pass

---

## Phase 2: Endpoints — Core Implementation (Sequence-safe)

### 2.A: draft.get.ts Endpoint (Load draft from Redis or B1 fallback)

- [x] 2.1 **RED**: Write 5 failing tests for `server/api/sbo9/ingreso/draft.get.ts`
  - Test: Load from Redis (200, merged draft data)
  - Test: Load from B1 when no Redis draft (200, B1 fields)
  - Test: B1 ServiceCall not found (404, "Service call not found")
  - Test: B1 unavailable (502, "B1 service unavailable")
  - Test: Missing callId query param (400, "Missing callId")

- [x] 2.2 **GREEN**: Implement `server/api/sbo9/ingreso/draft.get.ts` handler (~40 LOC)
  - Extract callId from query param, validate presence
  - Attempt load from Redis via `redisClient.loadDraft("ingreso", callId, userId)`
  - Fall back to `sbo9Client.getServiceCall(callId)` if no Redis draft
  - Return merged data (Redis draft takes precedence if exists)
  - Propagate B1 errors (404, 502) with appropriate status codes

- [x] 2.3 **REFACTOR**: Extract `mapServiceCallToFormData()` helper function
  - Maps ServiceCall fields to INGRESO form shape
  - Reusable between draft.get and submit validation

### 2.B: draft.post.ts Endpoint (Save draft to Redis)

- [x] 2.4 **RED**: Write 4 failing tests for `server/api/sbo9/ingreso/draft.post.ts`
  - Test: Save draft to Redis (200, returns draftId + timestamp)
  - Test: Redis down (200, silent no-op, still returns response)
  - Test: Missing callId in body (400, Zod validation error)
  - Test: Concurrent saves maintain isolation (each user's draft separate)

- [x] 2.5 **GREEN**: Implement `server/api/sbo9/ingreso/draft.post.ts` handler (~30 LOC)
  - Validate body with ingresoSaveDraftSchema (Zod): callId, step, formData required
  - Call `redisClient.saveDraft("ingreso", callId, userId, { step, formData })`
  - Gracefully handle Redis failures (log but don't throw)
  - Return response: `{ draftId: "draft:INGRESO:{callId}", timestamp: Date.now() }`

- [x] 2.6 **REFACTOR**: Extract Zod schema `ingresoSaveDraftSchema` to `server/utils/schemas/ingreso.ts`
  - Define callId (string, UUID), step (enum or string), formData (object) validation
  - Reuse in both draft.post and submit.post endpoints

### 2.C: submit.post.ts Endpoint (Full B1 submission + PDF + email)

- [x] 2.7 **RED**: Write 6 failing tests for `server/api/sbo9/ingreso/submit.post.ts`
  - Test: Happy path (all steps, valid data, PDF generated, uploaded, email sent) — 200
  - Test: B1 ServiceCall not found (404, "Service call not found")
  - Test: B1 unavailable (502, "B1 service unavailable")
  - Test: PDF generation fails (500, "PDF generation failed")
  - Test: Email notification fails (200 with non-blocking warning flag)
  - Test: Missing required fields (400, Zod validation error)

- [x] 2.8 **GREEN**: Implement `server/api/sbo9/ingreso/submit.post.ts` handler (~60 LOC)
  - Validate body with ingresoSubmitSchema (Zod)
  - Extract: callId, aceptacionEmail, aceptacionNombre, remaining formData
  - Get ServiceCall (BLOCKING): `sbo9Client.getServiceCall(callId)` — throws on 404/502
  - Generate PDF (BLOCKING): `pdfGenerator.generateIngresoReceipt({...})` — throws on failure
  - Upload attachment (BLOCKING): `sbo9Client.uploadAttachment(callId, pdfBuffer, "pdf")`
  - Send email (NON-BLOCKING): `sbo9Client.notifyEmail(...)` wrapped in `.catch()` to log but not throw
  - Clean up draft (NON-BLOCKING): `redisClient.deleteDraft(...)` wrapped in `.catch()`
  - Return success: `{ success: true, docId: callId }`

- [x] 2.9 **REFACTOR**: Extract error handling helper `handleSubmissionError()`
  - Standardize BLOCKING vs NON-BLOCKING error flows
  - Return structured error response with `errorCode`, `message`, `nonBlockingWarnings`

---

## Phase 3: Verification & Delivery

- [x] 3.1 Run full test suite: `npm run test`
  - Expect: 600+ tests passing (Phase 2 baseline + Phase 3.0 foundation + Phase 3.A new)
  - Verify: 0 new regressions in existing tests
  - Verify: 100% test coverage for all 3 endpoints (happy path + 5-6 error scenarios per endpoint)

- [x] 3.2 Lint: `npm run lint`
  - Expect: 0 errors, 0 warnings in modified/new files

- [x] 3.3 Type check: `npm run type-check`
  - Expect: 0 type errors

- [ ] 3.4 Build: `npm run build`
  - Expect: succeeds, no build-time errors

- [ ] 3.5 Commit changes
  - Message: `feat(phase3a): implement INGRESO B1 integration endpoints (draft load/save, submission flow)`
  - Include: All 3 endpoint handlers, 5 new type fields, test suites, helper functions

---

## Implementation Order & Dependencies

1. **Phase 1 first**: Type extensions unlock tests for all 3 endpoints
2. **Phase 2.A**, **2.B**, **2.C** can run in parallel (independent endpoints) but share utilities:
   - `mapServiceCallToFormData()` helper used by 2.A and 2.C
   - `ingresoSaveDraftSchema` and validation used by 2.B and 2.C
3. **Phase 3** final: verification runs after all endpoints complete

---

## Success Criteria (All must pass)

✅ ServiceCall interface extended (5 optional fields, backward compatible)  
✅ draft.get endpoint works (Redis + B1 fallback, error handling)  
✅ draft.post endpoint works (Redis save, silent fallback on error)  
✅ submit.post endpoint works (full orchestration, blocking/non-blocking errors)  
✅ 100% test coverage for error scenarios (404, 502, 400, email failure, PDF failure)  
✅ All 600+ tests passing (0 regressions)  
✅ 0 lint errors, 0 type errors  
✅ Build succeeds  
✅ INGRESO form loads B1 data on mount (draft.get works)  
✅ Form drafts persist to Redis and reload correctly (draft.post + draft.get work)  
✅ Submission generates PDF, uploads to B1, sends email, cleans up draft (submit.post works)  

---

## Estimated Timeline

| Phase | Duration | Rationale |
|-------|----------|-----------|
| Phase 1 | 15 min | Simple interface extension + type tests |
| Phase 2.A | 60 min | New endpoint, Redis + B1 logic, 5 tests, helper extraction |
| Phase 2.B | 30 min | Simple wrapper, Zod schema, 4 tests |
| Phase 2.C | 90 min | Complex orchestration (5 blocking + 2 non-blocking steps), 6 tests, error helper |
| Phase 3 | 30 min | Full test run, lint, type-check, build, commit |
| **TOTAL** | **~4 hours** | Core integration work, comprehensive testing |

---

## Notes for Implementation (sdd-apply)

- Use TDD strictly: RED → GREEN → REFACTOR per endpoint
- Extract helpers (mapServiceCallToFormData, handleSubmissionError, ingresoSubmitSchema) immediately after GREEN
- Non-blocking email failures must log with context (callId, user, timestamp) for troubleshooting
- Redis failures are SILENT (graceful degradation) — user experience unaffected, just no draft saved
- All 3 endpoints share `callId` as the primary key for correlation across Redis, B1, PDF, email trails
- Type safety: use Zod for all request validation (callId, step, formData, aceptacion fields)
- Tests use existing `sbo9Client` mocks and new `redisClient` mocks from Phase 3.0
