# Proposal: Phase 4 Frontend Integration — 4-form workflow with validation, sequencing, dashboard

## Intent

Phase 3 backend is production-ready (770 tests, B1 integration, rate limiting, audit logging). The 4 frontend pages (ingreso.vue, control.vue, entrega.vue, cierre.vue) call backend endpoints but lack error handling, form validation, multi-user support, workflow sequencing, cross-form prefill, and a dashboard. This change delivers production-ready Vue components that complete the INGRESO → CONTROL → ENTREGA → CIERRE workflow.

## Scope

### In Scope
- 4 form pages enhanced: error handling, validation, multi-user, sequencing UI
- 1 dashboard page: all user forms + status + retry/continue actions
- 4 composables: `useFormValidation`, `useFormSequencing`, `useCrossFormPrefill`, `useToastNotifier`
- Types: `FormStep`, `ValidationRule`, `FormSequenceState`, `DashboardItem`
- ~100 new tests (unit: composables; integration: pages; E2E: full workflow)
- ~400–600 LOC (~250 component/composable + ~150–200 tests)

### Out of Scope
- Backend changes (Phase 3 APIs are frozen)
- Authentication/login UI (userId extracted from existing session/store)
- PDF viewer UI (PDF generation handled by backend)
- Admin/supervisor views

## Capabilities

### New Capabilities
- `form-validation`: Per-step validation rules with vee-validate + Zod; blocks submission on invalid data
- `form-sequencing`: Enforces INGRESO → CONTROL → ENTREGA → CIERRE order; prevents out-of-order access
- `cross-form-prefill`: Auto-populates subsequent forms with data from previous completed forms
- `toast-notifier`: Success/error/warning toasts for all form operations (non-blocking for photo/signature)
- `multi-user-support`: Extracts userId from session/store and passes to all backend API calls
- `dashboard`: Displays all user's forms with status badges; supports retry and continue actions

### Modified Capabilities
- `ingreso-form`: Add validation, sequencing guard, prefill source, toast integration, userId pass-through
- `phase-2b-control`: Add validation, sequencing guard, prefill consumer, toast integration, userId pass-through
- `phase-2c-entrega`: Add validation, sequencing guard, prefill consumer, toast integration, userId pass-through
- `phase-2d-cierre`: Add validation, sequencing guard, prefill consumer, toast integration, userId pass-through

## Approach

- **Strict TDD**: composables built RED → GREEN → REFACTOR with 100% unit coverage first
- **Composables layer**: `useToastNotifier` → `useFormValidation` → `useFormSequencing` → `useCrossFormPrefill`
- **Pages enhanced**: each page consumes composables; no logic duplication across pages
- **Dashboard**: single `useFetch('/api/sbo9/dashboard')` + status badge mapping + action buttons
- **Feature flags**: `NUXT_PUBLIC_MULTI_USER` and `NUXT_PUBLIC_SEQUENCING_ENABLED` for graceful degradation
- **E2E**: Playwright covers full INGRESO → CONTROL → ENTREGA → CIERRE with B1 mock

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `pages/ingreso.vue` | Modified | + validation, sequencing, toast, userId |
| `pages/control.vue` | Modified | + validation, sequencing, prefill, toast, userId |
| `pages/entrega.vue` | Modified | + validation, sequencing, prefill, toast, userId |
| `pages/cierre.vue` | Modified | + validation, sequencing, prefill, toast, userId |
| `pages/dashboard.vue` | New | User's forms list with status and actions |
| `composables/useFormValidation.ts` | New | Per-step Zod schema validation |
| `composables/useFormSequencing.ts` | New | Workflow order enforcement |
| `composables/useCrossFormPrefill.ts` | New | Data propagation across forms |
| `composables/useToastNotifier.ts` | New | Notification layer |
| `types/forms.ts` | Modified | + FormStep, ValidationRule, FormSequenceState, DashboardItem |
| `tests/unit/composables/` | New | ~60 unit tests |
| `tests/integration/pages/` | New | ~20 integration tests |
| `tests/e2e/workflow.spec.ts` | New | ~20 E2E tests |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Pinia store shape mismatch with prefill | Med | Audit store interfaces before coding composables |
| E2E flakiness with B1 mock timing | Low | Use `waitForResponse` + fixed mock payloads |
| Sequencing breaks direct URL access | Med | Feature flag + redirect to correct step, not hard error |
| 28 lint warnings from Phase 3 cause CI noise | Low | Fix warnings in first commit of Phase 4 |

## Rollback Plan

- Feature flags (`NUXT_PUBLIC_MULTI_USER=false`, `NUXT_PUBLIC_SEQUENCING_ENABLED=false`) disable multi-user and sequencing enforcement; pages degrade to single-user, no sequencing
- Composables are additive — removing imports from pages restores pre-Phase 4 behavior
- Dashboard is a new route (`/dashboard`) — removing it has zero impact on existing routes
- No backend changes = backend rollback not needed

## Dependencies

- Phase 3 backend APIs ✅ Ready (`/api/sbo9/{form}/draft.get|post`, `/api/sbo9/{form}/submit.post`, `/api/sbo9/dashboard.get`)
- Pinia stores ✅ Exist (`ingresoFormStore`, `controlFormStore`, `entregaFormStore`, `cierreFormStore`)
- Vuetify 4 ✅ Available
- Vitest + @vue/test-utils ✅ Configured (770 tests passing)
- Playwright ✅ Ready for E2E

## Success Criteria

- [ ] 770 + ~100 tests passing (0 regressions from Phase 3)
- [ ] 0 type errors, 0 lint errors after Phase 4
- [ ] All 4 form workflows functional end-to-end
- [ ] Form validation blocks invalid submissions per step
- [ ] Cross-form prefill carries data through all 4 forms
- [ ] Multi-user isolation verified (userId injected in every API call)
- [ ] Dashboard renders all user forms with correct status
- [ ] Error/success toasts display (photo/signature errors non-blocking)
- [ ] E2E INGRESO → CONTROL → ENTREGA → CIERRE passes with B1 mock
