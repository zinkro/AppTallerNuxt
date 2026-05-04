# Exploration: Phase 3.A — INGRESO B1 Integration

**Change**: apptallernuxt-phase3a-ingreso  
**Date**: 2026-05-04  
**Mode**: Strict TDD | Hybrid (openspec + engram)  
**Status**: COMPLETE — Ready for Proposal

---

## Current State

### Infrastructure Ready (Phase 3.0 Complete)

All Phase 3.0 Foundation infrastructure exists and is tested:

| Utility | File | Status |
|---------|------|--------|
| `sbo9Client` | `server/utils/sbo9Client.ts` | ✅ Implemented + tested |
| `redisClient` | `server/utils/redisClient.ts` | ✅ Implemented + tested |
| `pdfGenerator` | `server/utils/pdfGenerator.ts` | ✅ `generateIngresoReceipt()` ready |
| Types | `server/utils/types/sbo9.ts` | ✅ ServiceCall, SBO9APIError, SBO9APIResponse |
| Fixtures | `server/__tests__/fixtures/sbo9dataapi/` | ✅ 5 JSON fixtures |
| Mock factory | `server/__tests__/mocks/sbo9Handlers.ts` | ✅ `makeSbo9Stub(scenario)` ready |

### Current Stub Behavior

**`draft.post.ts`** (34 LOC):
- Accepts any JSON body via `readBody(event)`
- Calls `parseDraftBody(body)` — no-op passthrough
- Returns `{ draftId: "draft-{Date.now()}", timestamp: ISO }` always
- No validation, no persistence, no Redis

**`submit.post.ts`** (47 LOC):
- Accepts any JSON body
- Single validation: `body !== null && body !== undefined`
- Returns `{ success: true, docId: "DOC-{Date.now()}", message: "Form submitted (stub...)" }`
- No B1 call, no PDF, no email, no Redis cleanup

### Form Data (Pinia Store)

`ingresoFormStore.ts` manages 39 fields across 5 steps:

| Step | Fields | Nature |
|------|--------|--------|
| Step 1 — Identificación | 13 fields | Read-only from B1 (loaded at mount) |
| Step 2 — Tablero | 4 fields + canvas | User captures dashboard state |
| Step 3 — Accesorios | 15 tri-state radios + comments | User inventories vehicle accessories |
| Step 4 — Inspección Exterior | 4 booleans + 2 canvases + 3 photos | User captures exterior damage |
| Step 5 — Aceptación | 3 fields + signature canvas | Client acceptance + signature |

Page (`ingreso.vue`) already:
- Triggers auto-save → `POST /api/sbo9/ingreso/draft` (2s debounce via `useAutoSave`)
- Loads draft on mount → `GET /api/sbo9/ingreso/draft`
- Submits → `POST /api/sbo9/ingreso/submit` with `formStore.form` as body
- Redirects to `/control` on success (2s delay)

---

## Field Mapping: 39 INGRESO Fields → B1

### Step 1 — Identificación (READ from B1 via `GET /sapServiceCall?callId=`)

These 13 fields are pre-filled from `ServiceCall` response:

| Store Field | ServiceCall Property | Notes |
|-------------|---------------------|-------|
| `docEntry` | `callId` | The ServiceCall ID itself |
| `docStatus` | `status` | "Open", "Closed", etc. |
| `docDate` | `createdAt` | ISO date string |
| `cardCode` | `clientRut` | Client RUT (B1 card code) |
| `cardName` | `clientName` | Client full name |
| `itemCode` | *(not in current ServiceCall type)* | ⚠️ Needs type extension |
| `itemName` | `vehicleModel` | Vehicle model |
| `serialNumber` | *(not in current ServiceCall type)* | ⚠️ Needs type extension |
| `km` | `mileage` | As string (store is string) |
| `color` | *(not in current ServiceCall type)* | ⚠️ Needs type extension |
| `year` | *(not in current ServiceCall type)* | ⚠️ Needs type extension |
| `placa` | `vehiclePlate` | License plate |
| `vin` | *(not in current ServiceCall type)* | ⚠️ Needs type extension |

