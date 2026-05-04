# Tasks: Phase 2D — CIERRE Closure Form

## Review Workload Forecast

| Metric | Value |
|--------|-------|
| Estimated changed lines | 160–220 |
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
| 1–5 | Field definitions, store, API stubs, page component, integration tests | PR 1 | ~150–200 LOC + ~170–220 LOC tests; single cohesive PR, all tasks interdependent |

---

## Phase 1: Field Definitions & Validation (Foundation)

**Duration:** 1–2 hours  
**Estimated LOC:** 40–50

- [x] 1.1 Create `utils/cierreFieldDefinitions.ts` with 9 field metadata array
  - Metadata: callID, custmrName, Vehiculo, U_PATENTE, FechaHoraCierre, EstadoVidrio, Tecnico, NotasCierre, confirmacionCierre
- [x] 1.2 Define `cierreSchema` with minimal validation: `confirmacionCierre` must be `true` (boolean required)
- [x] 1.3 Export field metadata, schema, and helper `fieldSchema` for individual field access
- [x] 1.4 Write `__tests__/utils/cierreFieldDefinitions.test.ts` (4 tests)
  - Schema accepts valid payload with confirmacionCierre = true
  - Schema rejects if confirmacionCierre = false
  - Schema accepts NotasCierre optional (empty/null allowed)
  - Max length constraint on NotasCierre (if applicable per spec)

---

## Phase 2: Pinia Store (Core State Management)

**Duration:** 2–3 hours  
**Estimated LOC:** 50–65

- [x] 2.1 Create `stores/cierreFormStore.ts` following `entregaFormStore.ts` pattern exactly
  - State: `formData` (9 fields), `errors` (validation), `currentStep` (always 0), `isSubmitting`, `lastSaveTime`
  - Getters: `stepErrors`, `canSubmit`, `isDirty`, `isLoading`
  - Actions: `setField(name, value)`, `validateStep(0)`, `resetForm()`, `loadDraft(data)`, `saveDraft()`, `clearDraft()`, `submitForm()`
- [x] 2.2 Wire auto-save: `saveDraft()` action persists to localStorage key `draft:cierre:{callID}` and POST `/api/sbo9/cierre/draft`
- [x] 2.3 Wire validation: `validateStep()` checks `cierreSchema` (confirmacionCierre = true)
- [x] 2.4 Write `__tests__/stores/cierreFormStore.test.ts` (6 tests)
  - Store initializes with empty formData
  - `setField()` updates formData and triggers auto-save
  - `validateStep(0)` validates against cierreSchema
  - `loadDraft()` restores from localStorage or API fallback
  - `saveDraft()` persists to localStorage
  - Validation passes only if confirmacionCierre = true

---

## Phase 3: API Stubs (Backend Endpoints)

**Duration:** 1–1.5 hours  
**Estimated LOC:** 40–50

- [x] 3.1 Create `server/api/sbo9/cierre/draft.post.ts` (stub)
  - Receive: POST body with full formData payload (9 fields)
  - Validate: required fields present
  - Return success: `{ success: true, draftId: "cierre-${uuid}", timestamp: new Date().toISOString() }`
  - Return error: `{ success: false, message: "Invalid payload" }`
  - Log payload to console for debugging (Phase 3: real B1 sync)
- [x] 3.2 Create `server/api/sbo9/cierre/submit.post.ts` (stub)
  - Receive: POST body with all 9 fields
  - Validate: confirmacionCierre = true, required fields present
  - Return success: `{ success: true, cierreId: "CIERRE-${uuid}" }`
  - Return error: `{ success: false, message: "error details" }`
  - Log payload to console (Phase 3: real B1 integration)
- [x] 3.3 Write `__tests__/server/api/sbo9/cierre/api-stub.test.ts` (4 tests)
  - `draft.post` returns success on valid payload
  - `draft.post` returns error on missing required fields
  - `submit.post` returns cierreId on success
  - `submit.post` returns error when confirmacionCierre = false

---

## Phase 4: Page Component (UI Integration)

**Duration:** 3–4 hours  
**Estimated LOC:** 50–80

- [x] 4.1 Create/modify `pages/cierre.vue` with single-step confirmation form
  - Mount: initialize store, load draft from localStorage key `draft:cierre:{route.params.callID}`, set `currentStep = 0`
  - Render FormContainer (single-step, no wizard, no multi-page logic)
- [x] 4.2 Render summary section: 7 read-only FormFieldText fields (callID, custmrName, Vehiculo, U_PATENTE, FechaHoraCierre, EstadoVidrio, Tecnico)
  - All fields display-only (readonly=true)
- [x] 4.3 Render editable section: 2 fields
  - NotasCierre: FormFieldText textarea (optional, no validation)
  - confirmacionCierre: FormFieldCheckbox (required, governs Submit button state)
- [x] 4.4 Wire validation gating: Submit button disabled until `confirmacionCierre = true`
- [x] 4.5 Wire form submission: validateStep(0) → if valid, POST `/api/sbo9/cierre/submit` with formData → on success, show success message + navigation; on error, show error banner
- [x] 4.6 Wire auto-save: field change → `useAutoSave` debounce(2s) → `saveDraft()` → display last save time
- [x] 4.7 Success flow: Show "¡Solicitud cerrada exitosamente!" + 2 buttons
  - Button 1: "Nueva Solicitud" → routes to `/ingreso`
  - Button 2: "Ir a Dashboard" → routes to `/`
