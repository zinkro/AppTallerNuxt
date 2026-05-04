# Exploration: Phase 2D — CIERRE Closure Form

**Change**: apptallernuxt-phase2d-cierre | **Date**: 2026-05-04

---

## Key Finding: No Legacy Source Exists

**Critical discovery**: There is **no CIERRE controller or view** in either `appTallerV2` or `appTaller` legacy codebases.

- `appTallerV2/application/controllers/`: Ingreso, Control, Entrega, SboProxy, App, ErrorPage — **no Cierre**
- `appTaller/application/controllers/`: same set — **no Cierre**
- Legacy workflow ends at ENTREGA (delivery receipt) — the "closure" concept does not exist in the PHP codebase

**CIERRE is a NEW form, not a migration.** It is a final closure/confirmation screen that the AppTallerNuxt redesign adds to formally close the service order.

---

## Evidence: ENTREGA Already Redirects to /cierre

In the current `pages/entrega.vue` (line 211):

```ts
// Success: redirect to /cierre
setTimeout(() => router.push('/cierre'), 2000)
```

This confirms CIERRE was intentionally designed as the next step after ENTREGA. The redirect was already wired — the page just doesn't exist yet.

---

## What CIERRE Should Be

Since there's no legacy form to migrate, CIERRE must be designed from the business requirements:

**Business purpose**: After ENTREGA is submitted, a closure screen should:
1. Confirm the service order is officially closed
2. Display a summary of the completed work
3. Provide a "final record" — possibly with PDF download or email confirmation link
4. Redirect the technician to the dashboard/home for the next job

---

## Field Analysis (Estimated 6–9 fields)

CIERRE is fundamentally a **confirmation/summary screen** — most fields are READ-ONLY displays from the completed workflow. Very few (0–2) editable fields expected.

| Field | Source | Type | Editable |
|-------|--------|------|---------|
| callID | INGRESO SAP data | display | No |
| custmrName | INGRESO SAP data | display | No |
| U_PATENTE / Vehiculo | INGRESO SAP data | display | No |
| Tecnico / Asistente | CONTROL data | display | No |
| EstadoVidrio (inputVidrio01) | ENTREGA data | display (resolved label) | No |
| FechaHoraCierre | auto-generated | display | No |
| NotasCierre | technician notes | textarea (optional) | **Yes** |
| confirmacionCierre | confirmation toggle | checkbox | **Yes** |

**Estimated total: 8 fields — 6 read-only + 2 editable (notes + confirm)**

---

## Step Structure

**1 step, no wizard.** CIERRE is a terminal screen:
- Summary header (read-only: job details)
- Optional notes textarea
- Confirmation checkbox (required to enable submit)
- "Cerrar Orden" button → success → redirect to `/` (dashboard/home)

This is SIMPLER than ENTREGA (no signature, no photos, no file upload, no format validation).

---

## Data Flow

CIERRE receives data from the **completed workflow**:
- INGRESO: callID, custmrName, Vehiculo, U_PATENTE (SAP identifiers)
- CONTROL: Tecnico, _Asistant, QA result summary
- ENTREGA: inputVidrio01, NombreRecepcion (who received the vehicle)

**Source mechanism**: Pinia store or URL params (same pattern as previous phases).
Likely `cierreFormStore.ts` with a `loadFromContext()` action that pulls from other stores or a shared context.

**No new SAP API calls** needed — all data is already available in the completed forms.

---

## Validation Complexity

| Aspect | INGRESO | CONTROL | ENTREGA | CIERRE (forecast) |
|--------|---------|---------|---------|-------------------|
| Required fields | 15+ | 10 | 4 | **1** (confirmación) |
| Conditional logic | Multiple | None | 1 (firma) | **None** |
| Format validation | Many (RUT, email) | None | 2 (RUT, email) | **None** |
| File upload | Yes | Yes | Yes | **No** |
| Signature | Yes | No | Yes (conditional) | **No** |

**Validation complexity: MINIMAL** — just a single required checkbox. Simplest validation of all 4 phases.

---

## Component Reuse Strategy

All needed components already exist:

| Component | INGRESO | CONTROL | ENTREGA | CIERRE usage | New? |
|-----------|---------|---------|---------|--------------|------|
| `FormContainer.vue` | ✅ | ✅ | ✅ | ✅ wrapper | No |
| `FormFieldText.vue` | ✅ | ✅ | ✅ | ✅ read-only summary + notes | No |
| `FormFieldCheckbox.vue` | ✅ | ❌ | ✅ | ✅ confirmacionCierre | No |
| `FormFieldRadio.vue` | ✅ | ✅ | ✅ | ❌ not needed | N/A |
| `FirmaPad.vue` | ✅ | ❌ | ✅ | ❌ not needed | N/A |
| `PhotoUpload.vue` | ✅ | ✅ | ✅ | ❌ not needed | N/A |

**Component reuse: 3/3 needed — 100% reuse. Zero new components.**

This is the SIMPLEST component profile of all phases (even less than ENTREGA).

---

## API Design

Following established pattern:
- `server/api/sbo9/cierre/draft.post.ts` — auto-save stub
- `server/api/sbo9/cierre/submit.post.ts` — closure submission stub

No real SAP integration needed for Phase 2D. Submit marks the job as closed (stub response = success).

---

## Risk Assessment

| Risk | Severity | Notes |
|------|----------|-------|
| No legacy source | LOW | Means freedom to design correctly — no compatibility constraints |
| Data dependencies from prior stores | LOW | Standard Pinia pattern already established |
| confirmacionCierre validation | NONE | Simple required boolean |
| Redirect after submit | NONE | Already done in ENTREGA; redirect to `/` |
| New page doesn't exist yet | LOW | `pages.test.ts` doesn't reference cierre — need to add stub test |
| Scope creep (PDF generation) | MEDIUM | Legacy Entrega_ctrll.php generates PDFs — CIERRE might need this eventually. Keep out of scope for Phase 2D stub |

**Overall risk: LOW** — lowest of all phases. CIERRE is a confirmation screen with minimal interactive logic.

---

## Comparison to All Phases

| Metric | INGRESO | CONTROL | ENTREGA | CIERRE (forecast) |
|--------|---------|---------|---------|-------------------|
| Total fields | 39 | 18 | 12 | **~8** |
| Editable fields | ~24 | ~10 | 7 | **~2** |
| Steps | 5 | 2 | 1 | **1** |
| New components | 2 | 0 | 0 | **0** |
| Tests added | 294 | 60 | 75 | **~30–40** |
| PRs needed | 5 | 2 | 1 | **1** |
| Complexity | High | Medium | Low | **Very Low** |
| Has legacy source | ✅ | ✅ | ✅ | **❌ (new)** |

---

## Affected Files (forecast)

```
utils/cierreFieldDefinitions.ts             — NEW (mirrors entregaFieldDefinitions, simpler)
stores/cierreFormStore.ts                   — NEW (mirrors entregaFormStore, read-only fields + 2 editable)
server/api/sbo9/cierre/draft.post.ts        — NEW stub
server/api/sbo9/cierre/submit.post.ts       — NEW stub
pages/cierre.vue                            — NEW (currently missing — entrega.vue redirects here)
__tests__/utils/cierreFieldDefinitions.test.ts   — NEW
__tests__/stores/cierreFormStore.test.ts         — NEW
server/api/__tests__/cierre-api.test.ts          — NEW
__tests__/pages/cierre.test.ts                   — NEW
__tests__/flows/cierre-workflow.test.ts          — NEW
__tests__/pages.test.ts                          — MODIFY (add cierre.vue existence test)
```

**LOC estimate**: ~120–180 implementation + ~350–450 tests = **well under 400 LOC threshold** → single PR.

---

## Design Recommendations

1. **1 step, no wizard** — pure confirmation screen
2. **~8 fields total** — 6 read-only summary + 1 notes textarea (optional) + 1 confirmation checkbox (required)
3. **100% component reuse** — FormContainer + FormFieldText + FormFieldCheckbox only
4. **Single PR** — LOC forecast ~500–600 total (impl + tests), below 400 LOC impl threshold
5. **No PDF generation** in scope — defer to future phase or integration task
6. **Redirect after submit**: `/cierre` → success → `router.push('/')` (dashboard)
7. **pages.test.ts needs update** — add `cierre.vue` to both existence and content checks

---

## Ready for Proposal: YES

CIERRE is fully understood, designed from scratch (no legacy constraints), and follows all established patterns. Zero unknowns. Ready to move to proposal phase.