**Critical discovery**: `ServiceCall` type in `types/sbo9.ts` has 8 fields. INGRESO Step 1 needs 13 fields. 5 fields are missing: `itemCode`, `serialNumber`, `color`, `year`, `vin`. These must be added to the `ServiceCall` type and confirmed against actual sbo9dataapi response shape.

### Step 2-5 — Captured Fields (WRITE to B1 as PDF + notification)

These 26 fields are captured by user and stored/submitted as:
1. PDF attachment (via `generateIngresoReceipt()` → `uploadAttachment()`)
2. Email notification (via `notifyEmail()`)

None of these fields update B1 document fields directly — they become attachments in the ServiceCall.

---

## Exact API Call Sequence

### `POST /api/sbo9/ingreso/draft` (New behavior)

```
1. readBody(event) → DraftPayload (includes callId + userId from auth/body)
2. Validate: callId present (required for Redis key)
3. key = `draft:INGRESO:${callId}:${userId}`
4. redisClient.saveDraft(key, payload)  // silent no-op if Redis down
5. return { draftId: key, timestamp: ISO }
```

**GET /api/sbo9/ingreso/draft** (needs to be created — currently no GET stub):
```
1. Extract callId + userId from query/auth
2. key = `draft:INGRESO:${callId}:${userId}`
3. data = redisClient.loadDraft(key)
4. return data ?? null
```

### `POST /api/sbo9/ingreso/submit` (New behavior)

```
1. readBody(event) → IngresoSubmitPayload
2. Validate: callId, aceptacionEmail, aceptacionNombre, firma present
3. [a] sbo9Client.getServiceCall(callId)      → confirms callId exists in B1
4. [b] pdfGenerator.generateIngresoReceipt({  → Buffer
         callId, clientName, vehiclePlate,
         mileage, tableroCondicion, tableroLimpieza,
         tablerodanos, accesorios, inspeccionChecks,
         aceptacionEmail, aceptacionNombre, ...
       })
5. [c] sbo9Client.uploadAttachment(callId, pdfBuffer, 'PDF')
6. [d] sbo9Client.notifyEmail(callId, {
         emailDestinatario: aceptacionEmail,
         nombreDestinatario: aceptacionNombre,
         patente: vehiclePlate,
         ...
       })
7. [e] redisClient.deleteDraft(key)           → fire-and-forget
8. return { success: true, docId: callId, message: 'Ingreso registrado en B1' }
```

Steps [a]-[d] are sequential (each depends on previous). Step [e] is fire-and-forget.

### Missing: `GET /api/sbo9/ingreso/draft`

`ingreso.vue` already calls `GET /api/sbo9/ingreso/draft` on mount (line 188). Currently there is no GET handler — this silently fails (404 → caught). Phase 3.A must add this endpoint.

### Missing: `GET /api/sbo9/ingreso/load` (or integrate into draft GET)

Step 1 needs to pre-fill 13 fields from B1 on page load. Options:
- **Option A**: Load from `GET /api/sbo9/ingreso/draft` → if draft exists, pre-fill from draft; else call `getServiceCall(callId)` and pre-fill
- **Option B**: Separate `GET /api/sbo9/ingreso/load?callId=` endpoint

Recommendation: **Option A** — draft GET handles both cases, simpler.

---

## Affected Areas

- `server/api/sbo9/ingreso/draft.post.ts` — replace stub with `redisClient.saveDraft()`
- `server/api/sbo9/ingreso/submit.post.ts` — replace stub with full 4-step flow
- `server/api/sbo9/ingreso/draft.get.ts` — **NEW FILE** — load from Redis + fallback to getServiceCall
- `server/utils/types/sbo9.ts` — extend `ServiceCall` with 5 missing fields
- `__tests__/server/api/ingreso/draft.post.test.ts` — NEW integration test
- `__tests__/server/api/ingreso/draft.get.test.ts` — NEW integration test
- `__tests__/server/api/ingreso/submit.post.test.ts` — NEW integration test (full flow)

