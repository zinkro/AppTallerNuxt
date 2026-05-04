# Proposal: Phase 3.B — CONTROL B1 Integration

## Intent

Connect CONTROL form to real B1 data. Phase 3.A established the pattern (draft.get/post/submit); Phase 3.B replicates it with two adaptations: only 7 read-only fields (simpler), and `FotoTablero` photo upload as a second B1 attachment.

## Scope

### In Scope
- `draft.get.ts` (NEW) — Redis load + B1 fallback, 7 read-only fields
- `draft.post.ts` (REPLACE stub) — real Redis persistence
- `submit.post.ts` (REPLACE stub) — multipart form, PDF + photo upload to B1
- `ServiceCall` type extension — add optional `insurer?: string` field
- Unit + integration tests for all 3 endpoints

### Out of Scope
- Shared base abstraction across 3.A–3.D (deferred to post-3.D)
- Photo embedding in PDF (pdfGenerator doesn't support images)
- `Aseguradora` hard mapping (stays optional until B1 field confirmed)

## Capabilities

### New Capabilities
- `control-b1-draft-get`: Load CONTROL draft from Redis or B1 ServiceCall
- `control-b1-draft-post`: Save CONTROL form draft to Redis
- `control-b1-submit`: Submit CONTROL form — PDF + photo to B1, notify email

### Modified Capabilities
- `sbo9-types`: Add optional `insurer?: string` to `ServiceCall` type

## Approach

100% pattern reuse from Phase 3.A (copy-adapt). Three files, ~275 LOC total.

Key structural difference from INGRESO: `submit.post.ts` uses `readMultipartFormData()` (H3 built-in) instead of `readBody()`, enabling `FotoTablero` binary upload. Flow:

```
validate → getServiceCall → generateControlReport → uploadPDF
         → uploadPhoto (FotoTablero) → notifyEmail → deleteDraft
```

`generateControlReport()` already exists in `pdfGenerator.ts` (line 138). No new infrastructure.

`Aseguradora`: add `insurer?: string` to `ServiceCall` type and map as `sc.insurer ?? ''`. If B1 field is discovered later, update type before implement phase.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `server/api/sbo9/control/draft.get.ts` | New | Create — same pattern as INGRESO |
| `server/api/sbo9/control/draft.post.ts` | Replace stub | Redis persistence |
| `server/api/sbo9/control/submit.post.ts` | Replace stub | Multipart + photo upload |
| `server/utils/types/sbo9.ts` | Extend | Add `insurer?: string` |
| `server/api/__tests__/control-draft.test.ts` | New | Mirror ingreso-draft.test.ts |
| `server/api/__tests__/control-submit.test.ts` | New | Mirror ingreso-submit.test.ts |
| `server/__tests__/fixtures/sbo9dataapi/serviceCall.success.json` | Extend | Add `insurer` field |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| `Aseguradora` not in ServiceCall JSON | Medium | Optional field, renders empty string — no blocker |
| `readMultipartFormData()` parsing edge cases | Low | H3 built-in, tested in INGRESO pattern; add file size check |
| `FotoTablero` missing (form allows submission without it?) | Low | Validate as required in submit; 400 if absent |
| Photo upload fails after PDF uploaded | Low | Log warning, don't fail submission (PDF is primary) |

## Rollback Plan

All changes are additive:
- `draft.get.ts` is a new file — delete it to revert
- `draft.post.ts` and `submit.post.ts` stubs are in git — `git checkout` to revert
- `sbo9.ts` type addition is backward-compatible — remove `insurer?` if needed

## Dependencies

- Phase 3.0 Foundation: `sbo9Client`, `redisClient`, `pdfGenerator` (all live ✅)
- Phase 3.A INGRESO: pattern established, tests passing ✅
- `generateControlReport()` in pdfGenerator.ts (line 138) — already implemented ✅

## Success Criteria

- [ ] `draft.get.ts` loads from Redis or falls back to B1 ServiceCall
- [ ] `draft.post.ts` saves form data to Redis (graceful degradation if Redis down)
- [ ] `submit.post.ts` completes full flow: PDF + photo upload + email notify
- [ ] `FotoTablero` uploaded as second B1 attachment
- [ ] `generateControlReport()` called correctly (existing function)
- [ ] All unit + integration tests passing (no regressions on INGRESO)
- [ ] CONTROL Step 1 loads 7 B1 fields correctly in form
- [ ] `Aseguradora` renders as empty string if field not in B1 (no crash)
