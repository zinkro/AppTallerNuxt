# Tasks: Phase 4 Frontend Integration

**Change ID**: `apptallernuxt-phase4-frontend`  
**Phase**: Implementation Tasks (sdd-apply)  
**Date**: 2026-05-05  
**Strategy**: Strict TDD → 9 sequential phases → single PR

---

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 850–1000 LOC |
| 400-line budget risk | **High** |
| Chained PRs recommended | **Yes** (2–3 slices) |
| Suggested split | PR1: Foundation + Validation → PR2: Sequencing + Prefill → PR3: Dashboard + Pages + E2E |
| Delivery strategy | `auto-chain` |

**Decision needed before apply**: Yes  
**Chained PRs recommended**: Yes  
**400-line budget risk**: High

### Workload Justification
- 5 composables (validation, sequencing, prefill, toasts, multi-user) = ~200 LOC
- 4 schema files (Zod schemas) = ~120 LOC
- 5 pages enhanced (logic integration + UI wiring) = ~250 LOC
- ~100 unit + integration + E2E tests = ~450 LOC
- **Total: ~1000 LOC estimated → exceeds 400-line budget**

### Suggested PR Slices

| PR | Goal | Tasks | Est. LOC | Tests |
|----|------|-------|----------|-------|
| PR1 | Types + Validation Foundation | 4.0, 4.1 | 150 | 30 unit |
| PR2 | Sequencing + Prefill + Toasts | 4.2, 4.3, 4.4 | 200 | 70 unit |
| PR3 | Dashboard + Pages + E2E | 4.5, 4.6, 4.7, 4.8 | 500 | 100 total |

---

## Phase 4.0: Foundation & Types (3 tasks)

### TDD Strategy: Types only, no implementation tests (TypeScript compilation validates)

- [ ] **4.0.1** Create `types/forms.ts` with types: `FormStep`, `ValidationRule`, `ValidationResult`, `SequenceState`, `DashboardItem`, `ToastType`, `ToastOptions`
  - Files: `src/types/forms.ts` (NEW, 40 LOC)
  - Test: TypeScript compilation only (no vitest)
  - Depends on: None

- [ ] **4.0.2** Create `types/errors.ts` with error mapping: `ErrorType` enum, `errorToToastMessage()` function
  - Files: `src/types/errors.ts` (NEW, 20 LOC)
  - Test: Type validation + error mapping unit tests (8 test cases)
  - Depends on: 4.0.1

- [ ] **4.0.3** Create environment configuration interface `config/features.ts`
  - Files: `src/config/features.ts` (NEW, 15 LOC)
  - Test: Read env vars, fallback defaults (5 test cases)
  - Depends on: 4.0.1

---

## Phase 4.1: Validation Schemas & Composable (4 tasks)

### TDD Strategy: Write RED tests first (Zod schemas, Vitest), then implement, then refactor

- [ ] **4.1.1** Create Zod schemas for all 4 forms
  - Files: 
    - `src/composables/schemas/ingresoSchema.ts` (NEW, 45 LOC)
    - `src/composables/schemas/controlSchema.ts` (NEW, 35 LOC)
    - `src/composables/schemas/entregaSchema.ts` (NEW, 38 LOC)
    - `src/composables/schemas/cierreSchema.ts` (NEW, 32 LOC)
  - Tests: 
    - Valid data passes (4 test suites, 1 test each)
    - Each required field fails gracefully (20 test cases)
    - File upload validation (4 test cases)
    - **Total: 28 unit tests**
  - Depends on: 4.0.1

- [ ] **4.1.2** Extend existing `useFormValidation.ts` composable
  - Files: `src/composables/useFormValidation.ts` (MODIFY, +50 LOC)
  - Behavior:
    - Accept per-step schema as parameter
    - Validate form data against schema
    - Return `{ valid: boolean, errors: Map<string, string> }`
    - Support `validateStep(stepNum, data, schema)` and `validateFull(data, fullSchema)` methods
  - Tests:
    - Valid step passes (4 tests)
    - Invalid step returns errors (8 tests)
    - Field-level error detail (6 tests)
    - **Total: 18 unit tests**
  - Depends on: 4.1.1

- [ ] **4.1.3** Create field-level error renderer component
  - Files: `src/components/FormFieldError.vue` (NEW, 25 LOC)
  - Test: Display error message + aria attributes (3 test cases)
  - Depends on: 4.1.2

