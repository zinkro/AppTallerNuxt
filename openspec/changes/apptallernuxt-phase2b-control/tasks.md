# Tasks: Phase 2B — CONTROL QA Form

## Review Workload Forecast

| Metric | Value |
|--------|-------|
| Estimated changed lines | 580–720 |
| 400-line budget risk | **Medium** (borderline) |
| Chained PRs recommended | **Yes** |
| Suggested split | PR 1 (Store + API) → PR 2 (Page + Docs) |
| Delivery strategy | auto-chain |

**Decision needed before apply:** No  
**Chained PRs recommended:** Yes  
**400-line budget risk:** Medium

---

## Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Create store, field definitions, API stubs + all tests | PR 1 | ~350–400 LOC; store tests verify store in isolation |
| 2 | Wire page, add page tests, document | PR 2 | ~230–320 LOC; depends on PR 1; independent delivery |

---

## PR 1: Store + Definitions + API Stubs + Tests

**Duration:** 8–10 hours  
**Estimated LOC:** 350–400

### 1.1 Create `stores/controlFormStore.ts` ✅
- Pinia store following `ingresoFormStore.ts` pattern
- State: `formData` (17 fields), `draftState`, `errors`, `currentStep`, `isSubmitting`, `lastSaveTime`
- Getters: `stepErrors(step)`, `canProceedToStep(step)`, `isDirty`, `isLoading`
- Actions: `setField(key, value)`, `setStep(step)`, `validateStep(index)`, `loadDraft(data)`, `submitForm()`, `clearDraft()`, `startAutoSave()`, `finishAutoSave()`

### 1.2 Create `utils/controlFieldDefinitions.ts` ✅
- Export `allFields`: array of 17 `FieldDefinition` objects (name, label, type, placeholder, validation, required, help)
- Export `fieldSchema`: full form zod schema (all 17 fields)
- Export `stepSchemas`: object `{ 1: step1Schema, 2: step2Schema }`
- Step 1 schema: all 6 identification fields as `z.string()` (required, read-only, pre-populated)
- Step 2 schema: 9 binary checks (`inputControl01–09`) as `z.enum(['check', 'ninguno'])`, ADAS (`inputControl10`) as `z.enum(['si', 'n-a', 'no'])`, photo (`FotoTablero`) as `z.instanceof(File).optional()`

### 1.3 Create `server/api/sbo9/control/draft.post.ts` ✅
- Accept: FormData with all 17 fields
- Validate: required fields present
- Return success: `{ draftId: "control-${uuid}", timestamp: new Date().toISOString() }`
- Return error: `{ error: "Invalid payload" }`

### 1.4 Create `server/api/sbo9/control/submit.post.ts` ✅
- Accept: FormData with all 17 fields (multipart for photo)
- Validate: all required fields + ADAS value + photo present
- Return success: `{ success: true, controlId: "control-${uuid}" }`
- Return error: `{ success: false, error: "message" }`

### 1.5 Write PR 1 Tests ✅
- `__tests__/stores/controlFormStore.test.ts`: 12 store unit tests (state, getters, actions)
  - Test field setters, step progression, validation error tracking, auto-save flags
- `__tests__/utils/controlFieldDefinitions.test.ts`: 8 schema validation tests
  - Test valid step 1 payload, invalid step 1, valid step 2, invalid step 2, missing required fields
- `__tests__/api/control-api.test.ts`: 6 API endpoint tests
  - Test draft.post valid/invalid payloads, error handling
  - Test submit.post valid/invalid payloads, error handling
- **Total PR 1 tests:** ~26 tests, all passing, 0 failures

---

## PR 2: Page + Page Tests + Documentation

**Duration:** 5–8 hours  
**Estimated LOC:** 230–320

### 2.1 Create `pages/control.vue` ✅
- On mount:
  - Initialize store: `const store = useControlFormStore()`
  - Try load draft from localStorage key `draft:control:${route.params.callID}`; fallback to GET `/api/sbo9/documents?callID=${callID}` → populate all 6 identification fields
  - Set `currentStep = 0`
- Render:
  - FormContainer wrapper with 2 steps
  - Step 1: 6 `<FormFieldText readonly>` fields (callID, custmrName, Vehiculo, U_PATENTE, TipoServicio, U_TIPOVIDRIO, Aseguradora) — read-only, pre-populated
  - Step 2: 9 `<FormFieldRadio>` (inputControl01–09) × `['check', 'ninguno']`, 1 `<FormFieldRadio>` (inputControl10 ADAS) × `['si', 'n-a', 'no']`, 1 `<PhotoUpload minFiles=1 maxFiles=1>` for FotoTablero (mandatory)
  - Wire `useFormValidation` + `useAutoSave` composables
  - Next button: calls `validateStep(currentStep)` → if valid, `setStep(currentStep + 1)`; if invalid, show inline errors
  - Prev button: calls `setStep(currentStep - 1)` (no validation)
  - Submit button (step 2 only): calls `validateStep(1)` → if valid, POST `/api/sbo9/control/submit` (multipart FormData) → on success, `navigateTo('/entrega')`; on error, show error toast/modal
