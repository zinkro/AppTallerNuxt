# Tasks: Phase 3.B — CONTROL B1 Integration

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~260 LOC (source) + ~223 LOC (tests) = ~483 LOC |
| 400-line budget risk | **MEDIUM** |
| Chained PRs recommended | **No** |
| Suggested split | Single PR acceptable (form integration, cannot split photo flow) |
| Delivery strategy | `single-pr` with exception acceptable |

**Decision needed before apply**: No  
**Chained PRs recommended**: No  
**400-line budget risk**: MEDIUM

---

## Phase 1: Type & Helper Foundations (~25 LOC)

- [x] 1.1 Extend `ServiceCall` interface in `server/utils/types/sbo9.ts` — add `insurer?: string` field
  - Also create/export `ControlSubmitResponse` interface with `{ success: boolean; docId: string; photoWarning?: boolean; emailWarning?: boolean }`
  - Est: ~5 LOC source + ~3 LOC tests
  - Risk: LOW

- [x] 1.2 Create `validatePhotoFile()` helper in `server/utils/helpers/photoValidation.ts`
  - Check MIME: only `image/jpeg`, `image/png` allowed (throw 400 on mismatch)
  - Check size: max 5 MB (throw 413 on oversized)
  - Export as pure function for unit testing
  - Est: ~20 LOC source + ~30 LOC tests (5 test cases: valid JPEG, valid PNG, invalid MIME, oversized, edge case)
  - Risk: LOW (pure logic, no dependencies)

---

## Phase 2: Endpoint Implementation — Strict TDD (RED → GREEN → REFACTOR)

### Task 3: draft.get.ts (NEW endpoint)

- [x] 2.1 RED: Write 5 failing tests in `server/__tests__/api/sbo9/control/draft.get.test.ts`
  - Test 3.1: Redis hit → returns cached draft + 200
  - Test 3.2: Redis miss → calls `sbo9Client.getServiceCall()` → maps to form data → 200
  - Test 3.3: `callId` missing → 400 "callId required"
  - Test 3.4: `getServiceCall` returns 404 → 404 "Service call not found"
  - Test 3.5: `getServiceCall` fails (502) → 502 "B1 service unavailable"
  - Setup: mock `redisClient.loadDraft()`, mock `sbo9Client.getServiceCall()`, mock `mapServiceCallToFormData()`
  - Est: ~60 LOC tests

- [x] 2.2 GREEN: Implement `server/api/sbo9/control/draft.get.ts`
  - Query param: `callId` (required)
  - Call `redisClient.loadDraft("draft:CONTROL:{callId}")` → if hit, return cached data
  - If miss, call `sbo9Client.getServiceCall(callId)` with error handling
  - Map response via `mapServiceCallToFormData()` (reuse from Phase 3.A INGRESO)
  - Return `{ success: true, formData: {...}, cacheHit: boolean }`
  - Est: ~40 LOC source

- [x] 2.3 REFACTOR: Ensure consistency with `server/api/sbo9/ingreso/draft.get.ts`; add JSDoc comments

---

### Task 4: draft.post.ts (REPLACE stub)

- [x] 2.4 RED: Write 4 failing tests in `server/__tests__/api/sbo9/control/draft.post.test.ts`
  - Test 4.1: Happy path (valid callId + step) → saves to Redis + 200 `{ draftId, timestamp: number }`
  - Test 4.2: Missing `callId` → 400 "callId required"
  - Test 4.3: Redis error (e.g., connection refused) → silently continue, return 200 anyway
  - Test 4.4: `timestamp` in response is a number (not string/Date)
  - Setup: mock `redisClient.saveDraft()`, spy on console.error for silent Redis failure
  - Est: ~50 LOC tests

- [x] 2.5 GREEN: Implement `server/api/sbo9/control/draft.post.ts`
  - Parse body: `{ callId, step, formData }`
  - Validate with Zod: require `callId` (string) + `step` (string)
  - Call `redisClient.saveDraft("draft:CONTROL:{callId}", {...}, 86400)` (24h TTL)
  - Catch Redis errors silently (log only)
  - Return `{ draftId: "draft:CONTROL:{callId}", timestamp: Date.now() }`
  - Est: ~25 LOC source

- [x] 2.6 REFACTOR: Compare with Phase 3.A INGRESO draft.post.ts for consistency

---

### Task 5: submit.post.ts (REPLACE stub with multipart + photo)

- [x] 2.7 RED: Write 7 failing tests in `server/__tests__/api/sbo9/control/submit.post.test.ts`
  - Test 5.1: Happy path (valid form + valid photo) → full flow → 200 `{ success: true, docId }`
  - Test 5.2: Photo MIME is PDF (invalid) → 400 "Invalid photo format"
  - Test 5.3: Photo size > 5MB → 413 "Photo too large"
  - Test 5.4: `getServiceCall` returns 404 → 404 (BLOCKING error)
  - Test 5.5: PDF upload to B1 fails (502) → 502 (BLOCKING error)
  - Test 5.6: Photo upload to B1 fails (502) → 200 `{ success: true, photoWarning: true }` (SOFT error)
  - Test 5.7: Email notification fails → 200 `{ success: true, emailWarning: true }` (NON-BLOCKING)
  - Setup: mock `readMultipartFormData()`, mock `sbo9Client.*`, mock `pdfGenerator.*`, mock `redisClient.*`
  - Est: ~80 LOC tests