- [ ] **4.1.4** Write integration tests for INGRESO page + validation
  - Files: `tests/integration/pages/ingreso-validation.spec.ts` (NEW, 60 LOC)
  - Test:
    - Render form + composable injection
    - Step validation blocks progression (3 scenarios)
    - Error messages appear on invalid fields (4 scenarios)
    - **Total: 7 integration tests**
  - Depends on: 4.1.3

---

## Phase 4.2: Sequencing & Multi-User (4 tasks)

### TDD Strategy: RED → GREEN → REFACTOR; mock backend responses

- [ ] **4.2.1** Create `useMultiUser.ts` composable
  - Files: `src/composables/useMultiUser.ts` (NEW, 30 LOC)
  - Behavior:
    - Extract `userId` from `useSessionStore()` or fallback to `'default-user'`
    - Extract `callId` from route query or store
    - Return `{ userId: Ref<string>, callId: Ref<string>, isMultiUserEnabled: boolean }`
  - Tests:
    - Session userId extracted (2 tests)
    - Fallback to default-user when no session (2 tests)
    - callId from query param (2 tests)
    - callId from store fallback (2 tests)
    - **Total: 8 unit tests**
  - Depends on: 4.0.1, 4.0.3

- [ ] **4.2.2** Create `useFormSequencing.ts` composable
  - Files: `src/composables/useFormSequencing.ts` (NEW, 60 LOC)
  - Behavior:
    - Fetch sequencing state via `$fetch('/api/sbo9/sequence', { params: { userId, callId } })`
    - Implement `canAccess(form)` → check if form is locked
    - Implement `markSubmitted(form)` → POST to backend to update sequencing state
    - Implement `enforceAccess(currentForm)` → redirect if locked, show warning toast
    - Feature flag: `NUXT_PUBLIC_ENABLE_FORM_SEQUENCING`
  - Tests:
    - State transitions: NOT_STARTED → INGRESO_SUBMITTED → CONTROL_DRAFT (4 tests)
    - Redirect on locked form (3 tests)
    - Feature flag disables sequencing (2 tests)
    - Multi-user isolation per userId (2 tests)
    - **Total: 11 unit tests**
  - Depends on: 4.2.1, 4.0.3

- [ ] **4.2.3** Create `useToastNotifier.ts` composable
  - Files: `src/composables/useToastNotifier.ts` (NEW, 45 LOC)
  - Behavior:
    - Manage toast state (visible, message, type)
    - Implement `showSuccess(msg, duration=5000)` → auto-dismiss
    - Implement `showError(msg)` → permanent, manual dismiss
    - Implement `showWarning(msg, duration=8000)` → semi-permanent
    - Implement `notifyFromError(error)` → auto-map error type to toast type
    - Integrate with VSnackbar component
  - Tests:
    - Success toast shows + dismisses (2 tests)
    - Error toast shows + manual dismiss (2 tests)
    - Warning toast shows + auto-dismiss (2 tests)
    - Error mapping: 5xx → error, 422 → warning, etc. (5 tests)
    - **Total: 11 unit tests**
  - Depends on: 4.0.2, 4.0.3

- [ ] **4.2.4** Integration test: sequencing + multi-user
  - Files: `tests/integration/pages/sequencing-multiuser.spec.ts` (NEW, 50 LOC)
  - Test:
    - User A navigates to locked form → redirect (2 scenarios)
    - User B's callId does not affect User A (2 scenarios)
    - Feature flag off → all forms accessible (1 scenario)
    - **Total: 5 integration tests**
  - Depends on: 4.2.2

---

## Phase 4.3: Cross-Form Prefill (3 tasks)

### TDD Strategy: Mock prefill API, test field mapping and exclusions

- [ ] **4.3.1** Create prefill mapping constant + exclusion list
  - Files: `src/composables/prefill-config.ts` (NEW, 30 LOC)
  - Content:
    - `PREFILL_MAPPINGS: { [sourceForm]: { [sourceField]: targetField } }`
    - `PREFILL_EXCLUSIONS: Set<string>` (signatures, photos, comments)
    - Mapping table from design.md
  - Test: Mapping keys match form fields (6 test cases)
  - Depends on: 4.0.1

