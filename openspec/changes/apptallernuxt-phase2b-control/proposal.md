# Proposal: Phase 2B — CONTROL QA Form

## Intent

Build the CONTROL form as the second step in the Phase 2 decomposition strategy (INGRESO → CONTROL → ENTREGA). All Phase 2A components and patterns are available for direct reuse, making this a low-risk apply phase. The CONTROL form allows a technician to QA-check vehicle condition before work begins, recording 10 inspection points and a mandatory photo.

## Scope

### In Scope
- `pages/control.vue` — 2-step form page
- `stores/controlFormStore.ts` — draft/submit state, following `ingresoFormStore.ts` pattern
- `utils/controlFieldDefinitions.ts` — field config + zod schema
- API stubs: `POST /api/sbo9/control/draft` and `/api/sbo9/control/submit`
- Full test coverage: ~20–25 tests (store + page + workflow)

### Out of Scope
- Real API integration (Phase 3)
- New shared components (no modifications to Phase 2A components)
- `<QACheckItem>` wrapper component (inline radios sufficient for 10 fields)
- Phase 2C (ENTREGA) — separate change

## Capabilities

### New Capabilities
- `control-form`: CONTROL QA form page with 2-step stepper, 17 fields, store, API stubs, and tests

### Modified Capabilities
- None

## Approach

Reuse `FormContainer` (2 steps), `FormFieldText`, `FormFieldRadio`, and `PhotoUpload` without modification. Create `controlFormStore.ts` and `controlFieldDefinitions.ts` mirroring Phase 2A patterns. Inline 10 `<FormFieldRadio>` components in Step 2 (no wrapper needed). Deliver in 2 chained PRs:

- **PR1**: Store + Definitions + API Stubs + Tests
- **PR2**: Page + Page Tests (depends on PR1)

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `pages/control.vue` | New | 2-step QA form page |
| `stores/controlFormStore.ts` | New | Draft/submit store |
| `utils/controlFieldDefinitions.ts` | New | Field config + zod schema |
| `server/api/sbo9/control/` | New | Draft and submit API stubs |
| `tests/` | New | ~20–25 unit/integration tests |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| ADAS field needs 3 states (si/n-a/no) vs. 2 for others | Low | `FormFieldRadio` already accepts `options` array prop |
| PhotoUpload requires exactly 1 photo | Low | `minFiles=1 maxFiles=1` props already exist |
| 10 QA checks cause template verbosity | Low | Inline is acceptable; Phase 2A handled 39 fields |

## Rollback Plan

Both PRs are additive (new files only). Rollback = delete `pages/control.vue`, `stores/controlFormStore.ts`, `utils/controlFieldDefinitions.ts`, and `server/api/sbo9/control/`. No existing files are modified; no data migration required.

## Dependencies

- Phase 2A merged and stable (FormContainer, FormFieldText, FormFieldRadio, PhotoUpload, useAutoSave, useFormValidation, store pattern)

## Success Criteria

- [ ] CONTROL page renders with 2-step form
- [ ] Step 1: 6 read-only SAP fields display correctly
- [ ] Step 2: 10 QA radios + 1 mandatory photo render
- [ ] Navigation: Next/Prev with validation gating works
- [ ] Auto-save debounces on field change
- [ ] Form submission workflow complete (stub response)
- [ ] 20+ tests passing (store + page + workflow)
- [ ] 0 TypeScript errors
- [ ] 0 ESLint violations

---

**Effort**: 13–18 hours | **PRs**: 2 chained | **Risk**: 🟢 LOW  
**Status**: ✅ Ready for sdd-spec  
**Date**: 2026-05-04
