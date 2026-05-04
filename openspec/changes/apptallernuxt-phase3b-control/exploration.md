# Exploration: Phase 3.B — CONTROL B1 Integration

**Date**: 2026-05-04  
**Change**: apptallernuxt-phase3b-control  
**Status**: Exploration complete

---

## Current State

### What exists today (Phase 2B stubs)
- `server/api/sbo9/control/draft.post.ts` — stub, returns `{ draftId, timestamp }`, no Redis
- `server/api/sbo9/control/submit.post.ts` — stub, validates 10 radio fields, returns `{ success, controlId }`
- **Missing**: `draft.get.ts` — not created (same gap INGRESO had before Phase 3.A)

### What Phase 3.A established (reusable pattern)
- `draft.get.ts` — Redis load → B1 fallback → `mapServiceCallToFormData()`
- `draft.post.ts` — `saveDraft()` to Redis, graceful degradation
- `submit.post.ts` — validate → `getServiceCall()` → `generatePDF()` → `uploadAttachment()` → `notifyEmail()` → `deleteDraft()`
- `sbo9Client`, `redisClient`, `pdfGenerator` — all production-ready and tested
- `generateControlReport(data)` — **already implemented** in `pdfGenerator.ts` (line 138-142)

---

## Form Structure

### Step 1 — Identificación (7 fields, all read-only)

| Field | Label | B1 ServiceCall mapping |
|-------|-------|----------------------|
| `callID` | Llamada ID | `sc.callId` |
| `custmrName` | Nombre Cliente | `sc.clientName` |
| `Vehiculo` | Vehículo | `sc.vehicleModel` |
| `U_PATENTE` | Patente | `sc.vehiclePlate` |
| `TipoServicio` | Tipo de Servicio | `sc.status` (proxy) |
| `U_TIPOVIDRIO` | Tipo de Vidrio | `sc.itemCode` (optional) |
| `Aseguradora` | Aseguradora | *not in current ServiceCall — needs discovery* |

> **Note**: `Aseguradora` has no direct mapping in the current `ServiceCall` type. Either it comes from a different B1 field, or it needs a type extension (similar to Phase 3.A adding `itemCode`, `serialNumber`, etc.).

### Step 2 — Control QA (10 radios + 1 photo, all required)

| Field | Type | Validation |
|-------|------|-----------|
| `inputControl01`–`inputControl09` | radio | `'check' \| 'ninguno'` |
| `inputControl10` | radio (ADAS) | `'si' \| 'n-a' \| 'no'` |
| `FotoTablero` | file | JPG/PNG < 5MB, mandatory |

### Field Count Breakdown
- Step 1 read-only: **7**
- Step 2 QA radios: **10**
- Step 2 photo: **1**
- **Total: 18** ✅

---

## Affected Files

| File | Action | Reason |
|------|--------|--------|
| `server/api/sbo9/control/draft.get.ts` | **CREATE** | Missing, same gap as INGRESO before 3.A |
| `server/api/sbo9/control/draft.post.ts` | **REPLACE** | Stub → real Redis persistence |
| `server/api/sbo9/control/submit.post.ts` | **REPLACE** | Stub → full orchestration |
| `server/utils/types/sbo9.ts` | **EXTEND** | Add `Aseguradora` / insurer field if missing |
| `server/api/__tests__/control-draft.test.ts` | **CREATE** | Mirror ingreso-draft.test.ts pattern |
| `server/api/__tests__/control-submit.test.ts` | **CREATE** | Mirror ingreso-submit.test.ts pattern |
| `server/__tests__/fixtures/sbo9dataapi/serviceCall.success.json` | **EXTEND?** | Add insurer field if needed |

---

## Integration Flow (confirmed reuse)

```
draft.get (NEW):
  GET /api/sbo9/control/draft?callId=X
  → loadDraft(`draft:CONTROL:{callId}:default-user`)
  → if found: return draft
  → else: getServiceCall(callId) → mapServiceCallToControlFormData()

draft.post (REPLACE stub):
  POST /api/sbo9/control/draft  { callId, step, formData }
  → saveDraft(`draft:CONTROL:{callId}:default-user`, { step, formData })
  → return { draftId, timestamp }

submit.post (REPLACE stub):
  POST /api/sbo9/control/submit  { callId, ...controlFields, FotoTablero? }
  → validate 10 radios + callId required
  → getServiceCall(callId)  [BLOCKING]
  → generateControlReport({ ...formData, ...serviceCall })  [BLOCKING]
  → uploadAttachment(callId, pdfBuffer, 'pdf')  [BLOCKING]
  → notifyEmail(callId, { formType: 'CONTROL' })  [NON-BLOCKING]
  → deleteDraft(draftKey)  [fire-and-forget]
  → return { success: true, docId: callId }
```