- [ ] **4.3.2** Create `useCrossFormPrefill.ts` composable
  - Files: `src/composables/useCrossFormPrefill.ts` (NEW, 50 LOC)
  - Behavior:
    - Fetch prefill via `$fetch('/api/sbo9/{targetForm}/prefill.get', { params: { userId, callId, sourceForm } })`
    - Apply prefill to target form store via `store.setField(fieldName, value)`
    - Respect exclusions: never prefill signatures, photos, or comments
    - Allow user override: if user manually typed a value, don't overwrite
    - Feature flag: `NUXT_PUBLIC_ENABLE_CROSS_FORM_PREFILL`
  - Tests:
    - Prefill loads + applies to store (2 tests)
    - Exclusions respected (3 tests)
    - User override preserved (2 tests)
    - Feature flag disables prefill (1 test)
    - **Total: 8 unit tests**
  - Depends on: 4.3.1, 4.0.3, 4.2.1

- [ ] **4.3.3** Integration test: prefill workflow INGRESO → CONTROL → ENTREGA
  - Files: `tests/integration/pages/prefill-workflow.spec.ts` (NEW, 45 LOC)
  - Test:
    - Submit INGRESO, verify prefill in CONTROL (2 scenarios)
    - Prefill excludes photos/signatures (1 scenario)
    - Manual override not overwritten by prefill (1 scenario)
    - **Total: 4 integration tests**
  - Depends on: 4.3.2

---

## Phase 4.4: Dashboard Page (3 tasks)

### TDD Strategy: Mock dashboard API, test data modeling and UI logic

- [ ] **4.4.1** Create dashboard composable + data model
  - Files: 
    - `src/composables/useDashboard.ts` (NEW, 40 LOC)
    - `src/types/dashboard.ts` (NEW, 25 LOC)
  - Behavior:
    - Fetch `/api/sbo9/dashboard` with userId
    - Parse response: `{ forms: DashboardItem[] }`
    - Compute progress: `completedCount / 4 * 100%`
    - Filter by callId (optional)
    - Feature flag: `NUXT_PUBLIC_ENABLE_DASHBOARD`
  - Tests:
    - Dashboard loads + parses (2 tests)
    - Progress calculated correctly (3 tests)
    - Empty state handled (1 test)
    - **Total: 6 unit tests**
  - Depends on: 4.0.1, 4.2.1

- [ ] **4.4.2** Create `pages/dashboard.vue` component
  - Files: `src/pages/dashboard.vue` (NEW, 80 LOC)
  - UI:
    - Title: "Mis Órdenes de Servicio"
    - Table: callId, status badge, progress bar, updated-at timestamp
    - Actions per row: Resume → `/form?callId=X` | View PDF → download link | Retry → re-POST
    - Empty state: "No hay órdenes. ¿Comenzar nueva?" + button to `/ingreso`
    - Loading state: skeleton loader
    - Mobile: table scrolls horizontally on xs/sm
  - Tests:
    - Render dashboard table (1 test)
    - Action buttons navigate correctly (3 tests)
    - Empty state shown when no orders (1 test)
    - **Total: 5 integration tests**
  - Depends on: 4.4.1

- [ ] **4.4.3** Create route config + app navigation link
  - Files: `src/app.vue` (MODIFY, +5 LOC for dashboard link)
  - Behavior:
    - Add dashboard route `/dashboard` (Nuxt auto-routing via `pages/dashboard.vue`)
    - Add navigation link in sidebar/header to dashboard
  - Test: Route registered + link visible (1 test)
  - Depends on: 4.4.2

---

## Phase 4.5: Form Pages Enhancement (5 tasks)

### TDD Strategy: PAGE-LEVEL INTEGRATION: Mount page + test composable injection + store interaction

- [ ] **4.5.1** Enhance `pages/ingreso.vue`
  - Files: `src/pages/ingreso.vue` (MODIFY, +40 LOC)
  - Changes:
    - Import composables: `useFormValidation`, `useFormSequencing`, `useToastNotifier`, `useMultiUser`
    - On mount: `useFormSequencing.enforceAccess('ingreso')` (redirect if locked)
    - On step click: validate via `useFormValidation.validateStep(step, formData, schema)` before advancing
    - On submit: validate full form, POST to backend with userId, call `markSubmitted`, show success toast, redirect to `/control`
    - On error: show error toast (permanent if validation, warning if photo fails)
    - Mobile: responsive grid via Vuetify `v-col` breakpoints
  - Tests:
    - Page mounts without redirect (sequencing allowed) (1 test)
    - Validation blocks step progression (2 tests)
    - Submit flow: validate → POST → toast → redirect (2 tests)
    - Error handling: 422 → warning toast (1 test)
    - **Total: 6 integration tests**
  - Depends on: 4.1.2, 4.2.2, 4.2.3, 4.2.1

