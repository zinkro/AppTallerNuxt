# Tasks: Phase 2C — ENTREGA Delivery Form

## Review Workload Forecast

| Metric | Value |
|--------|-------|
| Estimated changed lines | 240–320 |
| 400-line budget risk | **Low** |
| Chained PRs recommended | **No** |
| Suggested split | Single PR (all 5 tasks) |
| Delivery strategy | single-pr |

**Decision needed before apply:** No  
**Chained PRs recommended:** No  
**400-line budget risk:** Low

---

## Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1–5 | Field definitions, store, API stubs, page component, integration tests | PR 1 | ~240–320 LOC + ~220–270 LOC tests; single cohesive PR, all tasks interdependent |

---

## Phase 1: Field Definitions & Validation (Foundation)

**Duration:** 2–3 hours  
**Estimated LOC:** 60–80

- [ ] 1.1 Create `utils/entregaFieldDefinitions.ts` with 12 field metadata array
  - Metadata: callID, custmrName, Vehiculo, U_PATENTE, U_NSINIESTRO, Aseguradora, NombreRecepcion, RutRecepcion, EmailRecepcion, inputVidrio01, inputClienteNoDisponible01, canvasFirma, FotoEntrega
- [ ] 1.2 Define Zod enum for `inputVidrio01`: `z.enum(['co', 'cc', 're'])`
- [ ] 1.3 Export `entregaSchema` with `.superRefine()` conditional logic: signature NOT required if `clienteNoDisponible = true`, required if `false`
- [ ] 1.4 Export RUT validator inline: `z.string().refine(val => /^\d{1,2}\.\d{3}\.\d{3}-[\dKk]$/.test(val), "Invalid RUT format")`
- [ ] 1.5 Write `__tests__/utils/entregaFieldDefinitions.test.ts` (6 tests)
  - Schema accepts valid payload with all 13 fields
  - Schema rejects missing required fields (NombreRecepcion, RutRecepcion, etc.)
  - RUT validator accepts valid format (e.g., `12.345.678-K`)
  - RUT validator rejects invalid format (e.g., `12345678k`, `12-345-678-K`)
  - Conditional: signature NOT required when `clienteNoDisponible = true`
  - Conditional: signature required when `clienteNoDisponible = false`

---

## Phase 2: Pinia Store (Core State Management)

**Duration:** 3–4 hours  
**Estimated LOC:** 70–90

- [ ] 2.1 Create `stores/entregaFormStore.ts` following `controlFormStore.ts` pattern exactly
  - State: `formData` (13 fields), `errors` (validation), `currentStep` (always 0), `isSubmitting`, `lastSaveTime`
  - Getters: `stepErrors`, `canSubmit`, `isDirty`, `isLoading`
  - Actions: `setField(name, value)`, `validateStep(0)`, `resetForm()`, `loadDraft(data)`, `saveDraft()`, `clearDraft()`, `submitForm()`
- [ ] 2.2 Wire auto-save: `saveDraft()` action persists to localStorage key `draft:entrega:{callID}` and POST `/api/sbo9/entrega/draft`
- [ ] 2.3 Wire conditional validation: `validateStep()` checks `entregaSchema` superRefine logic
- [ ] 2.4 Write `__tests__/stores/entregaFormStore.test.ts` (8 tests)
  - Store initializes with empty formData
  - `setField()` updates formData and triggers auto-save
  - `validateStep(0)` validates against entregaSchema
  - `loadDraft()` restores from localStorage or API fallback
  - `saveDraft()` persists to localStorage
  - `clearDraft()` removes draft and resets state
  - Conditional validation: signature NOT required when `clienteNoDisponible = true`
  - Conditional validation: signature required when `clienteNoDisponible = false`

---

## Phase 3: API Stubs (Backend Endpoints)

**Duration:** 1–2 hours  
**Estimated LOC:** 50–60

- [ ] 3.1 Create `server/api/sbo9/entrega/draft.post.ts` (stub)
  - Receive: POST body with full formData payload (13 fields)
  - Validate: required fields present
  - Return success: `{ success: true, draftId: "entrega-${uuid}", timestamp: new Date().toISOString() }`
  - Return error: `{ success: false, message: "Invalid payload" }`
  - Log payload to console for debugging (Phase 3: real B1 sync)
