# Design: Phase 4 Frontend Integration

**Change**: `apptallernuxt-phase4-frontend`
**Date**: 2026-05-04
**Status**: Draft

---

## Technical Approach

Enhance the 4 existing form pages (ingreso, control, entrega, cierre) and add a dashboard page by layering 5 composables above the existing Pinia stores. No store internals change. Composables are the coordination layer; stores remain the data layer. All new behavior is gated behind feature flags.

---

## Architecture: Component Hierarchy

```
pages/
  ingreso.vue ─── useFormValidation + useFormSequencing + useToastNotifier + useMultiUser
  control.vue ─── useFormValidation + useFormSequencing + useCrossFormPrefill + useToastNotifier + useMultiUser
  entrega.vue ─── same as control.vue
  cierre.vue  ─── same as control.vue
  dashboard.vue── useMultiUser + useToastNotifier + useFetch('/api/sbo9/dashboard')
         ↓ (each page also uses)
  Pinia stores: ingresoFormStore, controlFormStore, entregaFormStore, cierreFormStore
         ↓
  $fetch → /api/sbo9/* (Phase 3 backend, unchanged)
```

---

## Architecture Decisions

| # | Decision | Choice | Rejected | Rationale |
|---|----------|--------|----------|-----------|
| ADR-1 | Validation logic location | Composables (`useFormValidation` + Zod schemas) | Store-internal validation / vee-validate rules | Composables are page-agnostic, independently testable, and Zod schemas can be shared with backend |
| ADR-2 | Sequencing enforcement point | Route `onMounted` guard in composable | Nuxt middleware | Middleware runs server-side; sequencing requires per-user Redis state, which composable fetches client-side via `useAsyncData` |
| ADR-3 | Prefill transport | Redis-backed backend endpoint (`/api/sbo9/{form}/prefill.get`) | Query params / localStorage | No PII in URLs, survives reload, naturally per-user-isolated (Phase 3 backend handles it) |
| ADR-4 | Feature flags | `NUXT_PUBLIC_*` env vars, read once at composable init | DB config / runtime flags | Zero complexity, safe for static hosting, instant rollback via env change |
| ADR-5 | Dashboard route | New `/dashboard` page | Sidebar widget embedded in forms | Cleaner separation; forms stay form-focused; dashboard has its own data lifecycle |

---

## State Machine: Form Sequencing

```
NOT_STARTED
    │ user submits INGRESO (200)
    ▼
INGRESO_SUBMITTED
    │ user navigates to /control
    ▼
CONTROL_DRAFT ──(submit 200)──▶ CONTROL_SUBMITTED
                                      │
                                      ▼
                               ENTREGA_DRAFT ──(submit 200)──▶ ENTREGA_SUBMITTED
                                                                      │
                                                                      ▼
                                                              CIERRE_DRAFT ──(submit 200)──▶ COMPLETE

Violation: user navigates to a LOCKED form
  ─────────▶ redirect to last submitted/current form + warning toast
```

**Redis backing**: `submitted:{form}:{userId}:{callId}` (30d TTL)  
**useFormSequencing** calls `GET /api/sbo9/sequence?userId=&callId=` on mount, returns current state enum.

---

## Cross-Form Prefill Mapping

| INGRESO field | → CONTROL | → ENTREGA | → CIERRE |
|---------------|-----------|-----------|----------|
| `cardName` (customer) | ✅ | ✅ | ✅ |
| `itemName` (vehicle model) | ✅ | ✅ | ✅ |
| `placa` (plate) | ✅ | ✅ | ✅ |
| `km` | ✅ | ✅ | — |
| `cardCode` | ✅ | ✅ | ✅ |
| `docEntry` | ✅ | ✅ | ✅ |
| `color` | ✅ | ✅ | — |
| `year` | ✅ | — | — |
| `serialNumber` | ✅ | ✅ | ✅ |
| `aceptacionNombre` | — | ✅ | ✅ |
| `firma` (signature) | ❌ never | ❌ never | ❌ never |
| `tableroFoto` (photo) | ❌ never | ❌ never | ❌ never |
| `inspeccionFotos` | ❌ never | ❌ never | ❌ never |
| `aceptacionComentario` | ❌ never | ❌ never | ❌ never |