- [ ] **4.5.2** Enhance `pages/control.vue`
  - Files: `src/pages/control.vue` (MODIFY, +50 LOC)
  - Changes:
    - Same composables as ingreso.vue
    - On mount: enforce access to CONTROL, load prefill via `useCrossFormPrefill.applyPrefill(store)`
    - Add photo upload + validation (< 5 MB, .jpg/.png)
    - Step validation + full form validation before submit
    - Submit: include photo in FormData or as base64, POST with userId, mark submitted, redirect to `/entrega`
    - Photo upload error → warning toast (non-blocking)
  - Tests:
    - Page mounts + prefill applied (1 test)
    - Photo validation (2 tests)
    - Submit with photo + userId (2 tests)
    - Photo error → warning, not blocking (1 test)
    - **Total: 6 integration tests**
  - Depends on: 4.5.1, 4.3.2

- [ ] **4.5.3** Enhance `pages/entrega.vue`
  - Files: `src/pages/entrega.vue` (MODIFY, +50 LOC)
  - Changes:
    - Same as control.vue + photo upload
    - Enforce ENTREGA access, load prefill
    - Add signature pad (or file upload for signature image)
    - Validate signature present before submit
    - Submit: include signature + userId, mark submitted, redirect to `/cierre`
    - Signature error → warning toast
  - Tests:
    - Page mounts + prefill applied (1 test)
    - Signature validation (2 tests)
    - Submit with signature + userId (2 test)
    - Signature error → warning (1 test)
    - **Total: 6 integration tests**
  - Depends on: 4.5.1, 4.3.2

- [ ] **4.5.4** Enhance `pages/cierre.vue`
  - Files: `src/pages/cierre.vue` (MODIFY, +45 LOC)
  - Changes:
    - Same as entrega.vue (prefill + validation)
    - Final form in workflow
    - On submit: validate, POST with userId, mark submitted (COMPLETE state), show success toast "Workflow complete!", redirect to `/dashboard`
    - No further forms after cierre
  - Tests:
    - Page mounts + prefill applied (1 test)
    - Submit → COMPLETE state (2 tests)
    - Success toast + redirect to dashboard (1 test)
    - **Total: 4 integration tests**
  - Depends on: 4.5.1, 4.3.2, 4.4.2

- [ ] **4.5.5** Run full integration test suite
  - Files: `tests/integration/pages/full-workflow.spec.ts` (NEW, 60 LOC)
  - Test:
    - Mount all 4 pages with correct sequencing (1 test)
    - Prefill cascades through all 4 pages (1 test)
    - Validation cascade (1 test)
    - **Total: 3 integration tests (already included in per-page tests, this is cross-page validation)**
  - Depends on: 4.5.1, 4.5.2, 4.5.3, 4.5.4

---

## Phase 4.6: E2E Workflows (2 tasks)

### TDD Strategy: Playwright; mock B1 backend via intercept; 5 scenarios from specs

- [ ] **4.6.1** Write E2E fixtures + mock server setup
  - Files:
    - `tests/e2e/fixtures/auth.ts` (NEW, 30 LOC) — login fixture + session injection
    - `tests/e2e/fixtures/mock-b1.ts` (NEW, 40 LOC) — intercept B1 API calls, return fixed payloads
    - `tests/e2e/scenarios.spec.ts` (NEW, 120 LOC) — 5 test suites
  - E2E Scenarios:
    1. **Happy Path**: INGRESO → CONTROL → ENTREGA → CIERRE, all valid, dashboard shows 100%
    2. **Validation Error**: Photo missing on CONTROL, error toast, fix, continue
    3. **Multi-User**: User A + User B concurrent, each sees their own draft/progress
    4. **Sequencing Violation**: Direct URL to `/control` without INGRESO submitted → redirect + warning
    5. **Prefill Verification**: INGRESO name/vehicle prefill in CONTROL/ENTREGA/CIERRE, no photo prefill
  - Tests: 5 E2E scenarios (~15 assertions per scenario)
  - Depends on: 4.5.1–4.5.4, 4.4.2

- [ ] **4.6.2** Run full E2E suite + coverage
  - Files: `tests/e2e/playwright.config.ts` (VERIFY, no changes)
  - Test:
    - All 5 scenarios pass (5 E2E tests)
    - Screenshots on failure captured
    - Timing stable (no flakiness retries needed)
  - Depends on: 4.6.1

---

## Phase 4.7: Polish & Refinement (3 tasks)

### TDD Strategy: Linting, coverage, mobile audit

