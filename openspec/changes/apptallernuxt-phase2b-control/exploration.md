# Exploration: Phase 2B — CONTROL Form

**Change**: `apptallernuxt-phase2b-control`  
**Date**: 2026-05-04  
**Mode**: Hybrid (openspec + engram)  
**Phase**: Explore  

---

## Current State

Phase 2A (INGRESO Form) is archived and passing. The project now has:
- **8 reusable form components**: `FormContainer`, `FormFieldText`, `FormFieldCheckbox`, `FormFieldRadio`, `FormFieldRange`, `DiagramPad`, `FirmaPad`, `PhotoUpload`
- **3 composables**: `useFormValidation`, `useDrawingCanvas`, `useAutoSave`
- **1 Pinia store pattern**: `ingresoFormStore.ts` (template for CONTROL)
- **2 API stub patterns**: `ingreso/submit.post.ts`, `ingreso/draft.post.ts`
- **`pages/control.vue`** — empty stub (12 lines, "Phase 2: Form implementation" placeholder)

The source system (appTallerV2) was fully analyzed in Phase 2A exploration. CONTROL form fields are documented and confirmed.

---

## CONTROL Form Field Breakdown

### Section 1 — Identificación del Vehículo (6 read-only fields)

| # | Label | API Key | Type | Required | Notes |
|---|-------|---------|------|----------|-------|
| 1 | callID | callID | text | — | Service call ID, R/O |
| 2 | Cliente | custmrName | text | — | Customer name, R/O, PII |
| 3 | Vehículo | Vehiculo | text | — | Vehicle description, R/O |
| 4 | Patente | U_PATENTE | text | — | License plate, R/O |
| 5 | Servicio | TipoServicio + U_TIPOVIDRIO | text | — | Combined service + glass type, R/O |
| 6 | Aseguradora | Aseguradora | text | — | Insurance company, R/O |

All 6 fields are **read-only** — populated from SAP via the same `callID` lookup pattern as INGRESO.

### Section 2 — Control QA (10 QA checks + 1 photo)

