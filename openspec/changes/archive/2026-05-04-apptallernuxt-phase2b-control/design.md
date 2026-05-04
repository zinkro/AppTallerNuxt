# Design: Phase 2B — CONTROL QA Form

## Technical Approach

Apply the established Phase 2A patterns to a simpler, 2-step form. No new components, no architectural decisions — the approach is: create `controlFormStore.ts` and `controlFieldDefinitions.ts` mirroring their INGRESO counterparts, then wire `pages/control.vue` using existing `FormContainer`, `FormFieldText`, `FormFieldRadio`, and `PhotoUpload` without modification.

---

## Architecture Decisions

| Decision | Choice | Alternatives | Rationale |
|----------|--------|--------------|-----------|
| Store pattern | `controlFormStore.ts` mirrors `ingresoFormStore.ts` exactly | Shared generic store | Same shape = same tests, same mental model; no abstraction needed for 2 forms |
| QA checks rendering | Inline `<FormFieldRadio>` × 10 in template | `QACheckItem.vue` wrapper | 10 fields is not enough to justify a wrapper; Phase 2A handled 39 inline |
| Field definitions | `FieldDefinition[]` same interface as `ingresoFieldDefinitions.ts` | Inline type per file | Single source of truth for validation + template rendering |
| Step 1 schema | All fields `z.string()` (no `.optional()`) | `.optional()` | Read-only fields are pre-populated on mount; they will always be strings, never undefined |
| Step 2 file validation | `z.instanceof(File)` for `FotoTablero` | `z.any()` | Aligns with `minFiles=1` prop; runtime type safety over `z.any()` |
| Draft key | `draft:control:${callID}` | Generic `draft:control` | Prevents collision across multiple `callID` sessions (same pattern as INGRESO uses `draft:ingreso:${callID}`) |

---

## Data Flow

```
onMounted
  → read localStorage['draft:control:{callID}']
  → if found: store.setField(key, value) for each field
  → if not found: GET /api/sbo9/documents?callID={callID} → setField(...)
  → currentStep = 0

Field change (user)
  → store.setField(path, value)
  → useAutoSave debounce(2s)
  → POST /api/sbo9/control/draft (FormData)
  → localStorage['draft:control:{callID}'] = JSON.stringify(form)
  → show draftTimestamp

Step navigation (Next)
  → useFormValidation.validateStep(currentStep, stepSchemas[currentStep], form)
  → if valid: store.currentStep++
  → if invalid: store.stepErrors[currentStep] = true → inline errors

Submit
  → validateStep(1, step2Schema, form)
  → if valid: POST /api/sbo9/control/submit (multipart FormData)
  → success { success: true }: navigateTo('/entrega')
  → error { error: string }: show inline error on Step 2
```

---

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `stores/controlFormStore.ts` | Create | Pinia store, same shape as `ingresoFormStore.ts` |
| `utils/controlFieldDefinitions.ts` | Create | `FieldDefinition[]` metadata + zod schemas (step1/step2/full) |
| `pages/control.vue` | Modify | Replace 12-line stub with full 2-step form implementation |
| `server/api/sbo9/control/draft.post.ts` | Create | Auto-save stub, mirrors `ingreso/draft.post.ts` |
| `server/api/sbo9/control/submit.post.ts` | Create | Submit stub, mirrors `ingreso/submit.post.ts` |
| `__tests__/stores/controlFormStore.test.ts` | Create | Store unit tests (~120–140 LOC) |
| `__tests__/pages/control.test.ts` | Create | Page integration tests (~80–100 LOC) |
| `__tests__/flows/control-workflow.test.ts` | Create | E2E workflow tests (~60–80 LOC) |

**No existing files are modified except `pages/control.vue` (currently a 12-line stub).**

---

## Interfaces / Contracts

```typescript
// stores/controlFormStore.ts
export interface ControlForm {
  // Step 1 — Identificación (read-only)
  callID: string
  custmrName: string
  Vehiculo: string
  U_PATENTE: string
  TipoServicio: string
  U_TIPOVIDRIO: string
  Aseguradora: string
  // Step 2 — QA Checks
  inputControl01: 'check' | 'ninguno' | null
  inputControl02: 'check' | 'ninguno' | null
  inputControl03: 'check' | 'ninguno' | null
  inputControl04: 'check' | 'ninguno' | null
  inputControl05: 'check' | 'ninguno' | null
  inputControl06: 'check' | 'ninguno' | null
  inputControl07: 'check' | 'ninguno' | null
  inputControl08: 'check' | 'ninguno' | null
  inputControl09: 'check' | 'ninguno' | null
  inputControl10: 'si' | 'n-a' | 'no' | null  // ADAS
  FotoTablero: File | null
}

// utils/controlFieldDefinitions.ts
// Re-uses existing FieldDefinition interface from ingresoFieldDefinitions.ts
// step: 1 | 2  (not 1..5)

// step1Schema — all z.string() (read-only, always populated)
// step2Schema — z.enum([...]) for each check, z.instanceof(File) for photo
// controlFormSchema — step1Schema.merge(step2Schema)
// stepSchemas: Record<number, z.ZodTypeAny> = { 1: step1Schema, 2: step2Schema }

// server/api/sbo9/control/draft.post.ts
interface DraftResponse { draftId: string; timestamp: string }

// server/api/sbo9/control/submit.post.ts
interface SubmitResponse { success: true; controlId: string }
                        | { error: string }
```

---

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit — Store | `setField`, `resetForm`, `canProceedToStep`, `stepErrors` mutation | Vitest, no mount |
| Unit — Store | `autoSaveError`, `draftTimestamp` state transitions | Vitest |
| Integration — Page | Draft load from localStorage on mount | `@vue/test-utils` mount + localStorage mock |
| Integration — Page | Draft load fallback to API when no localStorage | `@vue/test-utils` + fetch mock |
| Integration — Page | Step navigation (Next gated by validation) | Mount + simulate Next click |
| Integration — Page | Submit success → redirect to `/entrega` | Mock `$fetch`, assert `navigateTo` called |
| Integration — Page | Submit error → inline message, no redirect | Mock `$fetch` rejection |
| E2E — Workflow | Full flow: mount → fill fields → submit → redirect | Mount full component tree |

**Target**: 20–25 tests. Composable tests (`useFormValidation`, `useAutoSave`) are already covered in Phase 2A and are NOT re-tested here.

---

## Migration / Rollout

No migration required. Both PRs are additive (new files + one stub replacement). Rollback = delete the 8 new files listed in File Changes.

**PR delivery**:
- **PR 1** (foundation): `controlFormStore.ts` + `controlFieldDefinitions.ts` + API stubs + store tests
- **PR 2** (page): `pages/control.vue` + page/workflow tests

---

## Open Questions

- [ ] Should `TipoServicio` and `U_TIPOVIDRIO` be combined into a single `FieldDefinition` entry (one display field) or kept as two separate store keys? Spec shows them as one label but two API keys. **Decision affects Step 2 submit payload shape.** (Recommendation: store as two keys, render as single combined read-only label — same as INGRESO pattern for composite fields)

---

**Date**: 2026-05-04  
**Status**: ✅ Ready for sdd-tasks
