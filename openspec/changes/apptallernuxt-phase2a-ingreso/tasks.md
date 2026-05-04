# Tasks: Phase 2A — INGRESO Form

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 2,800–3,200 |
| 400-line budget risk | **High** |
| Chained PRs recommended | **Yes** |
| Suggested split | PR 1 (Deps + Store + Validation) → PR 2 (Canvas + Composables) → PR 3 (Components) → PR 4 (Pages + Endpoints) → PR 5 (Tests + Docs) |
| Delivery strategy | auto-chain |

**Decision needed before apply: No**  
**Chained PRs recommended: Yes**  
**400-line budget risk: High**

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Dependencies installed, store + validation schemas ready, testable in isolation | PR 1 | 40+ tests passing; no UI yet |
| 2 | Canvas composables + auto-save ready; decoupled from UI | PR 2 | 20+ tests; reusable across phases |
| 3 | All form components built; FormContainer wired | PR 3 | 35+ tests; components tested with store |
| 4 | Page wired; API stubs created; end-to-end flow possible | PR 4 | 10+ integration tests; manual smoke-test ready |
| 5 | Full test suite passing, coverage >85%, documentation complete | PR 5 | 113+ tests total; CI green; ready for Phase 2B/2C |

---

## Phase 0: Pre-Implementation (Dependencies)

- [x] 0.1 Install `pinia vee-validate zod @vueuse/core` via `npm install` — check `npm list` output for versions
- [x] 0.2 Update `nuxt.config.ts`: add `@pinia/nuxt` and `@vee-validate/nuxt` to `modules[]` array
- [x] 0.3 Update `vitest.config.ts`: add `environment: 'jsdom'`, import `@vue/test-utils`, include canvas mock setup (e.g. HTMLCanvasElement polyfill)
- [ ] 0.4 Verify: run `npm run type-check` — 0 errors expected

---

## Phase 1: Store & Validation Foundation

- [x] 1.1 Create `stores/ingresoFormStore.ts` — implement Pinia store with: state (formData, draftState, errors, currentStep), getters (stepErrors, canProceedToStep, isDirty, isSubmitting), actions (setField, setStep, startSubmitting, loadDraft, clearDraft) — **16 unit tests**
- [x] 1.2 Create `utils/ingresoFieldDefinitions.ts` — export: all 39 field metadata (label, type, validation rule, help text), full-form zod schema, 5 step-specific schemas (`stepSchemas` map) — **15 unit tests** (schema validation: valid/invalid payloads)
- [x] 1.3 Create `composables/useFormValidation.ts` — implement: `useForm()` setup with zod schema + vee-validate, `useField()` helpers, `validateField(name)`, `validateStep(stepIndex)` with errors array return — **14 unit tests** (field validation, step validation, error format)

---

## Phase 2: Canvas & Auto-Save Composables

- [ ] 2.1 Create `composables/useDrawingCanvas.ts` — implement: canvas ref setup, event listeners (mousedown/mousemove/mouseup + touch events), `draw(e)` with smooth stroke history, `undo()` with stack, `clear()` preserving bg image, `exportPNG()` returning Blob, ResizeObserver for responsive sizing, `loadBgImage(url)` promise, `dispose()` cleanup — **14 unit tests** (draw accuracy, undo stack, export format, resize, touch)
- [ ] 2.2 Create `composables/useAutoSave.ts` — implement: debounce 2s, POST to `/api/sbo9/ingreso/draft` on field change, error retry logic, track `lastSaved` timestamp — **8 unit tests** (debounce timing, API call count, error handling, localStorage fallback)

---

## Phase 3: Form Components (UI Layer)

- [ ] 3.1 Create `components/form/FormFieldText.vue` — props (label, placeholder, type, v-model, validation rule, readonly), render Vuetify `v-text-field` with error display, integrate `useField()` — **6 unit tests** (render, v-model binding, validation feedback, readonly)
- [ ] 3.2 Create `components/form/FormFieldCheckbox.vue` — props (label, description, v-model), render Vuetify `v-checkbox`, error display — **4 unit tests**
- [ ] 3.3 Create `components/form/FormFieldRadio.vue` — props (label, options array with { label, value }, v-model), render radio group, error display, validation — **5 unit tests**
- [ ] 3.4 Create `components/form/FormFieldRange.vue` — props (label, min, max, v-model), render Vuetify `v-slider` (0–10), show current value, validation — **4 unit tests**
- [ ] 3.5 Create `components/form/DiagramPad.vue` — canvas element ref, integrate `useDrawingCanvas()`, load bg image (carrocería/parabrisas URL), buttons (Draw, Undo, Clear, Save), export to Blob on Save, emit to store, ResizeObserver integration — **10 unit tests** (draw flow, undo, clear, export, image load, resize, touch events)
- [ ] 3.6 Create `components/form/FirmaPad.vue` — similar to DiagramPad but no background image, buttons (Draw, Clear, Save), validate signature required before export — **7 unit tests** (draw, clear, export validation)
- [ ] 3.7 Create `components/form/PhotoUpload.vue` — file input, file picker button, validate file type (JPG/PNG) and size (<5MB), show preview thumbnail, remove button, v-model File object — **8 unit tests** (file validation, preview render, remove, error handling)
- [ ] 3.8 Create `components/form/FormContainer.vue` — Vuetify `v-stepper` 5 steps, step validation gating (error badges on steps with errors), Next/Previous navigation with `validateStep()` on proceed, Submit button (enabled if all steps valid), emit submit event to parent — **8 unit tests** (navigation flow, validation gating, submit enable/disable)