- [ ] **4.7.1** Fix all lint warnings
  - Files: all modified/new files (refactor + ESLint fixes)
  - Behavior:
    - Run `npm run lint` → resolve all new warnings
    - Baseline: 28 warnings from Phase 3 (carry forward, document in .eslintignore if needed)
    - Target: 0 new warnings in Phase 4
  - Test: `npm run lint` exits 0 (no errors/warnings)
  - Depends on: 4.5.1–4.5.4, 4.6.1

- [ ] **4.7.2** Run full test suite + coverage report
  - Files: `tests/coverage/phase4.txt` (NEW, output from vitest)
  - Behavior:
    - Run `npm run test:unit && npm run test:integration` (no E2E)
    - Target coverage: 80%+ (composables 95%+, pages 70%+)
    - Verify no regressions: Phase 3 tests (770) + Phase 4 tests (~100) all pass
    - Generate coverage HTML report
  - Test: Coverage report generated, no test failures
  - Depends on: 4.7.1

- [ ] **4.7.3** Mobile responsiveness audit
  - Files: `tests/mobile-audit.md` (NEW, audit checklist)
  - Behavior:
    - Test all 4 form pages + dashboard on 360px (xs), 600px (sm), 1920px (xl)
    - Verify:
      - VStepper vertical on xs/sm, horizontal on md+
      - VTable horizontal scroll on xs/sm
      - VSnackbar fits in viewport (max-width 320px on xs)
      - Form inputs accessible (no overlaps)
    - Screenshot evidence of each breakpoint
  - Test: Manual audit, checklist signed off
  - Depends on: 4.5.1–4.5.4, 4.4.2

---

## Phase 4.8: Commit & Verification (1 task)

### TDD Strategy: Git history, changelog

- [ ] **4.8.1** Organize commits into logical units
  - Commits:
    1. `types: add forms, validation, sequencing types`
    2. `schemas: add Zod schemas for all 4 forms`
    3. `composables: add useFormValidation (extend existing)`
    4. `composables: add useMultiUser, useFormSequencing, useToastNotifier`
    5. `composables: add useCrossFormPrefill + prefill-config`
    6. `pages: enhance ingreso, control, entrega, cierre with composables`
    7. `pages: add dashboard page + route`
    8. `tests: add unit tests (composables) + integration tests (pages) + E2E workflows`
    9. `chore: fix lint warnings + coverage report`
  - Verify:
    - Each commit has clear, specific message (conventional commits)
    - No breaking changes (feature flags for safe rollback)
    - All 870 tests pass (770 + ~100)
    - 0 type errors, 0 new lint warnings
  - Depends on: 4.7.1–4.7.3

---

## Summary Table

| Phase | Tasks | Focus | Est. LOC | Tests | Dependencies |
|-------|-------|-------|---------|-------|--------------|
| 4.0 | 3 | Foundation & Types | 75 | 13 | None |
| 4.1 | 4 | Validation Schemas | 195 | 58 | 4.0 |
| 4.2 | 4 | Sequencing & Toasts | 205 | 35 | 4.0, 4.1 |
| 4.3 | 3 | Cross-Form Prefill | 125 | 15 | 4.0, 4.2 |
| 4.4 | 3 | Dashboard | 150 | 12 | 4.0, 4.2 |
| 4.5 | 5 | Form Pages | 185 | 30 | 4.1–4.4 |
| 4.6 | 2 | E2E Workflows | 190 | 20 | 4.5 |
| 4.7 | 3 | Polish | 50 | 0 | 4.6 |
| 4.8 | 1 | Commit | 0 | 0 | 4.7 |
| **Total** | **28** | | **~1175 LOC** | **~183 tests** | **9 phases** |

---

## Implementation Order & Dependency DAG

```
4.0 (Types)
  ↓
4.1 (Validation)
  ↓
4.2 (Sequencing, Toasts, Multi-User)
  ├─ 4.3 (Prefill) [parallel to 4.2]
  └─ 4.4 (Dashboard) [parallel to 4.2, 4.3]
  ↓
4.5 (Form Pages) [depends on 4.1–4.4]
  ↓
4.6 (E2E) [depends on 4.5]
  ↓
4.7 (Polish) [depends on 4.6]
  ↓
4.8 (Commit & Verification)
```

**Critical Path**: 4.0 → 4.1 → 4.2 → 4.5 → 4.6 → 4.7 → 4.8  
**Parallelizable**: 4.2, 4.3, 4.4 (start after 4.2.1, 4.2.1, 4.2.1 respectively)