- Auto-save wiring: field change → `useAutoSave` debounce(2s) → POST `/api/sbo9/control/draft` + update `lastSaveTime`

### 2.2 Create `CONTROL_FORM.md` Documentation ✅
- Component hierarchy: FormContainer → 2 steps → field components
- Form structure: 17 fields × 2 steps (6 read-only identification, 10 QA + 1 photo)
- Field reference table: name, type, validation rule, required
- How to add a new QA check field (copy template in Step 2)
- Auto-save behavior: 2s debounce, localStorage `draft:control:${callID}`, POST to `/api/sbo9/control/draft`
- Rendering note: DiagramPad/FirmaPad not used in CONTROL form (QA checks only)
- Known limitations: API stubs return mock responses (Phase 3: backend integration)
- Future improvements: Phase 2C (Entrega form); Phase 3 (real backend)

### 2.3 Verify Full Test Suite ✅
- `npm run test`: expect 40–45 tests (26 PR 1 + 7 PR 2 + 4–5 workflow)
- Verify 0 failures, 0 skipped
- `npm run lint`: 0 errors, 0 warnings
- `npm run type-check`: 0 TypeScript errors
- `npm run build`: success, no assets warnings
- Create PR 2 page + workflow tests:
  - `__tests__/pages/control.test.ts`: 7 integration tests (mount, draft load, navigation, submit, errors, auto-save)
  - `__tests__/flows/control-workflow.test.ts`: 4–5 E2E workflow tests (full happy path, error recovery, field validation)

---

## Task Summary

| Phase | Count | Hours | Total | LOC |
|-------|-------|-------|-------|-----|
| PR 1 | 5 tasks | 8–10h | **8–10h** | **350–400** |
| PR 2 | 3 tasks | 5–8h | **5–8h** | **230–320** |
| **TOTAL** | **8 tasks** | **13–18h** | **~16h** | **580–720** |

---

## Implementation Order & Dependencies

```
PR 1: Store + Definitions + Stubs (8–10h)
  └─ 1.1 controlFormStore.ts
  └─ 1.2 controlFieldDefinitions.ts
  └─ 1.3 control/draft.post.ts
  └─ 1.4 control/submit.post.ts
  └─ 1.5 All PR 1 tests (26 tests)
  ↓ (PR 1 complete, tests passing, ready for review)

PR 2: Page + Docs (5–8h)
  └─ 2.1 pages/control.vue (depends on PR 1)
  └─ 2.2 CONTROL_FORM.md
  └─ 2.3 Full test suite + verification (7 + 4–5 tests)
  ↓ (PR 2 complete, all tests passing)
```

---

## Success Criteria

### PR 1 Acceptance
- ✅ `controlFormStore.ts` created + tested (12 store tests passing)
- ✅ `controlFieldDefinitions.ts` created + tested (8 schema tests passing)
- ✅ `draft.post.ts` + `submit.post.ts` created + tested (6 API tests passing)
- ✅ 26 tests passing, 0 failures
- ✅ 0 TypeScript errors, 0 lint errors
- ✅ PR 1 branch ready for review

### PR 2 Acceptance
- ✅ `pages/control.vue` created + tested (7 integration tests passing)
- ✅ `CONTROL_FORM.md` documentation complete
- ✅ Full test suite: 40–45 tests passing, 0 failures
- ✅ `npm run test` ✓ | `npm run lint` ✓ | `npm run type-check` ✓ | `npm run build` ✓

### Phase 2B Overall Success
- ✅ 2 PRs merged to main
- ✅ All 17 fields render correctly (6 read-only + 10 QA + 1 photo)
- ✅ Form validation: all QA checks required, photo mandatory
- ✅ Navigation + submit workflow complete (Next/Prev/Submit)
- ✅ Auto-save debounce on field change (2s)
- ✅ Draft persistence (localStorage + API)
- ✅ 40–45 tests passing
- ✅ 0 TypeScript errors, 0 lint errors
- ✅ Build succeeds

---

## Risk Assessment

| Risk | Level | Mitigation |
|------|-------|-----------|
| Reuse Phase 2A components (FormContainer, FormFieldText, FormFieldRadio, PhotoUpload) | 🟢 Low | Already verified in Phase 2A design review; no API changes required |
| ADAS 3-state field (si/n-a/no) complexity | 🟢 Low | FormFieldRadio already supports variable option arrays; Phase 2A tested similar patterns |
| Store pattern scales from 39 fields → 17 fields | 🟢 Low | Simpler shape, fewer tests; no scaling risk |
| Chained PR delivery (PR 1 → PR 2) | 🟢 Low | Clear dependency (PR 1 exports store + types used by PR 2); each PR < 400 lines individually |
| 40+ tests in single change | 🟢 Low | Phase 2A proved 294 tests passing; Phase 2B is 40 (much easier) |

**Overall Risk:** 🟢 **LOW**

---

**Date:** 2026-05-04  
**Status:** ✅ Tasks ready for implementation (sdd-apply → PR 1 → PR 2)