---

## Phase 4: Page & Endpoints

- [ ] 4.1 Create `pages/ingreso.vue` (replace stub) — on mount: load draft from `/api/sbo9/ingreso/draft` or localStorage, inject into store, render FormContainer, wire auto-save on field change, on submit call `/api/sbo9/ingreso/submit` and redirect to `/control` on success — **5 integration tests** (mount, draft load, submit flow, redirect, error handling)
- [ ] 4.2 Create `server/api/sbo9/ingreso/draft.post.ts` — accept FormData with form fields, return `{ draftId: 'phase2a-stub', timestamp: new Date().toISOString() }`, handle errors gracefully (return 400 with error message) — **4 unit tests** (valid payload, invalid payload, error simulation)
- [ ] 4.3 Create `server/api/sbo9/ingreso/submit.post.ts` — accept FormData with all form fields, return `{ success: true, docId: 'stub-doc-' + Date.now() }` on valid, return `{ error: string }` on invalid, simulate validation feedback — **4 unit tests** (valid, invalid, server error)

---

## Phase 5: Testing, Documentation & Verification

- [ ] 5.1 Write integration tests in `__tests__/form/ingreso-full-flow.spec.ts` — mount `pages/ingreso.vue`, test: all 5 steps navigation, form submission complete flow, draft persistence, error handling — **8 integration tests**
- [ ] 5.2 Create `INGRESO_FORM.md` documentation — sections: component hierarchy, form structure (39 fields × 5 steps), how to add new field, DiagramPad/FirmaPad usage, auto-save behavior, known limitations, future improvements (Phase 2B/2C TODOs)
- [ ] 5.3 Run full test suite: `npm run test`, verify 113+ tests passing, check coverage report (`npm run coverage`) >85% target

---

## Task Summary

| Phase | Count | Hours | Total |
|-------|-------|-------|-------|
| 0: Pre-Implementation | 4 | 1 | **1h** |
| 1: Store & Validation | 3 | 5 | **5h** |
| 2: Canvas & Auto-Save | 2 | 3.5 | **3.5h** |
| 3: Components | 8 | 10.5 | **10.5h** |
| 4: Page & Endpoints | 3 | 3 | **3h** |
| 5: Testing & Docs | 3 | 3 | **3h** |
| **TOTAL** | **23 tasks** | **26** | **~26h** |

---

## Implementation Order & Dependencies

```
Phase 0 (Dependencies)
    ↓
Phase 1 (Store + Validation Schemas)  ← Must complete before Phase 3 components
    ↓
Phase 2 (Canvas + Auto-Save)  ← Independent; can run parallel to Phase 1
    ↓
Phase 3 (Form Components)  ← Depends on Phase 1 store; uses Phase 2 composables
    ↓
Phase 4 (Page + Endpoints)  ← Depends on Phase 3 components
    ↓
Phase 5 (Tests + Documentation)  ← Final integration + coverage check
```

**Critical Path**: Phase 0 → Phase 1 → Phase 3 → Phase 4 → Phase 5 (sequential)  
**Parallel Opportunity**: Phase 2 can start after Phase 0 completes (no store dependency)

---

## Success Criteria

- ✅ All 23 tasks completed
- ✅ 113+ tests passing (unit + integration)
- ✅ Coverage >85%
- ✅ 0 lint errors, 0 TypeScript errors
- ✅ `npm run dev` renders full 5-step form
- ✅ All 39 fields render correctly
- ✅ DiagramPad & FirmaPad drawing functional
- ✅ Auto-save debounces & persists drafts
- ✅ Form submission workflow complete
- ✅ Mobile responsive (Vuetify grid)
- ✅ Documentation complete

---

## Risk Assessment

| Risk | Level | Mitigation |
|------|-------|-----------|
| Canvas resize on mobile | **HIGH** | Tasks 2.1 + 3.5/3.6 include ResizeObserver + extensive touch testing |
| Pinia/vee-validate learning curve | **MEDIUM** | Task 1.1 + 1.3 provide reusable patterns; comprehensive tests verify contracts |
| File upload without backend | **MEDIUM** | Task 3.7 validates locally; Phase 3 real server integration |
| Large number of fields (39) | **MEDIUM** | Field definitions centralized in 1.2; metadata-driven rendering in Phase 3 |
| Touch event handling | **MEDIUM** | Tasks 2.1 + 3.5/3.6 dedicated touch test coverage |
| Performance (many inputs) | **LOW** | Vuetify + Vue 3 optimized; debounce auto-save; lazy validation |

---

## Artifacts

- `tasks.md` (this file)
- ~23 implementation tasks
- ~113+ unit + integration tests
- Estimated 2,800–3,200 changed lines
