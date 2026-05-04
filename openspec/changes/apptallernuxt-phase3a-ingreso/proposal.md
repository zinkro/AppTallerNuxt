# Proposal: Phase 3.A — INGRESO B1 Integration

## Intent

Connect the INGRESO form to real B1 data. Phase 2A delivered the UI; Phase 3.0 delivered the infrastructure (sbo9Client, redisClient, pdfGenerator). Phase 3.A wires them together. Without this, `ingreso.vue` fails silently on mount (missing GET draft endpoint) and submission never reaches B1.

## Scope

### In Scope
- `draft.get.ts` — NEW endpoint: load draft from Redis, fallback to B1 ServiceCall
- `draft.post.ts` — REPLACE stub: persist form data to Redis
- `submit.post.ts` — REPLACE stub: full 4-step B1 submission flow
- Extend `ServiceCall` type: add 5 missing fields (`itemCode`, `serialNumber`, `color`, `year`, `vin`)
- Unit + integration tests for all 3 endpoints (TDD-first)

### Out of Scope
- Photo binary upload to B1 (Phase 3.E — photos embedded in PDF for now)
- Auth middleware / userId in Redis key (deferred to Phase 3.F)
- `callId` passed as `form.docEntry` — mapping confirmed, no store changes needed
- Changes to `ingreso.vue`, `ingresoFormStore.ts`, `useAutoSave.ts`

## Capabilities

### New Capabilities
- `ingreso-draft-get`: GET endpoint that loads INGRESO form data from Redis or B1
- `ingreso-draft-post`: POST endpoint that persists INGRESO draft to Redis
- `ingreso-submit`: POST endpoint that executes full B1 submission flow

### Modified Capabilities
- `sbo9-type-definitions`: extend `ServiceCall` with 5 new fields (REQ-001 delta)

## Approach

**Approach A+B** (from exploration): replace stub bodies with real logic + Zod body validation.

1. Extend `ServiceCall` type (non-breaking additive change)
2. Implement `draft.get.ts`: `redisClient.loadDraft(key)` → fallback `sbo9Client.getServiceCall(callId)` → map to form shape
3. Replace `draft.post.ts`: `redisClient.saveDraft(key, payload)` → silent no-op if Redis down
4. Replace `submit.post.ts`: `getServiceCall` → `generateIngresoReceipt` → `uploadAttachment` → `notifyEmail` (non-blocking) → `deleteDraft` (fire-and-forget)

Redis key pattern (no auth yet): `draft:INGRESO:{callId}`

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `server/api/sbo9/ingreso/draft.get.ts` | New | GET handler — Redis load + B1 fallback |
| `server/api/sbo9/ingreso/draft.post.ts` | Modified | Replace stub → redisClient.saveDraft |
| `server/api/sbo9/ingreso/submit.post.ts` | Modified | Replace stub → 4-step B1 flow |
| `server/utils/types/sbo9.ts` | Modified | +5 fields to ServiceCall |
| `server/__tests__/api/ingreso/draft.get.test.ts` | New | 4 test scenarios |
| `server/__tests__/api/ingreso/draft.post.test.ts` | New | 3 test scenarios |
| `server/__tests__/api/ingreso/submit.post.test.ts` | New | 6 test scenarios |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| sbo9dataapi response missing 5 new fields | Med | Verify against fixture JSON before implementing; use optional fields (`field?: string`) |
| `form.docEntry` ≠ `callId` in sbo9dataapi | Low | Verified in exploration: `docEntry` IS the ServiceCall ID |
| Redis key collision across users (no auth yet) | Low | Acceptable until Phase 3.F; one draft per callId |
| PDF generation blocks request > 30s | Low | `generateIngresoReceipt` is synchronous Buffer — already tested in Phase 3.0 |
| Email failure blocks UI | None | Email step is non-blocking by design |

## Rollback Plan

All changes are additive or stub replacements:
- `draft.get.ts` is new — delete file to revert
- `draft.post.ts` / `submit.post.ts` — git revert to stub versions (both exist in git history)
- `ServiceCall` type extension — remove 5 optional fields; no runtime impact
- Tests are separate files — no regression risk to existing suite

## Dependencies

- Phase 3.0 Foundation: `sbo9Client`, `redisClient`, `pdfGenerator` (✅ complete)
- `makeSbo9Stub(scenario)` mock factory (✅ available in `sbo9Handlers.ts`)

## Success Criteria

- [ ] `GET /api/sbo9/ingreso/draft?callId=X` returns form data (Redis or B1)
- [ ] `POST /api/sbo9/ingreso/draft` persists to Redis; silent fallback if Redis down
- [ ] `POST /api/sbo9/ingreso/submit` completes full B1 flow (PDF attached, email sent)
- [ ] `ServiceCall` type has 5 new optional fields, TypeScript compiles without error
- [ ] All 13 new test scenarios pass
- [ ] Zero regressions to Phase 2 test suite
- [ ] `ingreso.vue` Step 1 pre-fills B1 data correctly on mount
