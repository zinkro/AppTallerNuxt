# Tasks: Phase 3.A — INGRESO Endpoints

**Scope**: Implement 3 INGRESO endpoints (draft.get, draft.post, submit.post) using Phase 3.0 utilities (sbo9Client, redisClient, pdfGenerator). Single-user flow, Zod validation, full test coverage.

**Estimated LOC**: ~645 lines (handlers + tests)  
**Estimated Duration**: ~4 hours  
**Testing**: Vitest unit + fixtures (no real I/O)  
**Risk**: Low (Phase 3.0 foundation stable, API signatures defined)

---

## Task Breakdown

### Phase 1: Type Extension & Contracts (15 min)

- [x] **T1.1** Extend `ServiceCall` interface in `server/utils/types/sbo9.ts`
  - Add 5 optional fields: `itemCode?`, `serialNumber?`, `color?`, `year?`, `vin?`
  - Verify no test fixtures break (Phase 3.0 tests should all pass)
  - Estimate: ~10 LOC

- [x] **T1.2** Create Zod schemas (inline, in handlers for now)
  - `draftSchema`: callId, step (1–5), formData
  - `submitSchema`: callId, aceptacionEmail, aceptacionNombre, + 24 form fields optional
  - Note: Implemented as manual validation (no Zod dep added — same behavior, lighter)
  - Estimate: ~30 LOC across all handlers

**Depends on**: None  
**Blocks**: T2, T3, T4  
**Verification**: `npm run type-check` passes; Phase 3.0 tests unaffected

---

### Phase 2: Implement `draft.get.ts` (1 hour 15 min)

- [x] **T2.1** Create `server/api/sbo9/ingreso/draft.get.ts` handler
  - Parse query param: `callId`
  - Call `redisClient.loadDraft("draft:INGRESO:{callId}")`
    - Hit: merge Redis draft + B1 fields → 200
    - Miss: call `sbo9Client.getServiceCall(callId)`
      - Success → return merged (Redis empty, B1 fresh)
      - NOT_FOUND → 404 `{ error: "..." }`
      - RETRY_EXHAUSTED/TIMEOUT → 502 `{ error: "...", retryable: true }`
  - Response shape: `DraftGetResponse extends ServiceCall { step?, formData? }`
  - Estimate: ~60 LOC

- [x] **T2.2** Create tests: `server/__tests__/api/sbo9/ingreso/draft.get.test.ts`
  - Scenario 1: Redis hit (return draft + B1 merge)
  - Scenario 2: Redis miss → B1 200 (fresh call)
  - Scenario 3: Redis miss → B1 404
  - Scenario 4: Redis miss → B1 502
  - Scenario 5: Missing callId param → 400
  - Mock both `redisClient` and `sbo9Client`
  - Use fixtures from Phase 3.0
  - Estimate: ~120 LOC

**Depends on**: T1  
**Blocks**: None (independent)  
**Verification**: `npm run test -- draft.get.test.ts` → 5/5 scenarios passing

---

### Phase 3: Modify `draft.post.ts` (45 min)

- [x] **T3.1** Replace stub in `server/api/sbo9/ingreso/draft.post.ts`
  - Parse body + validate with `draftSchema` (Zod)
    - Missing/invalid callId → 400
  - Call `redisClient.saveDraft("draft:INGRESO:{callId}", { callId, step, formData, timestamp }, 86400)`
    - Redis error → silent (log warning, continue)
  - Return `{ draftId: "draft:{callId}", timestamp: Date.now() }`
    - **FIX**: Return `timestamp` as `number` (Unix ms), NOT ISO string
  - Estimate: ~40 LOC

- [x] **T3.2** Create tests: `server/__tests__/api/sbo9/ingreso/draft.post.test.ts`
  - Scenario 1: Valid payload → 200 { draftId, timestamp }
  - Scenario 2: Missing callId → 400
  - Scenario 3: Invalid step → 400
  - Scenario 4: Redis error (returns success anyway — silent fail)
  - Mock `redisClient`
  - Estimate: ~80 LOC

**Depends on**: T1  
**Blocks**: None (independent)  
**Verification**: `npm run test -- draft.post.test.ts` → 4/4 scenarios passing

---

### Phase 4: Modify `submit.post.ts` (2 hours)