- [ ] 3.2 Create `server/api/sbo9/entrega/submit.post.ts` (stub)
  - Receive: POST body with formData + canvasFirma (base64) + FotoEntrega (base64 or File)
  - Validate: all required fields + signature + photo present
  - Return success: `{ success: true, entregaId: "ENTR-${uuid}" }`
  - Return error: `{ success: false, message: "error details" }`
  - Log payload to console (Phase 3: real B1 integration)
- [ ] 3.3 Write `__tests__/server/api/sbo9/entrega/api-stub.test.ts` (4 tests)
  - `draft.post` returns success on valid payload
  - `draft.post` returns error on missing required fields
  - `submit.post` returns entregaId on success
  - `submit.post` returns error when signature missing

---

## Phase 4: Page Component (UI Integration)

**Duration:** 4–5 hours  
**Estimated LOC:** 60–90

- [ ] 4.1 Create/modify `pages/entrega.vue` with single-step form layout
  - Mount: initialize store, load draft from localStorage key `draft:entrega:{route.params.callID}`, set `currentStep = 0`
  - Render FormContainer (single-step, no wizard)
- [ ] 4.2 Render header section: 6 read-only FormFieldText fields (callID, custmrName, Vehiculo, U_PATENTE, U_NSINIESTRO, Aseguradora)
- [ ] 4.3 Render main form section: 7 editable fields
  - NombreRecepcion: FormFieldText (required)
  - RutRecepcion: FormFieldText (required, with inline RUT validation error)
  - EmailRecepcion: FormFieldText (required)
  - inputVidrio01: FormFieldRadio options: `['co', 'cc', 're']` (required)
  - inputClienteNoDisponible01: FormFieldCheckbox (optional, toggles signature requirement)
  - canvasFirma: FirmaPad component (conditional: required unless `clienteNoDisponible = true`)
  - FotoEntrega: PhotoUpload component (required, minFiles=1, maxFiles=1)
- [ ] 4.4 Wire validation gating: Submit button disabled until all required fields valid
- [ ] 4.5 Wire form submission: validateStep(0) → if valid, POST `/api/sbo9/entrega/submit` with formData + signature + photo → on success, redirect `/cierre`; on error, show error banner
- [ ] 4.6 Wire auto-save: field change → `useAutoSave` debounce(2s) → `saveDraft()` → display last save time
- [ ] 4.7 Write `__tests__/pages/entrega.test.ts` (8 tests)
  - Page mounts and loads draft from localStorage
  - Page mounts and loads draft from API fallback
  - Read-only fields display with correct values
  - User can edit NombreRecepcion, RutRecepcion, EmailRecepcion
  - Typing invalid RUT shows inline validation error
  - Checking `clienteNoDisponible` hides signature requirement message
  - Unchecking `clienteNoDisponible` shows signature requirement message
  - Submit button disabled until all required fields filled
  - Submit succeeds and redirects to `/cierre`
  - Submit fails and shows error banner

---

## Phase 5: Workflow & Integration Tests (End-to-End Verification)

**Duration:** 2–3 hours  
**Estimated LOC:** —  (test file only, ~150–170 LOC)

- [ ] 5.1 Create `__tests__/flows/entrega-workflow.test.ts` (10 tests)
  - Form loads from localStorage and restores all formData
  - Field change triggers 2s debounce auto-save to API
  - User fills all 7 editable fields (valid data)
  - User submits with all fields valid (success path)
  - User submits and API returns error (error recovery path)
  - User leaves form and returns (data persists in localStorage)
  - User toggles `clienteNoDisponible`: signature NOT required when checked
  - User toggles `clienteNoDisponible`: signature required when unchecked
  - Invalid RUT shown inline during typing
  - Photo upload and signature pad both capture correctly before submit
- [ ] 5.2 Verify full test suite: `npm run test`
  - Expect 40–50 tests (6 + 8 + 4 + 8 + 10 workflow)
  - 0 failures, 0 skipped
- [ ] 5.3 Verify code quality checks
  - `npm run lint`: 0 errors, 0 warnings
  - `npm run type-check`: 0 TypeScript errors
  - `npm run build`: success, no asset warnings