Prefill is fetched from `GET /api/sbo9/prefill?userId=&callId=&targetForm=control` → returns flat object of mapped fields only. Exclusions are enforced server-side (Phase 3) and client-side (static `PREFILL_EXCLUSIONS` set in composable).

---

## Data Flow: Form Submission

```mermaid
sequenceDiagram
  participant U as User
  participant P as Page (ingreso.vue)
  participant FV as useFormValidation
  participant FS as useFormSequencing
  participant ST as ingresoFormStore
  participant API as /api/sbo9/ingreso/submit

  U->>P: click Submit (step 5)
  P->>FV: validateStep(4, formData, ingresoFullSchema)
  alt validation fails
    FV-->>P: false + errors map
    P->>useToastNotifier: showError("Fix errors before submitting")
    P-->>U: block, show field errors
  else validation passes
    FV-->>P: true
    P->>API: POST { ...formData, userId }
    alt API 200
      API-->>P: { success: true }
      P->>FS: markSubmitted('ingreso', userId, callId)
      P->>useToastNotifier: showSuccess("INGRESO submitted")
      P->>router: push('/control')
    else API error
      API-->>P: error
      P->>useToastNotifier: showError("Submission failed. Retry?")
      P-->>U: block, stay on page
    end
  end
```

---

## Composable Signatures

```typescript
// useFormSequencing.ts
interface SequenceState {
  current: FormStep          // 'ingreso' | 'control' | 'entrega' | 'cierre' | 'complete'
  submitted: Set<FormStep>
  locked: Set<FormStep>
}
function useFormSequencing(userId: Ref<string>, callId: Ref<string>): {
  state: Ref<SequenceState>
  canAccess: (form: FormStep) => boolean
  markSubmitted: (form: FormStep) => Promise<void>
  enforceAccess: (currentRoute: FormStep) => void  // redirects if locked
}

// useCrossFormPrefill.ts
function useCrossFormPrefill(targetForm: FormStep, userId: Ref<string>, callId: Ref<string>): {
  prefillData: Ref<Record<string, unknown>>
  isLoading: Ref<boolean>
  applyPrefill: (store: FormStore) => void  // writes to store.setField(...)
}

// useToastNotifier.ts
type ToastType = 'success' | 'error' | 'warning'
function useToastNotifier(): {
  showSuccess: (msg: string, duration?: number) => void  // default 5000ms
  showError: (msg: string) => void                        // permanent, manual dismiss
  showWarning: (msg: string, duration?: number) => void  // default 8000ms
  notifyFromError: (err: unknown) => void                 // auto-maps error type
}

// useMultiUser.ts
function useMultiUser(): {
  userId: Ref<string>   // from store/session or 'default-user'
  callId: Ref<string>   // from query param or store
  isMultiUserEnabled: boolean  // NUXT_PUBLIC_ENABLE_MULTI_USER
}
```

---

## Validation Schema Definition

```typescript
// composables/schemas/ingresoSchema.ts
import { z } from 'zod'

export const ingresoStep1Schema = z.object({
  docEntry: z.string().min(1, 'DocEntry requerido'),
  cardCode: z.string().min(1, 'Cliente requerido'),
  placa: z.string().min(6, 'Placa inválida'),
  // ... other step 1 fields
})

export const ingresoStep2Schema = z.object({
  tableroCondicion: z.number().min(1, 'Condición requerida'),
  tableroFoto: z.instanceof(File, { message: 'Foto requerida' }).nullable()
    .refine(f => f !== null, 'Foto del tablero es requerida'),
})

export const ingresoFullSchema = ingresoStep1Schema
  .merge(ingresoStep2Schema)
  // .merge(step3..4..5)
```

---

## Dashboard Data Model

```typescript
// GET /api/sbo9/dashboard → DashboardResponse
interface DashboardItem {
  callId: string
  form: FormStep
  status: 'draft' | 'submitted' | 'failed' | 'retrying'
  updatedAt: string  // ISO 8601
  pdfUrl?: string    // only when status=submitted
}

interface DashboardResponse {
  forms: DashboardItem[]
}

// UI: group by callId → show progress (N/4 forms complete)
// Actions: Resume → /form?callId= | View PDF → pdfUrl | Retry → re-POST
```

---

## Error Handling Architecture

