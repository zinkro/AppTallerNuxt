# Proposal: Phase 2C — ENTREGA Form

**Change**: apptallernuxt-phase2c-entrega | **Date**: 2026-05-04

---

## Intent

Implement the ENTREGA (delivery receipt) form — the final step in the AppTaller workflow. Lowest-risk form in Phase 2: 12 fields, 1 step, zero new components, 100% reuse of Phase 2B patterns.

---

## Scope

### In Scope
- `entregaFormStore.ts` — Pinia store (mirrors `controlFormStore.ts`)
- `entregaFieldDefinitions.ts` — field schema (12 fields: 5 read-only + 7 editable)
- `pages/entrega.vue` — 1-step form with collapsible read-only header
- `server/api/sbo9/entrega/draft.post.ts` — API stub
- `server/api/sbo9/entrega/submit.post.ts` — API stub
- Auto-save to `localStorage['draft:entrega:{callID}']`
- Conditional signature validation (required unless `clienteNoDisponible` checked)
- RUT format validation (`12.345.678-9`) via Zod `.refine()` helper
- Unit + integration tests (~35–45 tests)

### Out of Scope
- Real SAP API integration (Phase 3)
- PDF generation for delivery receipt (Phase 3)
- Multi-file PhotoUpload enhancement beyond current capability (defer to Phase 3 if needed)
- Recomendacion field — computed display only, not a schema field

---

## Capabilities

### New Capabilities
- `entrega-form`: Delivery receipt form with client signature capture, conformidad de vidrio, and RUT validation

### Modified Capabilities
- None

---

## Approach

100% pattern reuse from Phase 2B CONTROL (reference implementation):

1. Copy `controlFieldDefinitions.ts` → `entregaFieldDefinitions.ts`, adapt 12 fields
2. Copy `controlFormStore.ts` → `entregaFormStore.ts`, update schema + auto-save key
3. Implement `pages/entrega.vue` using `FormContainer` + existing components:
   - Collapsible read-only header (callID, custmrName, Vehiculo, U_PATENTE, U_NSINIESTRO+Aseguradora)
   - `FormFieldText` × 3 (NombreRecepcion, RutRecepcion, EmailRecepcion)
   - `FormFieldRadio` × 1 (inputVidrio01: co/cc/re)
   - `FormFieldCheckbox` × 1 (inputClienteNoDisponible01)
   - `FirmaPad` × 1 (conditional required)
   - `PhotoUpload` × 1 (FotoEntrega, optional)
4. Zod schema with `.superRefine()` for conditional signature
5. Add RUT validator util (`utils/validateRut.ts`) if not already present
6. Two API stubs following CONTROL precedent
7. Tests: field definitions → store → page workflow (TDD order)

---

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `utils/entregaFieldDefinitions.ts` | New | 12-field schema |
| `stores/entregaFormStore.ts` | New | Pinia store with auto-save |
| `pages/entrega.vue` | Modified | Currently placeholder → full form |
| `server/api/sbo9/entrega/draft.post.ts` | New | Draft save stub |
| `server/api/sbo9/entrega/submit.post.ts` | New | Submit stub |
| `utils/validateRut.ts` | New (if absent) | Chilean RUT Zod refine |
| `components/form/PhotoUpload.vue` | Possibly minor | Verify multi-file support |
| `__tests__/utils/entregaFieldDefinitions.test.ts` | New | Unit tests |
| `__tests__/stores/entregaFormStore.test.ts` | New | Store tests |
| `__tests__/flows/entrega-workflow.test.ts` | New | Integration tests |

---

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| PhotoUpload needs multi-file enhancement | Low | Verify during design; if non-trivial, defer multi-file to Phase 3 (accept single photo) |
| RUT validator missing | Low | 10-line Zod `.refine()` — trivial to add |
| Conditional signature edge cases | Low | Established `.superRefine()` pattern from INGRESO |
| PR exceeds 400 LOC | Low | Forecast ~200–280 LOC; well under budget |

---

## Rollback Plan

- If single PR exceeds 400 LOC: split into PR-1 (store + API stubs) and PR-2 (page + tests)
- If PhotoUpload multi-file needs significant rework: revert to single-file capture, open Phase 3 issue
- `pages/entrega.vue` is currently a placeholder — revert to placeholder is safe at any point

---

## Dependencies

- Phase 2B CONTROL archived ✅ (reference implementation available at `openspec/changes/archive/2026-05-04-apptallernuxt-phase2b-control/`)
- All 6 required components exist: `FormContainer`, `FormFieldText`, `FormFieldRadio`, `FormFieldCheckbox`, `FirmaPad`, `PhotoUpload`

---

## Success Criteria

- [ ] All 12 fields render correctly (5 read-only + 7 editable)
- [ ] Signature required when `clienteNoDisponible` is unchecked; skipped when checked
- [ ] RUT validation rejects malformed input, accepts `12.345.678-9` format
- [ ] Auto-save writes to `localStorage['draft:entrega:{callID}']` on every change
- [ ] Draft and submit stubs return 200
- [ ] ~35–45 tests passing (vitest)
- [ ] `npm run test` passes with no regressions
- [ ] Mobile-first layout verified at 360px, 512px, 768px