- [x] 2.8 GREEN: Implement `server/api/sbo9/control/submit.post.ts`
  - Call `readMultipartFormData(event)` → extract text fields (controllerName, observations, inputControl01-10, aceptacionEmail) + file (FotoTablero)
  - Call `validatePhotoFile(FotoTablero)` → throw 400/413 if invalid
  - Call `sbo9Client.getServiceCall(callId)` (BLOCKING; if fail → 502)
  - Call `pdfGenerator.generateControlReport({...formData, ...serviceCall})` (BLOCKING; if fail → 500)
  - Call `sbo9Client.uploadAttachment(callId, pdfBuffer, "pdf")` (BLOCKING; if fail → 502)
  - Try `sbo9Client.uploadAttachment(callId, fotoBuffer, "photo")` — catch errors silently, set `photoWarning = true`
  - Try `sbo9Client.notifyEmail(callId, {...})` — catch errors silently (only log)
  - Call `redisClient.deleteDraft(...)` (fire-and-forget)
  - Return `{ success: true, docId: callId, photoWarning?, emailWarning? }`
  - Est: ~50 LOC source

- [x] 2.9 REFACTOR: Extract multipart parsing into reusable helper if used elsewhere; add JSDoc

---

## Phase 3: Testing & Quality Verification

- [x] 3.1 Run full test suite: `npm run test`
  - Expect: 600+ passing (Phase 2 + Phase 3.0 + Phase 3.A + Phase 3.B combined)
  - If any fail, debug + fix

- [x] 3.2 Lint check: `npm run lint`
  - Expect: 0 errors, 0 warnings
  - Fix any violations

- [x] 3.3 Type check: `npm run type-check`
  - Expect: 0 errors
  - Fix any type mismatches

- [ ] 3.4 Coverage review (optional): Verify `photoValidation.test.ts` + endpoint tests cover happy path + all error branches

---

## Phase 4: Git Commit & Verification

- [ ] 4.1 Stage all changes: `git add server/api/sbo9/control/*.ts server/utils/helpers/*.ts server/utils/types/sbo9.ts server/__tests__/...`

- [ ] 4.2 Commit with message: `feat(phase3b): implement CONTROL B1 integration with multipart photo upload`
  - Ensure commit message follows conventional commits
  - Verify commit is clean (no untracked files)

- [ ] 4.3 Final verification:
  - Confirm all endpoints are wired
  - Confirm draft.get.ts exists (was missing from Phase 2)
  - Confirm submit.post.ts handles multipart correctly
  - Confirm photo validation works for all MIME + size cases

---

## File Reference

| File | Action | Status |
|------|--------|--------|
| `server/utils/types/sbo9.ts` | Modify | Extend ServiceCall + new ControlSubmitResponse |
| `server/utils/helpers/photoValidation.ts` | Create | New helper, exported |
| `server/api/sbo9/control/draft.get.ts` | Create | NEW endpoint |
| `server/api/sbo9/control/draft.post.ts` | Modify | Replace stub |
| `server/api/sbo9/control/submit.post.ts` | Modify | Replace stub with multipart |
| `server/__tests__/api/sbo9/control/draft.get.test.ts` | Create | 5 test scenarios |
| `server/__tests__/api/sbo9/control/draft.post.test.ts` | Create | 4 test scenarios |
| `server/__tests__/api/sbo9/control/submit.post.test.ts` | Create | 7 test scenarios |
| `server/__tests__/api/sbo9/control/photo-validation.test.ts` | Create | 5 test scenarios |

---

## Success Criteria

✅ ServiceCall type extended with `insurer?: string`  
✅ `validatePhotoFile` helper created + tested (MIME + size checks)  
✅ `draft.get.ts` created (Redis + B1 fallback)  
✅ `draft.post.ts` replaced (Redis save + timestamp)  
✅ `submit.post.ts` replaced (multipart + photo validation + full flow)  
✅ Photo upload to B1 working  
✅ Soft errors working (photo/email failures non-blocking)  
✅ All 600+ tests passing  
✅ 0 lint/type errors  
✅ Single PR committed  

---

## Time Estimate

- Task 1: ~10 min
- Task 2: ~20 min (helper + tests)
- Task 3: ~30 min (draft.get, proven pattern)
- Task 4: ~20 min (draft.post, proven pattern)
- Task 5: ~90 min (submit.post, new multipart logic)
- Task 6: ~20 min (tests + verification)
- **Total: ~190 min (~3.2 hours)**