**Photo handling**: `FotoTablero` is accepted via multipart/form-data. Phase 3.A doesn't have photos so this is the one NEW element. The photo should be uploaded as a second attachment or included in the PDF (embedding not supported by current `pdfGenerator` — it only renders text via `renderFields`).

---

## Differences vs INGRESO

| Dimension | INGRESO (3.A) | CONTROL (3.B) |
|-----------|--------------|--------------|
| Fields | 39 (5 steps) | 18 (2 steps) |
| Step 1 read-only | 13 fields | 7 fields |
| Step 2+ capture | 26 fields (text, radio, drawing, signature) | 10 radios + 1 photo |
| Photo | ❌ None | ✅ `FotoTablero` (1 mandatory) |
| Drawing/Signature | ✅ Yes | ❌ None |
| PDF generator | `generateIngresoReceipt` | `generateControlReport` ✅ already exists |
| B1 field mapping | 13 fields mapped | 7 fields — 1 uncertain (`Aseguradora`) |
| Pattern reuse | — | **100% reuse** except photo upload logic |

---

## Key Risk: Photo Upload

The `FotoTablero` file needs to be handled in `submit.post.ts`. Two options:

| Option | Description | Pros | Cons |
|--------|-------------|------|------|
| **A: Upload as 2nd attachment** | After PDF upload, call `uploadAttachment(callId, photoBuffer, 'jpg')` | Clean, consistent with existing API | Requires `readMultipartFormData()` instead of `readBody()` |
| **B: Embed note in PDF** | Include "photo attached separately" text in PDF, skip binary upload | Zero new complexity | Loses the photo entirely |
| **C: Upload photo only, skip PDF** | Upload `FotoTablero` directly | Simpler | Loses control report PDF |

**Recommendation**: Option A — upload PDF first (control report), then photo as second attachment. The `submit.post.ts` needs `readMultipartFormData()` to parse FormData. This is the only structural difference from INGRESO's `submit.post.ts`.

---

## Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|-----------|
| `Aseguradora` not in `ServiceCall` type | Medium | Inspect sbo9dataapi response or add optional field `insurer?` to type |
| Photo multipart parsing unfamiliar | Low-Medium | Use `readMultipartFormData()` — Nuxt H3 built-in, well-documented |
| `pdfGenerator` can't embed images | Low | Don't embed; upload photo as separate B1 attachment |
| Step 1 field name mismatch (camelCase vs B1 names) | Low | Already resolved in INGRESO; same approach |

---

## LOC Estimate

| File | Estimated LOC |
|------|-------------|
| `draft.get.ts` (new) | ~60 (same as INGRESO) |
| `draft.post.ts` (replace) | ~45 (same as INGRESO) |
| `submit.post.ts` (replace) | ~100 (slightly more: multipart + photo upload) |
| `sbo9.ts` type extension | ~5 (add `insurer?` field) |
| `control-draft.test.ts` | ~40 |
| `control-submit.test.ts` | ~25 |
| **Total** | **~275 LOC** |

**Effort**: LOW-MEDIUM. Pattern is established, pdfGenerator is ready, 95% copy-adapt from Phase 3.A. Main new work: multipart form parsing + photo upload as second attachment.

---

## Approaches

### 1. Full Pattern Reuse (Recommended)
Copy-adapt INGRESO endpoints, add multipart support for photo.

- Pros: Zero architecture debt, consistent codebase, known test patterns
- Cons: None significant
- Effort: **Low** (~1 day)

### 2. Shared Base Handler
Abstract common draft/submit logic into a shared utility.

- Pros: DRY across 3.A–3.D
- Cons: Refactoring risk, not needed until 3.D is done; premature abstraction
- Effort: **Medium** (~2 days)

**Recommendation**: Option 1. Refactor to shared base after all 4 forms are done (post-3.D), when the full pattern is understood.

---

## Recommendation

**Proceed with Phase 3.B.** Apply exact same endpoint pattern as Phase 3.A with two adaptations:

1. `mapServiceCallToControlFormData()` maps 7 fields (not 13) — simpler
2. `submit.post.ts` uses `readMultipartFormData()` + uploads photo as second attachment

`generateControlReport()` is already implemented and tested. No new infrastructure needed.

**Resolve before Proposal**: Confirm `Aseguradora` field source in B1 (is it in the ServiceCall JSON from sbo9dataapi, or does it need a type extension?).

---

## Ready for Proposal

**Yes** — with one open question: `Aseguradora` field B1 source mapping.
