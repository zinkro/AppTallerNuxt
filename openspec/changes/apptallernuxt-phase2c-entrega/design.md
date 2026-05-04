# Design: Phase 2C — ENTREGA Form

## Technical Approach

Apply Phase 2B patterns to a simpler, 1-step form with one new element: conditional signature via Zod `.superRefine()`. No new components. Create `entregaFormStore.ts`, `entregaFieldDefinitions.ts` (including `validateRut`), and `pages/entrega.vue` using existing components without modification.

---

## Architecture Decisions

| Decision | Choice | Alternatives | Rationale |
|----------|--------|--------------|-----------|
| Store pattern | `entregaFormStore.ts` mirrors `controlFormStore.ts` exactly | Generic shared store | Same shape = same tests; no abstraction needed for 3 forms |
| Steps | 1 step (no wizard) | 2 steps (header + form) | No logical grouping requires a second step; read-only header is collapsible |
| RUT validator | `validateRut()` in `entregaFieldDefinitions.ts` (~12 lines) | Third-party lib | Avoid dep for a ~12-line regex; well-known Chilean RUT format |
| Conditional signature | `.superRefine()` on entregaSchema | Runtime `if` in submit handler | Keeps business rule in schema, not UI; consistent with spec |
| canvasFirma type | `z.instanceof(HTMLCanvasElement).optional()` | `z.string()` (base64) | Matches FirmaPad component output; base64 conversion at submit time |
| Draft persistence | Text fields only; canvasFirma + FotoEntrega excluded | Persist everything | Binary data in localStorage is unreliable; deferred to Phase 3 |
| Draft key | `draft:entrega:${callID}` | Generic `draft:entrega` | Prevents collision across multiple callID sessions (Phase 2A/2B pattern) |

---

## Data Flow

```
onMounted
  → read localStorage['draft:entrega:{callID}']
  → if found: store.setField(key, value) for each persisted field
  → if not found: load read-only fields from route params or session store
  → canvasFirma = null, FotoEntrega = []

Field change (user)
  → store.setField(fieldName, value)
  → useAutoSave debounce(2s)
  → POST /api/sbo9/entrega/draft (text fields only)
  → localStorage['draft:entrega:{callID}'] = JSON.stringify(textFields)
  → show draftTimestamp

Submit
  → store.validateStep(0, entregaSchema, form)
  → if invalid: inline errors (incl. superRefine path: canvasFirma)
  → if valid: POST /api/sbo9/entrega/submit (multipart FormData, canvas as base64)
  → success { success: true }: navigateTo('/cierre')
  → error { success: false, message }: show banner, retain form
```

---

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `utils/entregaFieldDefinitions.ts` | Create | `FieldDefinition[]` metadata, `entregaSchema`, `validateRut` helper |
| `stores/entregaFormStore.ts` | Create | Pinia store, same shape as `controlFormStore.ts` |
| `pages/entrega.vue` | Modify | Replace placeholder stub with full 1-step form |
| `server/api/sbo9/entrega/draft.post.ts` | Create | Auto-save stub (mock success) |
| `server/api/sbo9/entrega/submit.post.ts` | Create | Submit stub (mock success + entregaId) |
| `__tests__/utils/entregaFieldDefinitions.test.ts` | Create | Schema unit tests, RUT validator (~30–40 LOC) |
| `__tests__/stores/entregaFormStore.test.ts` | Create | Store unit tests (~80–100 LOC) |
| `__tests__/pages/entrega.test.ts` | Create | Page integration tests (~60–80 LOC) |
| `__tests__/flows/entrega-workflow.test.ts` | Create | E2E workflow tests (~50–60 LOC) |

**No existing files are modified except `pages/entrega.vue` (currently a placeholder stub).**

---

## Interfaces / Contracts

```typescript
// stores/entregaFormStore.ts
export interface EntregaForm {
  // Read-only (pre-populated)
  callID: string
  custmrName: string
  Vehiculo: string
  U_PATENTE: string
  U_NSINIESTRO: string
  Aseguradora: string
  // Editable — required
  NombreRecepcion: string
  RutRecepcion: string
  inputVidrio01: 'co' | 'cc' | 're' | null
  // Editable — optional
  EmailRecepcion: string
  inputClienteNoDisponible01: boolean
  canvasFirma: HTMLCanvasElement | null   // NOT persisted to localStorage
  FotoEntrega: File[]                     // NOT persisted to localStorage
}

// Draft payload (text-only, localStorage-safe)
type EntregaDraft = Omit<EntregaForm, 'canvasFirma' | 'FotoEntrega'>

// server/api/sbo9/entrega/draft.post.ts
interface DraftResponse { success: true; timestamp: string }

// server/api/sbo9/entrega/submit.post.ts
interface SubmitResponse { success: true; entregaId: string }
                        | { success: false; message: string }
```

---

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit — Schema | `entregaSchema` valid/invalid cases; RUT format permutations; superRefine signature rule | Vitest, no mount |
| Unit — Store | `setField`, `resetForm`, `validateStep`, draft load/save, `autoSaveError` | Vitest, no mount |
| Integration — Page | Draft load from localStorage; API fallback on missing draft | `@vue/test-utils` + localStorage mock |
| Integration — Page | clienteNoDisponible toggles signature requirement | Mount + simulate checkbox |
| Integration — Page | Submit success → redirects to `/cierre` | Mock `$fetch`, assert `navigateTo` |
| Integration — Page | Submit error → banner shown, form intact | Mock `$fetch` rejection |
| E2E — Workflow | Full flow: mount → fill fields → sign → submit → redirect | Mount full component tree |

**Target**: 35–45 tests. `useAutoSave` and `useFormValidation` composable tests are covered in Phase 2A/2B — NOT re-tested.

---

## Migration / Rollout

No migration required. All changes are additive (new files + one placeholder replacement). Rollback = delete the 9 new files listed above.

**PR delivery**: Single PR — ~200–280 LOC forecast, well under 400-line budget threshold.

---

## Open Questions

- [ ] Does `FirmaPad` emit an `HTMLCanvasElement` ref or a base64 string directly? Confirm before implementing canvas → base64 conversion at submit time. (Recommendation: treat as HTMLCanvasElement in store; call `.toDataURL()` in submit handler — matches INGRESO pattern)

---

**Date**: 2026-05-04  
**Status**: ✅ Ready for sdd-tasks
