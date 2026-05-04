# Design: Phase 2D — CIERRE Form

## Technical Approach

Apply Phase 2C patterns to the simplest form in the suite — 1 step, 2 editable fields, 0 conditional logic, 0 new components. Create `cierreFormStore.ts`, `cierreFieldDefinitions.ts`, and `pages/cierre.vue` by direct analogy to `entregaFormStore.ts` / `entregaFieldDefinitions.ts` / `pages/entrega.vue`. Remove all ENTREGA-specific complexity (RUT, signature, superRefine).

---

## Architecture Decisions

| Decision | Choice | Alternatives | Rationale |
|----------|--------|--------------|-----------|
| Store pattern | `cierreFormStore.ts` mirrors `entregaFormStore.ts` exactly | Generic shared store | Consistency; same tests shape; no abstraction needed |
| Steps | 1 step | 2 steps | No logical grouping; read-only header is display-only |
| Validation | `.refine(val => val === true)` on checkbox | Runtime `if` in submit handler | Business rule in schema; consistent with spec R3 |
| FechaHoraCierre | Generated in `onMounted` via `new Date().toISOString()` | Server timestamp | No network round-trip needed; cosmetic display only |
| Cross-store data | Read from `ingresoFormStore`, `controlFormStore`, `entregaFormStore` directly | Route params only | Stores already mounted in workflow; params as fallback if direct import fails |
| Draft key | `draft:cierre:${callID}` | Generic `draft:cierre` | Phase 2A/2B pattern; prevents collision across callIDs |
| confirmacionCierre persistence | Persist to localStorage draft | Skip checkbox state | Simple boolean; safe to persist; restores UX on accidental refresh |
| PDF generation | NOT in Phase 2D | Phase 2D delivery | Scope boundary; deferred to Phase 3 or dedicated task |
| Submit success navigation | 2 buttons (Nueva Solicitud + Dashboard) | Auto-redirect | User chooses next action; no forced redirect |

---

## Data Flow

```
onMounted
  → read callID from ingresoFormStore or route.params.callID
  → read custmrName, Vehiculo, U_PATENTE from ingresoFormStore (fallback: route params)
  → read EstadoVidrio from entregaFormStore.formData.inputVidrio01 (display label, fallback: route params)
  → read Tecnico from controlFormStore.formData.tecnico (fallback: route params)
  → FechaHoraCierre = new Date().toISOString()
  → check localStorage['draft:cierre:{callID}']
    → if found: restore NotasCierre, confirmacionCierre → store.setField(key, value)
    → if not found: leave NotasCierre='', confirmacionCierre=false
  → hydrate store.formData with all 9 fields

Field change (user types NotasCierre)
  → store.setField('NotasCierre', value)
  → useAutoSave debounce(2s)
  → POST /api/sbo9/cierre/draft { ...formData }
  → localStorage['draft:cierre:{callID}'] = JSON.stringify({ NotasCierre, confirmacionCierre })
  → show draftTimestamp

Submit (user clicks "Cerrar Solicitud")
  → store.validateStep(0, cierreSchema, form)
  → if invalid: inline error on confirmacionCierre (only possible failure)
  → if valid: POST /api/sbo9/cierre/submit { ...formData }
    → success { success: true, cierreId }: isSubmitted=true → show confirmation banner + nav buttons
    → error { success: false, message }: show error banner, form stays mounted, retry available

Post-success: "Nueva Solicitud" → store.resetForm() → router.push('/ingreso')
Post-success: "Ir a Dashboard" → router.push('/')
```

---

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `utils/cierreFieldDefinitions.ts` | Create | `FieldDefinition[]` metadata + `cierreSchema` (Zod) |
| `stores/cierreFormStore.ts` | Create | Pinia store, mirrors `entregaFormStore.ts` |
| `pages/cierre.vue` | Modify | Replace placeholder stub with full 1-step form |
| `server/api/sbo9/cierre/draft.post.ts` | Create | Auto-save stub (mock success) |
| `server/api/sbo9/cierre/submit.post.ts` | Create | Submit stub (mock success + cierreId) |
| `__tests__/utils/cierreFieldDefinitions.test.ts` | Create | Schema unit tests (~20–30 LOC) |
| `__tests__/stores/cierreFormStore.test.ts` | Create | Store unit tests (~70–90 LOC) |
| `__tests__/pages/cierre.test.ts` | Create | Page integration tests (~70–90 LOC) |
| `__tests__/flows/cierre-workflow.test.ts` | Create | Workflow tests (~50–60 LOC) |

**No existing component files are modified.** Only `pages/cierre.vue` (currently a placeholder stub) is replaced.

---

## Interfaces / Contracts

```typescript
// stores/cierreFormStore.ts
export interface CierreForm {
  // Read-only (pre-populated on mount)
  callID:           string
  custmrName:       string
  Vehiculo:         string
  U_PATENTE:        string
  FechaHoraCierre:  string   // ISO timestamp, generated onMounted
  EstadoVidrio:     string   // display label from entregaFormStore
  Tecnico:          string   // from controlFormStore

  // Editable
  NotasCierre:          string   // optional, max 500 chars
  confirmacionCierre:   boolean  // required true to submit
}

// Draft payload (all fields safe for localStorage)
type CierreDraft = Pick<CierreForm, 'NotasCierre' | 'confirmacionCierre'>

// server/api/sbo9/cierre/draft.post.ts
interface DraftResponse  { success: true; timestamp: string }

// server/api/sbo9/cierre/submit.post.ts
interface SubmitResponse { success: true; cierreId: string }
                        | { success: false; message: string }
```

---

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit — Schema | `cierreSchema` valid/invalid; `confirmacionCierre` refine; `NotasCierre` max 500 | Vitest, no mount |
| Unit — Store | `setField`, `resetForm`, `validateStep`, draft load/save, isSubmitted flag | Vitest, no mount |
| Integration — Page | Draft restore from localStorage (S2); no draft = empty fields (S3) | `@vue/test-utils` + localStorage mock |
| Integration — Page | Checkbox unchecked → button disabled (S5, S6, S8) | Mount + simulate checkbox |
| Integration — Page | Submit success → banner + nav buttons (S7); retry on error (S9) | Mock `$fetch` |
| Integration — Page | "Nueva Solicitud" triggers `resetForm` + navigate `/ingreso` (S10) | Assert router call |
| Workflow — E2E | Full flow: mount → fill notes → check box → submit → confirm | Mount full component tree |

**Target**: 25–30 tests. `useAutoSave` and `useFormValidation` NOT re-tested (covered in Phase 2A/2B).

---

## Migration / Rollout

No migration required. All changes are additive (new files + one placeholder replacement). Rollback = delete the 9 new files.

**PR delivery**: Single PR — ~160–200 LOC forecast, well under 400-line budget.

---

## Open Questions

- None. Cross-store data sources confirmed by spec R6. No conditional logic. No binary data to handle.

---

**Date**: 2026-05-04  
**Status**: ✅ Ready for sdd-tasks
