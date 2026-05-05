# Form Sequencing — Specification (New)

## Purpose

Defines requirements for `useFormSequencing` composable: enforces INGRESO → CONTROL → ENTREGA → CIERRE order, prevents out-of-order access, and exposes UI state for the sequencing progress bar.

## Requirements

### Requirement: FS1 — Sequential Access Enforcement

The composable MUST block access to a form page if the preceding form has not been submitted, when `NUXT_PUBLIC_SEQUENCING_ENABLED=true`.

#### Scenario: Direct URL access to future form

- GIVEN User A has not submitted INGRESO
- WHEN User A navigates directly to `/control`
- THEN user is redirected to `/ingreso` AND a warning toast "Complete INGRESO first" is shown

#### Scenario: Submission unlocks next form

- GIVEN User A submits INGRESO successfully
- WHEN the submission response is 200
- THEN `/control` becomes accessible AND sequencing state is persisted via backend

#### Scenario: Already completed form — re-access allowed

- GIVEN User A has submitted INGRESO
- WHEN User A navigates back to `/ingreso`
- THEN the form loads in read-only mode with submitted data (no re-submission allowed without explicit action)

#### Scenario: Backward navigation always allowed

- GIVEN User A is on `/entrega` (INGRESO + CONTROL submitted)
- WHEN User A clicks "Back to CONTROL"
- THEN navigation to `/control` succeeds with no redirect

### Requirement: FS2 — Sequencing State Persistence

The sequence state MUST be stored in Redis via the backend (`/api/sbo9/{form}/draft`) so it survives page refresh.

#### Scenario: Refresh preserves sequence state

- GIVEN User A has submitted INGRESO
- WHEN User A refreshes `/control`
- THEN the page loads normally (no redirect to `/ingreso`)

### Requirement: FS3 — Sequencing UI Indicators

The page MUST expose a sequencing state object that components MAY use to show which forms are: locked, in-progress, or completed.

#### Scenario: Locked form UI indicator

- GIVEN User A has not submitted INGRESO
- WHEN the dashboard or form nav renders
- THEN `/control`, `/entrega`, `/cierre` are shown as locked/disabled

### Requirement: FS4 — Feature Flag Bypass

When `NUXT_PUBLIC_SEQUENCING_ENABLED=false`, the composable MUST NOT block any route access.

#### Scenario: Flag off — all forms accessible

- GIVEN `NUXT_PUBLIC_SEQUENCING_ENABLED=false`
- WHEN the user navigates directly to any form
- THEN no redirect occurs AND no toast is shown