| Error type | Source | Handling | Toast |
|------------|--------|----------|-------|
| Validation | Zod schema fail | Block step/submit | `showError` (permanent) |
| Network (B1 down) | API 5xx / timeout | Catch in page, do not lose draft | `showError` + Retry button |
| Soft (photo upload fail) | API partial 422 | Warning state on field, allow continue | `showWarning` |
| Hard (sequencing violation) | `enforceAccess()` | Redirect + block | `showWarning` on target, `showError` on wrong route |
| Unknown | uncaught | `notifyFromError` fallback | `showError("Error inesperado")` |

---

## Feature Flags

| Flag | Default | Effect when false |
|------|---------|-------------------|
| `NUXT_PUBLIC_ENABLE_FORM_SEQUENCING` | `true` | No redirects, all forms accessible |
| `NUXT_PUBLIC_ENABLE_MULTI_USER` | `true` | userId defaults to `'default-user'` |
| `NUXT_PUBLIC_ENABLE_CROSS_FORM_PREFILL` | `true` | No prefill loaded on mount |
| `NUXT_PUBLIC_ENABLE_DASHBOARD` | `true` | Route `/dashboard` returns 404 |

---

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `composables/useFormSequencing.ts` | Create | Sequence state + enforceAccess |
| `composables/useCrossFormPrefill.ts` | Create | Prefill fetch + apply to store |
| `composables/useToastNotifier.ts` | Create | Toast abstraction over VSnackbar |
| `composables/useMultiUser.ts` | Create | userId/callId extraction |
| `composables/schemas/ingresoSchema.ts` | Create | Zod per-step schemas for INGRESO |
| `composables/schemas/controlSchema.ts` | Create | Zod schemas for CONTROL |
| `composables/schemas/entregaSchema.ts` | Create | Zod schemas for ENTREGA |
| `composables/schemas/cierreSchema.ts` | Create | Zod schemas for CIERRE |
| `composables/useFormValidation.ts` | Modify | Already exists; extend with per-step schema support |
| `pages/ingreso.vue` | Modify | Add composables, validation, sequencing, toast, userId |
| `pages/control.vue` | Modify | Add composables + prefill consumer |
| `pages/entrega.vue` | Modify | Add composables + prefill consumer |
| `pages/cierre.vue` | Modify | Add composables + prefill consumer |
| `pages/dashboard.vue` | Create | New route `/dashboard` |
| `types/forms.ts` | Modify | Add FormStep, SequenceState, DashboardItem, ValidationRule |
| `tests/unit/composables/` | Create | ~60 unit tests (vitest + happy-dom) |
| `tests/integration/pages/` | Create | ~20 integration tests |
| `tests/e2e/workflow.spec.ts` | Create | 5 Playwright E2E workflows |

---

## Testing Strategy

| Layer | What | Approach |
|-------|------|----------|
| Unit | Each composable in isolation | vitest + happy-dom; mock `$fetch`; test all branches |
| Integration | Page + composable + store | `@vue/test-utils` mount; assert store state after actions |
| E2E | Full 4-form workflow | Playwright + B1 mock server; 5 scenarios from specs |

**Unit coverage targets**:
- `useFormSequencing`: state transitions × redirect × feature flag off
- `useCrossFormPrefill`: prefill applied × exclusions respected × user override preserved
- `useToastNotifier`: all error types → correct toast variant
- `useMultiUser`: session userId → fallback 'default-user'
- Zod schemas: valid data passes × each required field fails gracefully

---

## Mobile Responsiveness

- Vuetify grid: `<v-col cols="12" md="6">` for 2-column layout on md+
- VStepper: `direction="vertical"` on xs/sm (`:direction="smAndDown ? 'vertical' : 'horizontal'"`)
- Dashboard VTable: `overflow-x: auto` wrapper on sm-
- VSnackbar toast: `location="bottom right"` with `max-width: 320px`

---

## No-Go Areas

- No auth/JWT in Phase 4 (Phase 5)
- No backend changes — Phase 3 APIs are frozen
- No re-submission after COMPLETE state (Phase 5)
- `useFormValidation.ts` already exists and partially implements Zod; extend, do not rewrite

---

## Open Questions

- [ ] Does `/api/sbo9/sequence` endpoint exist in Phase 3, or does `useFormSequencing` derive state from `draft.get` responses? → Needs confirmation before implementing `markSubmitted`
- [ ] VSnackbar (VSnackbar) vs VAlert: which component is currently used in the project for transient notifications? → Audit existing components before `useToastNotifier`