No changes needed to:
- `stores/ingresoFormStore.ts` (store shape is fine)
- `pages/ingreso.vue` (already calls correct endpoints)
- `composables/useAutoSave.ts` (unchanged)
- `server/utils/sbo9Client.ts` (Phase 3.0 ready)
- `server/utils/redisClient.ts` (Phase 3.0 ready)
- `server/utils/pdfGenerator.ts` (generateIngresoReceipt ready)

---

## Error Handling Strategy

| Scenario | HTTP Response | UX |
|----------|--------------|-----|
| callId not found in B1 (404) | 404 `{ message: "Llamada de servicio no encontrada" }` | Block submit, show error banner |
| sbo9dataapi unreachable (502/503) after 3 retries | 502 `{ message: "Servicio no disponible, intente nuevamente" }` | Show retry button, keep form data |
| PDF generation fails | 500 `{ message: "Error generando documento" }` | Block submit, log error |
| Email notification fails | **Non-blocking** — 200 with warning | Submit succeeds, show warning toast |
| Redis unavailable | Silent degradation — draft not saved | Auto-save shows warning; submission continues |
| Missing required fields | 400 `{ field, message }` | Per-field validation error |

**Key design decisions**:
1. Email failure is **non-blocking** — same pattern as legacy PHP
2. Redis failure is **silent no-op** — localStorage is always the fallback
3. Steps [a] getServiceCall + [b] generatePDF + [c] uploadAttachment are **blocking** — all must succeed
4. Step [d] notifyEmail is **best-effort** — caught separately, non-fatal

---

## Approaches

### Approach A: Minimal Stub Replacement (Recommended)
Replace stub bodies; keep function signatures and response contracts identical.

- **Pros**: Zero changes to ingreso.vue; existing Phase 2 tests stay green; smallest diff
- **Cons**: Requires careful validation of callId extraction (where does callId come from in the body?)
- **Effort**: Low-Medium (~200 LOC source + ~250 LOC tests)

### Approach B: New Request Schema + Validation Layer
Add Zod schema validation for request body before calling utilities.

- **Pros**: Type-safe, explicit contract, better error messages
- **Cons**: Slightly more code; requires schema definition
- **Effort**: Medium (~280 LOC source + ~300 LOC tests)

### Approach C: Full Multipart (photos as real file uploads)
Handle `tableroFoto` and `inspeccionFotos` as actual multipart/form-data.

- **Pros**: Photos stored in B1 as separate attachments
- **Cons**: H3/Nitro multipart parsing is non-trivial; sbo9dataapi adjuntos endpoint may not accept binary; major scope expansion
- **Effort**: High

**Recommendation**: **Approach A + B combined** — Replace stubs (A) with Zod body validation (B). Photos are embedded in PDF for now (C deferred to Phase 3.E or later).

---

## Open Questions (must resolve before proposal)

1. **callId source**: Does `ingreso.vue` pass `callId` in the request body or as a query param? Currently `body: formStore.form` — `docEntry` field in store is the callId equivalent, but naming is inconsistent with `ServiceCall.callId`. Need to confirm mapping: `form.docEntry` → `callId` for API calls.

2. **ServiceCall type gap**: 5 fields missing from `ServiceCall` type (`itemCode`, `serialNumber`, `color`, `year`, `vin`). Need to check actual sbo9dataapi response to add them correctly.

3. **Photo handling for Phase 3.A**: Are photos (`tableroFoto`, `inspeccionFotos`) included as base64 in JSON body (serialized by Pinia) or omitted? File objects are not JSON-serializable. Phase 3.A should clarify: include photos in PDF page or defer photo upload to Phase 3.E.