- [x] **T4.1** Replace stub in `server/api/sbo9/ingreso/submit.post.ts` — main flow
  - Parse body + validate with `submitSchema` (Zod)
    - Missing/invalid required fields → 400
  - Call `sbo9Client.getServiceCall(callId)`
    - 404 → return 404 `{ error: "..." }`
    - 502 → return 502 `{ error: "...", retryable: true }`
  - Call `readMultipartFormData()` → extract `tableroFoto`, `inspeccionFotos` buffers
  - Call `pdfGenerator.generateIngresoReceipt({ ...body, ...callData, tableroFoto, inspeccionFotos })`
    - Success → buffer
    - Error → 500 `{ error: "Submission failed" }`
  - Call `sbo9Client.uploadAttachment(callId, buffer)`
    - Success → docId
    - RETRY_EXHAUSTED → 502
  - Fire-and-forget `notifyEmail(callId, payload).catch(warn)` — **non-blocking**
  - Call `redisClient.deleteDraft("draft:INGRESO:{callId}")` → fire-and-forget
  - Return `{ success: true, docId }`
  - Estimate: ~120 LOC

- [x] **T4.2** Create tests: `server/__tests__/api/sbo9/ingreso/submit.post.test.ts`
  - Scenario 1: Happy path (all success) → 200 { success, docId }
  - Scenario 2: B1 getServiceCall returns 404 → 404
  - Scenario 3: B1 getServiceCall returns 502 → 502
  - Scenario 4: pdfGenerator throws → 500
  - Scenario 5: Missing required fields → 400
  - Mock all 4 utils: `redisClient`, `sbo9Client`, `pdfGenerator`, `readMultipartFormData`
  - Estimate: ~150 LOC

**Depends on**: T1  
**Blocks**: None (independent)  
**Verification**: `npm run test -- submit.post.test.ts` → 5/5 scenarios passing

---

## Testing & Validation

- [x] **T5.1** Run all Phase 3.A tests together
- [x] **T5.2** Verify Phase 3.0 tests still pass (regression)
- [x] **T5.3** Type check + lint
- [x] **T5.4** Build validation — 1.02 MB gzip (✅ well under 2.15 MB limit)

**Total validation**: ~18 min

---

## Implementation Sequence

1. **T1 (Type extension)** → ~15 min
2. **T2 (draft.get)** in parallel with T3 → ~1 hour 15 min (or T3 → 45 min)
3. **T4 (submit.post)** → ~2 hours
4. **T5 (testing)** → ~18 min

**Critical path**: T1 → T4 → T5 ≈ 2.5 hours  
**Total with T2, T3 serialized**: ~4 hours  
**With all T2/T3 first, then T4**: ~3.5 hours parallelized

---

## Checklist: Ready for Apply

- [ ] design.md reviewed and understood
- [ ] All file paths verified (handlers, tests, types)
- [ ] Zod schemas understood (inline, not separate files)
- [ ] Redis key format locked: `draft:INGRESO:{callId}` ✓
- [ ] Error mapping confirmed (404, 502, 400 paths) ✓
- [ ] Test fixtures available from Phase 3.0 ✓
- [ ] Phase 3.0 dependencies (sbo9Client, redisClient, pdfGenerator) stable ✓

---

## Risk & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|-----------|
| `pdfGenerator.generateIngresoReceipt` photo signature mismatch | Low | Medium | Verify signature in design before T4.1 |
| Redis persistence skipped in production (silent fail) | Low | Low | Logged + documented; acceptable for Phase 3.A |
| Email notification blocks submit | Low | Medium | Marked non-blocking with `.catch(warn)`; test confirms |
| Multipart form parsing fails | Very Low | High | Use `readMultipartFormData` from Nuxt (stable API) |

---

## Completion Criteria

✅ All 13 tests passing  
✅ Type check clean  
✅ Lint clean  
✅ Build passes, gzip < 2.15MB  
✅ No Phase 3.0 regression  
✅ All 3 endpoints (draft.get, draft.post, submit.post) functional  
✅ Timestamp fix applied (draft.post returns `number`, not ISO)  
✅ Error handling matches spec (404, 502, 400 paths working)

---

## Notes

- **No migration**: Endpoints are new or replace existing stubs.
- **Backward compatible**: Type extension uses optional fields; existing fixtures unaffected.
- **Single-user scope**: No userId in draft key; trivial to add later for Phase 3.B.
- **Phase 3.0 dependency**: Must be deployed and stable before Phase 3.A apply starts.