- [x] 4.8 Write `__tests__/pages/cierre.test.ts` (9 tests)
  - Page mounts and loads draft from localStorage
  - Page mounts and loads draft from API fallback
  - 7 summary fields display as read-only
  - User can edit NotasCierre (textarea)
  - Submit button disabled when confirmacionCierre unchecked
  - Submit button enabled when confirmacionCierre checked
  - Submit succeeds and shows success message + buttons
  - Submit fails and shows error banner
  - Success buttons route correctly (Nueva Solicitud → /ingreso, Dashboard → /)

---

## Phase 5: Workflow & Integration Tests (End-to-End Verification)

**Duration:** 1.5–2 hours  
**Estimated LOC:** —  (test file only, ~130–160 LOC)

- [x] 5.1 Create `__tests__/flows/cierre-workflow.test.ts` (7 tests)
  - Form loads from localStorage and restores all 9 fields
  - Field change (NotasCierre) triggers 2s debounce auto-save to API
  - User can check/uncheck confirmacionCierre → button state updates
  - User unchecks confirmacionCierre → Submit button disabled, validation error shown
  - User checks confirmacionCierre → Submit button enabled, validation error cleared
  - User submits form (success path) → success message + navigation buttons
  - User submits form (API error path) → error shown, stays on form
- [x] 5.2 Verify full test suite: `npm run test`
  - Expect 30–35 tests (4 + 6 + 4 + 9 + 7 workflow)
  - 0 failures, 0 skipped
- [x] 5.3 Verify code quality checks
  - `npm run lint`: 0 errors, 0 warnings
  - `npm run type-check`: 0 TypeScript errors
  - `npm run build`: success, no asset warnings

---

## Task Summary

| Phase | Count | Hours | Total | LOC |
|-------|-------|-------|-------|-----|
| Phase 1 | 4 tasks | 1–2h | **1–2h** | **40–50** |
| Phase 2 | 4 tasks | 2–3h | **2–3h** | **50–65** |
| Phase 3 | 3 tasks | 1–1.5h | **1–1.5h** | **40–50** |
| Phase 4 | 8 tasks | 3–4h | **3–4h** | **50–80** |
| Phase 5 | 3 tasks | 1.5–2h | **1.5–2h** | **0 (tests)** |
| **TOTAL** | **22 subtasks** | **8.5–12h** | **~10h** | **180–245** |

---

## Implementation Order & Dependencies

```
Phase 1: Field Definitions (1–2h)
  └─ 1.1–1.3 Field metadata, Zod schema, validation
  └─ 1.4 Field definition tests (4 tests) ✅ RED-GREEN
  ↓

Phase 2: Pinia Store (2–3h)
  └─ 2.1–2.3 Store structure + auto-save + validation
  └─ 2.4 Store tests (6 tests) ✅ RED-GREEN
  ↓

Phase 3: API Stubs (1–1.5h)
  └─ 3.1–3.2 draft.post + submit.post endpoints
  └─ 3.3 API tests (4 tests) ✅ RED-GREEN
  ↓ (can proceed in parallel with Phase 4)

Phase 4: Page Component (3–4h)
  └─ 4.1–4.7 Form rendering, field wiring, auto-save, success flow
  └─ 4.8 Page integration tests (9 tests) ✅ RED-GREEN
  ↓

Phase 5: Workflow & E2E Tests (1.5–2h)
  └─ 5.1 Workflow tests (7 tests) ✅ RED-GREEN
  └─ 5.2–5.3 Full suite verification
  ↓ (all tests passing → PR ready)
```

---

## Success Criteria

### PR 1 Acceptance (Single PR: All 5 Phases)
- ✅ `cierreFieldDefinitions.ts` created + 4 tests passing
- ✅ `cierreFormStore.ts` created + 6 tests passing
- ✅ `draft.post.ts` + `submit.post.ts` created + 4 tests passing
- ✅ `pages/cierre.vue` created + 9 tests passing
- ✅ Workflow tests (7 tests) all passing
- ✅ **Total: 30–35 tests, 0 failures, 0 skipped**
- ✅ All 9 fields render correctly (7 read-only + 2 editable)
- ✅ Form validation: confirmacionCierre required (true only)
- ✅ Submit button gating: disabled until confirmacionCierre checked
- ✅ Auto-save debounce on field change (2s)
- ✅ Draft persistence (localStorage + API)
- ✅ Submit workflow: POST to `/api/sbo9/cierre/submit` → show success message + navigation
- ✅ Error handling: API errors shown in banner, form stays intact
- ✅ Success flow: "Nueva Solicitud" (→ /ingreso), "Ir a Dashboard" (→ /)
- ✅ `npm run test` ✓ | `npm run lint` ✓ | `npm run type-check` ✓ | `npm run build` ✓

---

## Risk Assessment

| Risk | Level | Mitigation |
|------|-------|-----------|
| Reuse Phase 2C components (FormContainer, FormFieldText, FormFieldCheckbox) | 🟢 Low | Phase 2C already tested; no API changes required |
| Minimal validation (confirmacionCierre only) | 🟢 Low | Simpler than Phase 2C (13 fields, conditional logic); less risk |
| Single 1-step confirmation form (no wizard) | 🟢 Low | Simplest form in Phase 2; reduced cognitive load vs. Phase 2C |
| Store pattern scales from 13 fields → 9 fields | 🟢 Low | Smaller form; fewer state branches; proven pattern |
| Auto-save + 2s debounce reliability | 🟢 Low | Proven pattern in Phase 2C; same composables reused |
| Total tests (30–35) in single PR | 🟢 Low | Phase 2C proved 40+; Phase 2D is even simpler scope |

**Overall Risk:** 🟢 **VERY LOW**

---

**Date:** 2026-05-04  
**Status:** ✅ Tasks ready for implementation (sdd-apply → single PR)