4. **Auth/userId for Redis key**: `draft:INGRESO:{callId}:{userId}` — where does `userId` come from? No auth middleware yet. Phase 3.A could use `callId` only: `draft:INGRESO:{callId}` until auth is implemented.

---

## Test Scenarios

### draft.post.ts tests (TDD-first)

| # | Scenario | Expected |
|---|----------|----------|
| T1 | POST with valid callId → Redis saves + returns draftId | 200 `{ draftId, timestamp }` |
| T2 | POST with missing callId → validation error | 400 |
| T3 | POST with Redis down (REDIS_URL unset) → silent success | 200 (no Redis call) |

### draft.get.ts tests (NEW file)

| # | Scenario | Expected |
|---|----------|----------|
| T4 | GET with callId → draft exists in Redis → returns draft | 200 `{ ...formData }` |
| T5 | GET with callId → draft missing → getServiceCall → returns ServiceCall | 200 `{ docEntry, cardName, ... }` |
| T6 | GET with callId → draft missing, B1 404 → not found | 404 |
| T7 | GET with no callId → bad request | 400 |

### submit.post.ts tests

| # | Scenario | Expected |
|---|----------|----------|
| T8 | Full happy path: getServiceCall✓ + generatePDF✓ + upload✓ + email✓ | 200 `{ success: true, docId }` |
| T9 | callId 404 in B1 → block submission | 404 |
| T10 | B1 unavailable (502 after 3 retries) → 502 | 502 |
| T11 | Email fails → submission succeeds with warning | 200 `{ success: true, emailWarning: true }` |
| T12 | Missing required field (aceptacionEmail) → 400 | 400 |
| T13 | Draft deleted from Redis on successful submit | assert `deleteDraft` called |

---

## Implementation Approach

**Strict TDD — RED → GREEN → TRIANGULATE**

### Phase order:

1. **Extend `ServiceCall` type** — add 5 missing fields (itemCode, serialNumber, color, year, vin)
2. **Write `draft.get.ts` tests** (RED) → implement `draft.get.ts`
3. **Write `draft.post.ts` tests** (RED) → replace stub body
4. **Write `submit.post.ts` tests** (RED, all 6 scenarios) → replace stub body
5. **Regression**: full test suite must stay green

### Estimated scope:

| File | Action | ~LOC |
|------|--------|------|
| `server/utils/types/sbo9.ts` | Extend ServiceCall (+5 fields) | 10 |
| `server/api/sbo9/ingreso/draft.get.ts` | NEW | 40 |
| `server/api/sbo9/ingreso/draft.post.ts` | Replace stub | 30 |
| `server/api/sbo9/ingreso/submit.post.ts` | Replace stub | 60 |
| `__tests__/server/api/ingreso/draft.get.test.ts` | NEW | 80 |
| `__tests__/server/api/ingreso/draft.post.test.ts` | NEW | 60 |
| `__tests__/server/api/ingreso/submit.post.test.ts` | NEW | 120 |
| **Total** | | **~400 LOC** |

400-line budget: borderline — single PR with `size:exception` or split into PR1 (types + GET + POST draft) and PR2 (submit).

---

## Recommendation

**Phase 3.A is clearly scoped and ready for proposal.**

Recommended implementation:
1. Extend `ServiceCall` type (minimal, no breaking changes)
2. Add `draft.get.ts` (currently missing endpoint needed by ingreso.vue)
3. Replace `draft.post.ts` stub → `redisClient.saveDraft()`
4. Replace `submit.post.ts` stub → 4-step B1 flow (getServiceCall + generatePDF + uploadAttachment + notifyEmail)

The infrastructure layer is 100% ready. Phase 3.A is a clean wiring job with well-defined test boundaries.

---

## Ready for Proposal

**YES** — with one open question to resolve:

> Where does `callId` come from in the submit request? `form.docEntry` in the Pinia store appears to be the callId, but it needs explicit mapping in the API endpoint. Verify that `form.docEntry === callId` for sbo9dataapi calls.

If confirmed, Phase 3.A can proceed immediately with the approach above.