---

## Suggested PR Slices (for auto-chain delivery)

### PR1: Foundation & Validation (4.0 + 4.1)
- Types, error mapping, Zod schemas, useFormValidation extension
- LOC: ~150 | Tests: 30
- Standalone: Can review and merge independently
- No user-facing changes yet (foundation only)

### PR2: Coordination Layer (4.2 + 4.3 + 4.4)
- Composables: sequencing, prefill, toasts, multi-user
- Dashboard page (optional, can move to PR3)
- LOC: ~280 | Tests: 50
- Depends on: PR1
- User-facing: Dashboard appears if flag enabled; forms still work without it

### PR3: Form Pages & E2E (4.5 + 4.6 + 4.7)
- Enhanced form pages, E2E workflows, polish
- LOC: ~425 | Tests: 100+
- Depends on: PR1, PR2
- User-facing: Full workflow now functional

---

## Feature Flags Reference

| Flag | Default | Task | Purpose |
|------|---------|------|---------|
| `NUXT_PUBLIC_ENABLE_FORM_SEQUENCING` | `true` | 4.2.2 | Enforce INGRESO → CONTROL → ENTREGA → CIERRE order |
| `NUXT_PUBLIC_ENABLE_MULTI_USER` | `true` | 4.2.1 | Extract userId; if false, use 'default-user' |
| `NUXT_PUBLIC_ENABLE_CROSS_FORM_PREFILL` | `true` | 4.3.2 | Load prefill from previous forms |
| `NUXT_PUBLIC_ENABLE_DASHBOARD` | `true` | 4.4.1 | Enable `/dashboard` route |

---

## Critical Dependencies & Open Questions

### Backend Assumptions (from design.md open questions)
- [ ] **4.2.2**: Does `/api/sbo9/sequence` endpoint exist, or derive state from `draft.get` responses?
  - **Resolution**: Assume endpoint exists; if not, implement state derivation in Phase 4 apply
- [ ] **4.2.3**: VSnackbar vs VAlert for toasts?
  - **Resolution**: Use VSnackbar (standard for transient notifications in Vuetify); update if audit finds VAlert already used

### Store Assumptions
- [ ] Pinia stores (`ingresoFormStore`, etc.) have `setField(fieldName, value)` method for prefill?
  - **Resolution**: Verify in Phase 4 apply before 4.3.2

---

## Risk Mitigation

| Risk | Likelihood | Mitigation | Task |
|------|------------|-----------|------|
| PR exceeds 400 LOC budget | High | Implement as 3 chained PRs (PR1, PR2, PR3) | All |
| Sequencing breaks direct URL access | Medium | Feature flag + comprehensive E2E | 4.6 |
| Prefill overwrites user input | Medium | Test user override preservation | 4.3.2 |
| E2E flakiness with B1 mock | Low | Fixed payloads + stable timing | 4.6.1 |
| Lint warnings accumulate | Low | Fix in Phase 4.7.1 before commit | 4.7.1 |

---

## Success Criteria Checklist

- [ ] All 28 tasks completed (no partial skips)
- [ ] ~183 unit/integration/E2E tests pass
- [ ] 770 Phase 3 tests + ~100 Phase 4 tests = 870 total passing
- [ ] 0 type errors (`tsc --noEmit`)
- [ ] 0 new lint warnings (`npm run lint`)
- [ ] 80%+ test coverage (composables 95%+)
- [ ] All 5 E2E workflows green
- [ ] Mobile audit passed (3 breakpoints)
- [ ] Dashboard renders with correct status
- [ ] Form validation blocks invalid submissions
- [ ] Cross-form prefill cascades through all 4 forms
- [ ] Multi-user isolation verified
- [ ] Feature flags tested (enabled + disabled modes)
- [ ] Rollback plan validated (flags can disable features)

---

## Next Steps

1. **Before sdd-apply**: Confirm chained PR strategy (PR1 → PR2 → PR3) or proceed as single PR (if maintainer accepts `size:exception`)
2. **sdd-apply**: Implement tasks in order (4.0 → 4.8); strict TDD mode
3. **sdd-verify**: Validate all tests pass, coverage met, no regressions
4. **sdd-archive**: Merge PRs (or single PR if exception granted), update main specs

---

**Document created**: 2026-05-05 by SDD tasks phase  
**Mode**: Hybrid (openspec + engram)  
**Artifact**: `openspec/changes/apptallernuxt-phase4-frontend/tasks.md`
