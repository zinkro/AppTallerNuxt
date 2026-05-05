# Phase 4 Frontend Integration — Specifications

**Change ID**: `apptallernuxt-phase4-frontend`
**Date**: 2026-05-04
**Status**: Draft

---

## Overview

This document is the specification index for Phase 4 Frontend Integration. Detailed specs live in `specs/{domain}/spec.md`.

| Domain | Type | File |
|--------|------|------|
| `form-validation` | New | [specs/form-validation/spec.md](specs/form-validation/spec.md) |
| `form-sequencing` | New | [specs/form-sequencing/spec.md](specs/form-sequencing/spec.md) |
| `cross-form-prefill` | New | [specs/cross-form-prefill/spec.md](specs/cross-form-prefill/spec.md) |
| `toast-notifier` | New | [specs/toast-notifier/spec.md](specs/toast-notifier/spec.md) |
| `multi-user-support` | New | [specs/multi-user-support/spec.md](specs/multi-user-support/spec.md) |
| `dashboard` | New | [specs/dashboard/spec.md](specs/dashboard/spec.md) |
| `ingreso-form` | Delta | [specs/ingreso-form/spec.md](specs/ingreso-form/spec.md) |
| `phase-2b-control` | Delta | [specs/phase-2b-control/spec.md](specs/phase-2b-control/spec.md) |
| `phase-2c-entrega` | Delta | [specs/phase-2c-entrega/spec.md](specs/phase-2c-entrega/spec.md) |
| `phase-2d-cierre` | Delta | [specs/phase-2d-cierre/spec.md](specs/phase-2d-cierre/spec.md) |

---

## E2E Workflow Test Scenarios

### Workflow 1: Happy Path — Full 4-Form Submission

- GIVEN an authenticated user starts on `/ingreso` with a valid `callId`
- WHEN they complete all 4 forms (INGRESO → CONTROL → ENTREGA → CIERRE) with valid data
- THEN B1 ServiceCall is created, PDFs are generated, and a final success toast "Workflow complete" is shown
- AND the dashboard shows all 4 forms as complete (100%)

### Workflow 2: Validation Error → Fix → Proceed

- GIVEN the user is on INGRESO step 2 with the mandatory photo missing
- WHEN they click "Next"
- THEN `useFormValidation` blocks AND error toast "Photo required" is shown
- WHEN the user uploads a valid photo (< 5 MB) and clicks "Next" again
- THEN validation passes AND step 3 activates

### Workflow 3: Multi-User Isolation

- GIVEN User A and User B are both on `/ingreso` concurrently
- WHEN each saves a draft and submits independently
- THEN each user's draft is stored under their own `userId` key in Redis
- AND User A's draft is not returned when User B fetches their draft
- AND both submissions are processed without conflict

### Workflow 4: Sequencing Enforcement

- GIVEN User A has NOT submitted INGRESO
- WHEN User A navigates directly to `/control`
- THEN the route guard redirects to `/ingreso`
- AND `useToastNotifier` shows "Complete INGRESO first"
- WHEN User A submits INGRESO successfully
- THEN `/control` becomes accessible

### Workflow 5: Cross-Form Prefill Verification

- GIVEN User A submits INGRESO with: name "Juan Pérez", vehicle "Toyota Corolla", plate "AB1234", and a signature
- WHEN User A navigates to `/control`
- THEN "Juan Pérez", "Toyota Corolla", "AB1234" are pre-filled
- AND the signature pad in CONTROL is empty (no prefill of signatures)
- AND the same name/vehicle appear pre-filled in `/entrega` and `/cierre` as well

---

## Dependencies

| Dependency | Status |
|------------|--------|
| Phase 3 backend APIs (`/api/sbo9/{form}/draft.get|post`, `submit.post`, `dashboard.get`) | ✅ Ready |
| Pinia stores (`ingresoFormStore`, `controlFormStore`, `entregaFormStore`, `cierreFormStore`) | ✅ Exist |
| Vuetify 4 component library | ✅ Available |
| Vitest + @vue/test-utils (770 tests baseline) | ✅ Configured |
| Playwright E2E runner | ✅ Ready |
| Redis-backed draft storage (via backend) | ✅ Phase 3 ready |

---

## Non-Goals (Deferred)

| Feature | Deferred To |
|---------|------------|
| Authentication / login UI (userId from existing session) | Phase 5 |
| Admin / supervisor views | Phase 5 |
| Analytics dashboard (KPIs, charts) | Phase 5 |
| Webhook / push notifications | Phase 5 |
| PDF viewer UI (inline rendering) | Phase 5 |
| Form re-submission after full workflow completion | Phase 5 |

---

## Acceptance Criteria Summary

- [ ] `useFormValidation` blocks step progression when Zod schema fails
- [ ] `useFormSequencing` redirects out-of-order URL access when flag enabled
- [ ] `useCrossFormPrefill` pre-populates mapped fields from INGRESO in all downstream forms
- [ ] Signatures and photos are NEVER prefilled
- [ ] `useToastNotifier` shows success (5s auto-dismiss), error (permanent), warning (soft) toasts
- [ ] All API calls include `userId`; `userId` defaults to `"default-user"` when flag off
- [ ] Dashboard shows all user orders with status, progress %, Resume/PDF/Retry actions
- [ ] Empty state shown on dashboard when no orders exist
- [ ] All 5 E2E workflows pass with B1 mock
- [ ] 770 + ~100 tests passing, 0 regressions, 0 type errors
