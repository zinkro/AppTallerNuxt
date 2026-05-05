# Delta for phase-2b-control

## ADDED Requirements

### Requirement: R-SEQ — Sequencing Guard

The page MUST use `useFormSequencing` to verify INGRESO was submitted before allowing access.

#### Scenario: INGRESO not submitted — redirect

- GIVEN User A has not submitted INGRESO
- WHEN User A navigates to `/control`
- THEN user is redirected to `/ingreso` AND `useToastNotifier` shows "Complete INGRESO first"

#### Scenario: INGRESO submitted — access allowed

- GIVEN User A has submitted INGRESO
- WHEN User A navigates to `/control`
- THEN the page loads normally

### Requirement: R-PREFILL — Cross-Form Prefill

The page MUST use `useCrossFormPrefill` to pre-populate mapped fields from the submitted INGRESO data on mount.

#### Scenario: Customer and vehicle data prefilled

- GIVEN User A submitted INGRESO with customer name "Juan" and vehicle "Toyota"
- WHEN `/control` mounts
- THEN mapped identification fields are pre-populated from INGRESO data

#### Scenario: Signature and photos not prefilled

- GIVEN User A submitted INGRESO with a signature
- WHEN `/control` mounts
- THEN the signature pad and photo fields are empty

### Requirement: R-VAL — Per-Step Validation

The page MUST use `useFormValidation` to validate each step before allowing progression.

#### Scenario: Invalid step — blocked

- GIVEN a required QA field in Step 2 is empty
- WHEN the user clicks Submit
- THEN `useFormValidation` blocks AND `useToastNotifier` shows field errors

### Requirement: R-TOAST — Toast Integration

All submit success/failure outcomes MUST use `useToastNotifier`.

#### Scenario: Submit success

- GIVEN CONTROL submission returns 200
- WHEN response is received
- THEN success toast is shown AND page redirects to `/entrega` after 2 seconds

#### Scenario: Submit failure

- GIVEN CONTROL submission returns 5xx
- WHEN response is received
- THEN permanent error toast "Server error — please retry" is shown

### Requirement: R-USERID — userId Pass-Through

All backend calls MUST include `userId` extracted from the session store.

#### Scenario: userId in all requests

- GIVEN an authenticated user
- WHEN any draft/submit call fires
- THEN `userId` is included per backend API contract
