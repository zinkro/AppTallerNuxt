# Design: Phase 2A — INGRESO Form

## Technical Approach

Build the INGRESO form as a layered Vue 3 + Nuxt 4 application: a Pinia store owns all form state, vee-validate + zod owns validation, and a custom `useDrawingCanvas` composable owns canvas logic. The 5-step Vuetify `v-stepper` orchestrates navigation with per-step validation gating. API endpoints are stubs (200 OK). All dependencies (Vuetify 4, Pinia, vee-validate, zod) must be installed before implementation begins — they are NOT in `package.json` yet.

## Architecture Decisions

| Decision | Choice | Rejected | Rationale |
|----------|--------|----------|-----------|
| Canvas drawing | Custom `useDrawingCanvas` | `signature-pad` lib | Background image support for DiagramPad; lighter; fully testable in isolation |
| Form state | Pinia store | Local composable state | Draft persistence, step-error tracking, testable outside component tree |
| Validation | vee-validate + zod | FormKit, VeeValidate-only | Zod gives typed schemas shared across client/server; no FormKit overhead |
| Step navigation | Vuetify `v-stepper` | Accordion / custom | Native Vuetify component; built-in error badge slots; Phase 2B/2C will inherit |
| Auto-save target | `localStorage` (Phase 2A) | Server draft API | No backend ready; localStorage is sufficient for draft recovery; server endpoint is a stub |
| Test environment | `vitest` + `@vue/test-utils` | Playwright E2E | Existing vitest setup; `environment: 'jsdom'` needed for DOM/canvas tests |

## Data Flow

```
User interaction
      │
      ▼
FormContainer.vue  ──→  ingresoFormStore (Pinia)
      │                       │
      │                  ┌────┴─────┐
      │               formData   draftState
      │                  │
      ▼                  ▼
vee-validate         useAutoSave
(per-field rules)  (debounce 2s → localStorage)
      │
      ▼
stepSchemas[n]  ──→  validateStep(n) → stepErrors[n]
                              │
                        blocks Next btn
```

Canvas components are self-contained — they emit `Blob` on export; the store receives it via `setField`.

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `pages/ingreso.vue` | Modify | Replace stub; wire FormContainer |
| `components/form/FormContainer.vue` | Create | v-stepper orchestrator, step nav, validation gating |
| `components/form/FieldText.vue` | Create | Vuetify v-text-field + vee-validate |
| `components/form/FieldCheckbox.vue` | Create | Vuetify v-checkbox + vee-validate |
| `components/form/FieldRadio.vue` | Create | Tri-state radio group (si/ninguno/no) + comment modal |
| `components/form/FieldRange.vue` | Create | Vuetify v-slider 0–10 |
| `components/form/DiagramPad.vue` | Create | Canvas + background image; uses useDrawingCanvas |
| `components/form/FirmaPad.vue` | Create | Signature canvas; uses useDrawingCanvas |
| `components/form/PhotoUpload.vue` | Create | File input + preview + validation |
| `composables/useDrawingCanvas.ts` | Create | draw/undo/clear/export/resize logic |
| `composables/useAutoSave.ts` | Create | Debounced localStorage persistence |
| `composables/useFormValidation.ts` | Create | Step schema resolver, per-field error helper |
| `stores/ingresoFormStore.ts` | Create | Full form state + draft + UI state + actions |
| `utils/ingresoFieldDefinitions.ts` | Create | Field metadata, zod schemas, stepSchemas map |
| `server/api/sbo9/ingreso/submit.post.ts` | Create | Stub: returns `{ success: true, docId: 'stub' }` |
| `server/api/sbo9/ingreso/draft.post.ts` | Create | Stub: returns `{ draftId: 'stub', timestamp }` |
| `__tests__/form/` | Create | ~40–50 test files (see Testing Strategy) |
| `vitest.config.ts` | Modify | Add `environment: 'jsdom'`, include `@vue/test-utils` |

## Interfaces / Contracts

```typescript
// Stroke — internal canvas unit
interface Stroke {
  points: { x: number; y: number }[]
  color: string
  thickness: number
}

// useDrawingCanvas return
interface DrawingCanvas {
  isDrawing: Ref<boolean>
  draw(e: PointerEvent): void
  undo(): void
  clear(): void
  exportPNG(): Blob
  loadBgImage(url: string): Promise<void>
  dispose(): void
}

// Store shape (abbreviated)
interface IngresoForm {
  // Step 1 — 13 R/O fields (string)
  docEntry: string; docStatus: string; /* ...11 more */
  // Step 2
  tableroCondicion: number; tableroLimpieza: number; tablerodanos: number
  tableroFoto: File | null
  // Step 3 — 15 tri-state
  accesorios: Record<string, 'si' | 'ninguno' | 'no' | null>
  accesorioComentarios: Record<string, string>
  // Step 4
  inspeccionChecks: Record<string, boolean>
  carroceriaDiagrama: Blob | null; parabrisasDiagrama: Blob | null
  inspeccionFotos: File[]
  // Step 5
  aceptacionEmail: string; aceptacionNombre: string; aceptacionComentario: string
  firma: Blob | null
}

// API stubs
// POST /api/sbo9/ingreso/draft  → { draftId: string, timestamp: string }
// POST /api/sbo9/ingreso/submit → { success: true, docId: string } | { error: string }
```

## Testing Strategy

| Layer | What | Approach |
|-------|------|----------|
| Unit — composables | `useDrawingCanvas`: draw, undo, clear, export, resize | vitest + jsdom + mock canvas API |
| Unit — composables | `useAutoSave`: debounce timing, localStorage write | vitest + fake timers |
| Unit — store | `ingresoFormStore`: setField, validateStep, draft load/save | vitest + `@pinia/testing` |
| Unit — components | Each form field: renders, emits, validation feedback | `@vue/test-utils` mount |
| Unit — components | `DiagramPad`/`FirmaPad`: draw event flow, export | jsdom + canvas mock |
| Unit — components | `PhotoUpload`: file selection, preview, size validation | `@vue/test-utils` + File mock |
| Integration | `FormContainer`: step navigation, gating, error badges | mount full stepper |
| Integration | `pages/ingreso.vue`: draft recovery, submit flow | mount page + mock store |

**vitest.config.ts** must add `environment: 'jsdom'` and `setupFiles` must include canvas mock (HTMLCanvasElement stubs).

## Migration / Rollout

All changes are isolated to new files. No existing code is modified except `pages/ingreso.vue` (stub) and `vitest.config.ts`. Rollback = branch drop or `git revert`.

**Pre-implementation dependency install required:**
```
npm install vuetify@^4 @mdi/font pinia @pinia/testing vee-validate zod @vue/test-utils happy-dom
```
Vuetify must be registered as a Nuxt plugin. Pinia auto-imported via `@pinia/nuxt` module.

## Open Questions

- [ ] Are the 13 Step-1 field names confirmed? (affects `IngresoForm` type + zod schema)
- [ ] Are the 15 accessory field names confirmed? (affects `accesorios` record keys)
- [ ] Should `localStorage` draft key be per-vehicle (e.g. `ingreso-draft-{docEntry}`) or global?