---

## Task Summary

| Phase | Count | Hours | Total | LOC |
|-------|-------|-------|-------|-----|
| Phase 1 | 5 tasks | 2–3h | **2–3h** | **60–80** |
| Phase 2 | 4 tasks | 3–4h | **3–4h** | **70–90** |
| Phase 3 | 3 tasks | 1–2h | **1–2h** | **50–60** |
| Phase 4 | 7 tasks | 4–5h | **4–5h** | **60–90** |
| Phase 5 | 3 tasks | 2–3h | **2–3h** | **0 (tests)** |
| **TOTAL** | **22 subtasks** | **12–17h** | **~16h** | **240–320** |

---

## Implementation Order & Dependencies

```
Phase 1: Field Definitions (2–3h)
  └─ 1.1–1.4 Field metadata, Zod schema, RUT validator
  └─ 1.5 Field definition tests (6 tests) ✅ RED-GREEN
  ↓

Phase 2: Pinia Store (3–4h)
  └─ 2.1–2.3 Store structure + auto-save + conditional validation
  └─ 2.4 Store tests (8 tests) ✅ RED-GREEN
  ↓

Phase 3: API Stubs (1–2h)
  └─ 3.1–3.2 draft.post + submit.post endpoints
  └─ 3.3 API tests (4 tests) ✅ RED-GREEN
  ↓ (can proceed in parallel with Phase 4)

Phase 4: Page Component (4–5h)
  └─ 4.1–4.6 Form rendering, field wiring, auto-save, submit handler
  └─ 4.7 Page integration tests (8 tests) ✅ RED-GREEN
  ↓

Phase 5: Workflow & E2E Tests (2–3h)
  └─ 5.1 Workflow tests (10 tests) ✅ RED-GREEN
  └─ 5.2–5.3 Full suite verification
  ↓ (all tests passing → PR ready)
```

---

## Success Criteria

### PR 1 Acceptance (Single PR: All 5 Phases)
- ✅ `entregaFieldDefinitions.ts` created + 6 tests passing
- ✅ `entregaFormStore.ts` created + 8 tests passing
- ✅ `draft.post.ts` + `submit.post.ts` created + 4 tests passing
- ✅ `pages/entrega.vue` created + 8 tests passing
- ✅ Workflow tests (10 tests) all passing
- ✅ **Total: 40–50 tests, 0 failures, 0 skipped**
- ✅ All 13 fields render correctly (6 read-only + 7 editable)
- ✅ Form validation: all required fields validated, RUT format checked
- ✅ Conditional logic: signature hidden when `clienteNoDisponible = true`
- ✅ Auto-save debounce on field change (2s)
- ✅ Draft persistence (localStorage + API)
- ✅ Submit workflow: POST to `/api/sbo9/entrega/submit` → redirect `/cierre` on success
- ✅ Error handling: API errors shown in banner
- ✅ `npm run test` ✓ | `npm run lint` ✓ | `npm run type-check` ✓ | `npm run build` ✓

---

## Risk Assessment

| Risk | Level | Mitigation |
|------|-------|-----------|
| Reuse Phase 2B components (FormContainer, FormFieldText, FormFieldRadio, FirmaPad, PhotoUpload) | 🟢 Low | Phase 2B already tested; no API changes required |
| Conditional signature validation (superRefine logic) | 🟢 Low | Zod `.superRefine()` proven in prior phases; test coverage comprehensive |
| RUT format validation regex | 🟢 Low | Standard format; unit tests verify valid/invalid cases |
| Single 1-step form (no wizard complexity) | 🟢 Low | Simpler than Phase 2B (2 steps); reduced cognitive load |
| Store pattern scales from 17 fields → 13 fields | 🟢 Low | Smaller form, fewer tests; no scaling risk |
| Auto-save + 2s debounce reliability | 🟢 Low | Proven pattern in Phase 2B; same composables reused |
| Total tests (40–50) in single PR | 🟢 Low | Phase 2A proved 294 tests; Phase 2B proved 40+; Phase 2C is similar scope |

**Overall Risk:** 🟢 **LOW**

---

**Date:** 2026-05-04  
**Status:** ✅ Tasks ready for implementation (sdd-apply → single PR)
