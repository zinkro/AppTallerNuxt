# Proposal: Phase 2A — INGRESO Form

## Intent

Build the complete INGRESO intake form (39 fields, most complex of Phase 2). This establishes the reusable component library and data patterns that Phase 2B/2C will inherit. No form workflow exists today.

## Scope

### In Scope
- `pages/ingreso.vue` — full form with v-stepper (5 steps)
- `components/form/` — 6 reusable components: `FieldText`, `FieldCheckbox`, `FieldRadio`, `DiagramPad`, `FirmaPad`, `PhotoUpload`
- `composables/useDrawingCanvas.ts` — canvas drawing (draw, clear, export PNG, undo/redo)
- `stores/ingresoFormStore.ts` — Pinia store (state, drafts, validation)
- `server/api/sbo9/ingreso/submit.post.ts` — submission endpoint (stub)
- `server/api/sbo9/ingreso/draft.post.ts` — auto-save endpoint (stub)
- Unit tests for all components + store (~40–50 tests)
- `docs/INGRESO_FORM.md` — component usage documentation

### Out of Scope
- Real PDF generation (Phase 4)
- sbo9dataapi integration (Phase 3)
- File storage backend (Phase 3)
- Control & Entrega forms (2B & 2C)

## Capabilities

### New Capabilities
- `ingreso-form`: Full INGRESO form workflow — 5-step stepper, 39 fields, validation, auto-save, submit
- `diagram-pad`: Canvas component with background image support (carrocería, parabrisas) — draw, undo, export PNG
- `firma-pad`: Signature canvas component — draw, clear, export PNG
- `photo-upload`: Photo capture/upload with preview and file validation
- `form-field-components`: Reusable `FieldText`, `FieldCheckbox`, `FieldRadio` with vee-validate integration

### Modified Capabilities
- None

## Approach

vee-validate + zod for typed client-side validation. Pinia for form state with debounced auto-save (2s). Vuetify 4 `v-stepper` for 5-step navigation. Custom `useDrawingCanvas` composable (Vue ref → canvas element, no 3rd-party library). API endpoints are stubs returning 200 OK — real integration deferred to Phase 3.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `pages/ingreso.vue` | New | Full form page with v-stepper |
| `components/form/` | New | 6 form components (field, canvas, photo) |
| `composables/useDrawingCanvas.ts` | New | Canvas drawing logic |
| `stores/ingresoFormStore.ts` | New | Pinia form state + draft management |
| `server/api/sbo9/ingreso/` | New | submit + draft stub endpoints |
| `tests/` | New | ~40–50 unit + integration tests |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Canvas resize on mobile | High | ResizeObserver + fixed aspect ratio (16:9) |
| DiagramPad redraw lag | Medium | requestAnimationFrame, lazy-load background images |
| File upload without real backend | Medium | Mock API, localStorage for demo persistence |
| Auto-save race conditions | Low | Simple debounce (2s), no conflict resolution yet |

## Rollback Plan

All changes are isolated to new files. Rollback = delete `pages/ingreso.vue`, `components/form/`, `composables/useDrawingCanvas.ts`, `stores/ingresoFormStore.ts`, `server/api/sbo9/ingreso/`. No existing code is modified. Revert via `git revert` or branch drop.

## Dependencies

- Phase 1 SETUP ✅ (archived 2026-05-03)
- Nuxt 4.4 + Vuetify 4 + Pinia + vee-validate + zod ✅ (installed)
- Docker dev environment ✅

## Success Criteria

- [ ] All 39 INGRESO fields rendered in correct stepper sections
- [ ] DiagramPad (Carrocería + Parabrisas): draw, undo, clear, export PNG
- [ ] FirmaPad: draw, clear, export PNG
- [ ] Client-side validation (zod schemas) for all required fields
- [ ] Auto-save fires 2s after last change, persists draft across refresh
- [ ] Form submit workflow completes end-to-end (stub 200 OK)
- [ ] 40+ tests passing (unit + integration), 0 lint errors, 0 type errors
- [ ] Mobile responsive at 360px, 512px, 768px breakpoints