| # | Label | API Key | Type | Required | Options | Default |
|---|-------|---------|------|----------|---------|---------|
| 7 | Daños u óxido | inputControl01 | radio | ✅ | check / ninguno | ninguno |
| 8 | Tipo de vidrio y color OK | inputControl02 | radio | ✅ | check / ninguno | ninguno |
| 9 | Vidrio no rayado ni dañado | inputControl03 | radio | ✅ | check / ninguno | ninguno |
| 10 | Limpiaparabrisas posición OK | inputControl04 | radio | ✅ | check / ninguno | ninguno |
| 11 | Tapicería en buenas condiciones | inputControl05 | radio | ✅ | check / ninguno | ninguno |
| 12 | Vehículo aspirado y vidrios limpios | inputControl06 | radio | ✅ | check / ninguno | ninguno |
| 13 | Tableros en buenas condiciones | inputControl07 | radio | ✅ | check / ninguno | ninguno |
| 14 | Sensores funcionando | inputControl08 | radio | ✅ | check / ninguno | ninguno |
| 15 | Tarjeta roja colgada | inputControl09 | radio | ✅ | check / ninguno | ninguno |
| 16 | Calibración ADAS | inputControl10 | radio | ✅ | si / n-a / no | n-a |
| 17 | Foto Tablero | FotoTablero | file (camera) | ✅ | image/* | — |

**Key difference**: `inputControl10` (ADAS) has 3 options (`si / n-a / no`) vs the other 9 which are binary (`check / ninguno`). This reuses `FormFieldRadio` with different option sets.

---

## Field Count Summary

| Form | Editable | Read-only | Canvas | Photo | Total |
|------|----------|-----------|--------|-------|-------|
| INGRESO | 26 | 13 | 3 | N (multiple) | 39 + 3 canvas |
| **CONTROL** | **11** | **6** | **0** | **1** | **17** |
| ENTREGA | 7 | 8 | 1 | N | 15 + 1 canvas |

CONTROL is the **simplest form** — no diagrams, no signatures, no multi-step complexity.

---

## Structure Comparison: CONTROL vs INGRESO

| Aspect | INGRESO | CONTROL |
|--------|---------|---------|
| Steps | 5 | 2 |
| Total fields | 39 + 3 canvas | 17 |
| Canvas (DiagramPad) | 2 | 0 |
| Canvas (FirmaPad) | 1 | 0 |
| Photo uploads | Multiple | 1 |
| Tri-state radio | 15 (si/ninguno/no) | 1 (si/n-a/no) |
| Binary radio | 1 | 9 (check/ninguno) |
| Checkbox | 2 | 0 |
| Range slider | 1 | 0 |
| ContentEditable | 1 | 0 |
| Email | 1 | 0 |
| New component needed | — | `QACheckItem.vue` (optional wrapper) |

**Step structure (2 steps)**:
- **Step 1**: Identificación (6 R/O fields)
- **Step 2**: Control QA (10 radios + 1 photo)

The `FormContainer` supports any N of steps — passing `steps: [{title: 'Identificación'}, {title: 'Control QA'}]` is all that's needed.

---

## Phase 2A Reusable Assets → CONTROL Mapping

| Phase 2A Asset | Reused in CONTROL? | Usage |
|---|---|---|
| `FormContainer.vue` | ✅ Direct reuse | 2-step stepper with same API |
| `FormFieldText.vue` | ✅ Direct reuse | 6 read-only identification fields (readonly prop) |
| `FormFieldRadio.vue` | ✅ Direct reuse | 9× binary (check/ninguno) + 1× tri (si/n-a/no) |
| `FormFieldCheckbox.vue` | ❌ Not needed | No checkboxes in CONTROL |
| `FormFieldRange.vue` | ❌ Not needed | No range fields in CONTROL |
| `DiagramPad.vue` | ❌ Not needed | No diagrams in CONTROL |
| `FirmaPad.vue` | ❌ Not needed | No signatures in CONTROL |
| `PhotoUpload.vue` | ✅ Direct reuse | 1 photo (FotoTablero) |
| `useFormValidation.ts` | ✅ Direct reuse | Same step schema resolver pattern |
| `useDrawingCanvas.ts` | ❌ Not needed | No canvas in CONTROL |
| `useAutoSave.ts` | ✅ Direct reuse | Draft persistence to localStorage |
| `ingresoFormStore.ts` | ✅ Template | `controlFormStore.ts` follows same pattern |
| `utils/ingresoFieldDefinitions.ts` | ✅ Template | `utils/controlFieldDefinitions.ts` |
| `server/api/sbo9/ingreso/` | ✅ Template | `server/api/sbo9/control/` same stub pattern |

**5 of 8 components reused** directly. 0 new components required (QACheckItem is optional — `FormFieldRadio` handles it).

---

## New Assets Required (Phase 2B)

| Asset | Type | LOC Estimate | Notes |
|-------|------|-------------|-------|
| `stores/controlFormStore.ts` | New | ~130–150 | Same shape as ingresoFormStore, smaller |
| `utils/controlFieldDefinitions.ts` | New | ~80–100 | Zod schema, field metadata |
| `pages/control.vue` | Modify | ~100–130 | Wire FormContainer, 2 steps |
| `server/api/sbo9/control/submit.post.ts` | New | ~25–30 | Stub following ingreso pattern |
| `server/api/sbo9/control/draft.post.ts` | New | ~20–25 | Stub following ingreso pattern |
| `__tests__/stores/controlFormStore.test.ts` | New | ~120–140 | Store unit tests |
| `__tests__/pages/control.test.ts` | New | ~80–100 | Page integration tests |
| `__tests__/flows/control-workflow.test.ts` | New | ~60–80 | E2E workflow tests |

**Total estimated LOC**: ~615–755 (well within a single PR budget if split by concern)

---

## Effort & Complexity Estimate

| Area | Effort | Complexity | Notes |
|------|--------|-----------|-------|
| Store (`controlFormStore.ts`) | 3–4h | Low | Simpler than INGRESO (no canvas, fewer fields) |
| Field definitions + Zod schema | 2–3h | Low | Reuse INGRESO schema patterns |
| `pages/control.vue` | 3–4h | Low | 2 steps vs 5; all reusable components |
| API stubs (2 endpoints) | 1–2h | Low | Copy/adapt from ingreso pattern |
| Tests (store + page + workflow) | 4–5h | Low-Med | ~20–25 tests total |
| **Total** | **13–18h** | **Low** | Approx 2–3 days |

**Test forecast**: 20–25 new tests (bringing total from 294 to ~314–319)

**PR strategy**: 2 chained PRs is safe:
- **PR 1**: Store + Field Definitions + API stubs + store tests
- **PR 2**: `pages/control.vue` + page/workflow tests

---

## Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|-----------|
| `FormFieldRadio` handles `check/ninguno` semantics | Low | Test prop variants in existing component |
| ADAS field (3-state `si/n-a/no`) different from binary checks | Low | `FormFieldRadio` accepts arbitrary options array |
| `PhotoUpload` validation (exactly 1 required) | Low | `minFiles: 1, maxFiles: 1` prop, already supported |
| `FormContainer` with 2 steps (vs 5 in INGRESO) | Low | Props-driven, any N of steps works |
| `callID` lookup pattern (same as INGRESO) | Low | Same API route `/api/sbo9/documents` already exists |
| Auto-save draft key collision with INGRESO | Low | Use `draft:control:${callID}` as key |

**No high-severity risks**. This is a "apply the pattern" phase — all risky pieces were solved in 2A.

---

## Scope Definition

### In Scope (Phase 2B)
- `pages/control.vue` — full CONTROL form (2 steps, 17 fields)
- `stores/controlFormStore.ts` — Pinia store (form data, draft, validation state, submission)
- `utils/controlFieldDefinitions.ts` — Zod schema + field metadata
- `server/api/sbo9/control/submit.post.ts` — stub endpoint
- `server/api/sbo9/control/draft.post.ts` — stub endpoint
- Tests: store unit + page integration + workflow integration (~20–25 tests)

### Out of Scope (defer)
- Real sbo9dataapi integration (stub only in Phase 2B)
- PDF generation (Phase 3)
- Auth JWT integration (Phase 3)
- ENTREGA form (Phase 2C)
- `QACheckItem.vue` dedicated component (not needed; `FormFieldRadio` covers it)

---

## Affected Areas

- `pages/control.vue` — Replace stub with full implementation
- `stores/controlFormStore.ts` — New Pinia store
- `utils/controlFieldDefinitions.ts` — New field metadata + Zod schemas
- `server/api/sbo9/control/` — 2 new stub endpoints
- `__tests__/stores/controlFormStore.test.ts` — New store tests
- `__tests__/pages/control.test.ts` — New page tests
- `__tests__/flows/control-workflow.test.ts` — New workflow tests

All Phase 2A components and composables are **read-only** in Phase 2B (direct reuse, no modification).

---

## Approaches

### Approach 1: Inline composition (no new components)
Use existing `FormFieldRadio` directly in `control.vue` for all QA items.
- **Pros**: Zero new components, zero learning curve, fast
- **Cons**: `control.vue` template is slightly verbose (10 radio fields inline)
- **Effort**: Low
- **Recommended**: ✅ Yes

### Approach 2: QACheckItem.vue wrapper
Create a thin `QACheckItem.vue` wrapper around `FormFieldRadio` for the 9 binary checks.
- **Pros**: Semantically cleaner, DRY for binary items
- **Cons**: Adds a new component; marginal benefit for 9 uses
- **Effort**: Low-Medium
- **Recommended**: ❌ Not for Phase 2B (defer to 2C if pattern proves needed)

---

## Recommendation

**Approach 1** — inline composition using all reusable Phase 2A components.

CONTROL is an "apply the pattern" phase. The architecture decisions (store shape, validation with Zod, FormContainer stepper, PhotoUpload, useAutoSave) were made in 2A. Phase 2B is about delivering working software by applying that established foundation to a simpler form.

**Structure**:
1. `controlFieldDefinitions.ts` — defines the 10 QA check fields + Zod schema (single source of truth)
2. `controlFormStore.ts` — same interface as `ingresoFormStore` (setField, resetForm, stepErrors)
3. `control.vue` — `FormContainer` with 2 steps; maps field definitions to components via v-for

---

## Ready for Proposal

**Yes** — ready to proceed immediately to proposal phase.

**Proposal should confirm**:
1. 2-step structure (Identificación → Control QA) — no reason to use 5 steps
2. `FormFieldRadio` for all QA checks (no new QACheckItem component)
3. 2-PR delivery strategy (store/API → page/tests)
4. Stub endpoints only (no real sbo9 integration in Phase 2B)

---

## References

- **Source**: `appTallerV2/application/views/controlVisual/formularioControl_view.php` (referenced; folder not mounted in this session)
- **Phase 2A exploration**: `openspec/changes/apptallernuxt-phase2-forms/exploration.md`
- **Phase 2A archived design**: `openspec/changes/archive/2026-05-03-apptallernuxt-phase2a-ingreso/design.md`
- **INGRESO store template**: `stores/ingresoFormStore.ts`
- **FormContainer**: `components/form/FormContainer.vue`
