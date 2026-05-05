# Delta for phase-2d-cierre

## ADDED Requirements

### Requirement: R-SEQ — Sequencing Guard

The page MUST use `useFormSequencing` to verify INGRESO + CONTROL + ENTREGA were submitted before allowing access.

#### Scenario: ENTREGA not submitted — redirect

- GIVEN User A has not submitted ENTREGA
- WHEN User A navigates to `/cierre`
- THEN user is redirected to `/entrega` AND `useToastNotifier` shows "Complete ENTREGA first"

#### Scenario: All prior forms submitted — access allowed

- GIVEN User A has submitted INGRESO, CONTROL, and ENTREGA
- WHEN User A navigates to `/cierre`
- THEN the page loads normally

### Requirement: R-PREFILL — Cross-Form Prefill

The page MUST use `useCrossFormPrefill` to pre-populate mapped fields from INGRESO data on mount.

#### Scenario: Customer data prefilled

- GIVEN INGRESO submitted with customer + vehicle data
- WHEN `/cierre` mounts
- THEN mapped identification fields are pre-populated

#### Scenario: Signature not prefilled

- GIVEN prior forms had signatures
- WHEN `/cierre` mounts
- THEN signature pad is empty (fresh capture required)

### Requirement: R-VAL — Per-Step Validation

The page MUST use `useFormValidation` to validate each step before proceeding.

#### Scenario: Invalid step blocked

- GIVEN a required field on the current step is empty
- WHEN the user clicks "Next" or "Submit"
- THEN navigation/submission is blocked AND error toast lists the fields

### Requirement: R-TOAST — Toast Integration

All outcomes MUST use `useToastNotifier`.

#### Scenario: Final submit success — workflow complete

- GIVEN CIERRE submission returns 200
- WHEN response received
- THEN success toast "Workflow complete — all forms submitted" is shown AND no further redirect (end of workflow)

#### Scenario: Submit failure

- GIVEN CIERRE submission returns 5xx
- WHEN response received
- THEN permanent error toast "Server error — please retry"

### Requirement: R-USERID — userId Pass-Through

All backend calls MUST include `userId`.

#### Scenario: userId in all requests

- GIVEN an authenticated user
- WHEN any draft/submit call fires
- THEN `userId` is included per backend API contract
