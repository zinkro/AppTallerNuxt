# Proposal: Phase 2D — CIERRE Closure Form

## Intent

Deliver the final form of the Phase 2 workflow: a closure/confirmation screen that formally closes a service order. CIERRE is a **new design** (no legacy source); it is the natural next step after ENTREGA — `entrega.vue` already redirects to `/cierre`. Goal: provide technicians with a summary of the completed job and a sign-off mechanism before returning to the dashboard.

## Scope

### In Scope
- `pages/cierre.vue` — 1-step confirmation page (6 read-only summary + 2 editable fields)
- `stores/cierreFormStore.ts` — Pinia store with `loadFromContext()`, auto-save to `localStorage['draft:cierre:{callID}']`
- `utils/cierreFieldDefinitions.ts` — field definitions following ENTREGA pattern
- `server/api/sbo9/cierre/draft.post.ts` + `submit.post.ts` — API stubs
- Full TDD coverage: unit (store + fields) + page + integration + flow tests (~30–40 tests)
- `__tests__/pages.test.ts` update — add `cierre.vue` existence/content checks
- Submit success: confirmation message + buttons ("Nueva Solicitud" / "Dashboard")

### Out of Scope
- PDF generation (deferred to Phase 3)
- Real SAP API integration (deferred to Phase 3)
- Email confirmation (not in scope for Phase 2)

## Capabilities

### New Capabilities
- `cierre-form`: closure confirmation screen — summary display + sign-off + job closure submission

### Modified Capabilities
- None

## Approach

Mirror the ENTREGA implementation (Phase 2C archive is the reference). Same store pattern (`loadFromContext` + `submitForm`), same field definitions structure, same page layout. Components: 100% reuse — `FormContainer`, `FormFieldText`, `FormFieldCheckbox`. No new components. Single PR.

Read-only fields populate from Pinia stores of prior phases (INGRESO, CONTROL, ENTREGA). `FechaHoraCierre` auto-generated at page load. Submit calls stub API then redirects to `/`.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `pages/cierre.vue` | New | 1-step confirmation page |
| `stores/cierreFormStore.ts` | New | Pinia store, mirrors entregaFormStore |
| `utils/cierreFieldDefinitions.ts` | New | Field definitions (8 fields) |
| `server/api/sbo9/cierre/` | New | draft + submit stubs |
| `__tests__/pages.test.ts` | Modified | Add cierre.vue checks |
| `__tests__/utils/`, `__tests__/stores/`, `__tests__/pages/`, `__tests__/flows/` | New | ~4 test files |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| LOC exceeds 400 impl lines | Very Low | Forecast ~120–180 impl; if exceeded, split stores vs page into 2 PRs |
| Scope creep to PDF generation | Low | Hard stop: PDF = Phase 3. Any PDF request → defer |
| Cross-store data unavailable at runtime | Low | `loadFromContext()` uses null-safe accessors + fallback to URL params |

## Rollback Plan

- If LOC exceeds 400 implementation lines: split into PR-1 (store + utils + API stubs) and PR-2 (page + tests)
- If Phase 3 PDF requirement surfaces mid-implementation: stop, record as out-of-scope blocker, open new change
- Revert: delete `pages/cierre.vue`, `stores/cierreFormStore.ts`, `utils/cierreFieldDefinitions.ts`, `server/api/sbo9/cierre/` — no other files altered except `pages.test.ts`

## Dependencies

- Phase 2C (ENTREGA) archived and `entregaFormStore` available as reference pattern
- `FormContainer`, `FormFieldText`, `FormFieldCheckbox` components stable (Phase 2C verified)

## Success Criteria

- [ ] `/cierre` page loads and displays read-only summary from prior stores
- [ ] `confirmacionCierre` checkbox required — submit disabled until checked
- [ ] `NotasCierre` textarea optional — persists to localStorage on change
- [ ] Submit calls API stub → shows confirmation message → buttons route correctly
- [ ] All ~30–40 tests pass (`npm run test`)
- [ ] Single PR, implementation ≤ 400 LOC
- [ ] `pages.test.ts` updated and passing
