# Delta for phase-2c-entrega

## ADDED Requirements

### Requirement: R-SEQ — Sequencing Guard

The page MUST use `useFormSequencing` to verify INGRESO + CONTROL were submitted before allowing access.

#### Scenario: CONTROL not submitted — redirect

- GIVEN User A has submitted INGRESO but NOT CONTROL
- WHEN User A navigates to `/entrega`
- THEN user is redirected to `/control` AND `useToastNotifier` shows "Complete CONTROL first"

#### Scenario: Both prior forms submitted — access allowed

- GIVEN User A has submitted INGRESO and CONTROL
- WHEN User A navigates to `/entrega`
- THEN the page loads normally

### Requirement: R-PREFILL — Cross-Form Prefill

The page MUST use `useCrossFormPrefill` to pre-populate mapped fields from INGRESO data on mount.

#### Scenario: Customer data prefilled

- GIVEN INGRESO was submitted with customer and vehicle data
- WHEN `/entrega` mounts
- THEN mapped fields are pre-populated

#### Scenario: Signature not prefilled

- GIVEN INGRESO had a signature
- WHEN `/entrega` mounts
- THEN the signature pad is empty

### Requirement: R-VAL — Per-Step Validation

The page MUST use `useFormValidation` to validate each step before proceeding.

#### Scenario: Invalid step blocked

- GIVEN a required field on the current step is empty
- WHEN the user clicks "Next" or "Submit"
- THEN navigation/submission is blocked AND error toast lists the fields

### Requirement: R-TOAST — Toast Integration

All outcomes MUST use `useToastNotifier`.

#### Scenario: Submit success

- GIVEN ENTREGA submission returns 200
- WHEN response received
- THEN success toast AND redirect to `/cierre` after 2 seconds

#### Scenario: Submit failure

- GIVEN ENTREGA submission returns 5xx
- WHEN response received
- THEN permanent error toast "Server error — please retry"

### Requirement: R-USERID — userId Pass-Through

All backend calls MUST include `userId`.

#### Scenario: userId in all requests

- GIVEN an authenticated user
- WHEN any draft/submit call fires
- THEN `userId` is included per backend API contract
