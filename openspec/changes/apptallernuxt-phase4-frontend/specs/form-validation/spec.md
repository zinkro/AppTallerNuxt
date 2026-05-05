# Form Validation — Specification (New)

## Purpose

Defines requirements for `useFormValidation` composable: per-step Zod schema validation that blocks progression on invalid data.

## Requirements

### Requirement: FV1 — Per-Step Schema Validation

The composable MUST validate each form step against a Zod schema before allowing navigation to the next step.

#### Scenario: Valid step — proceed allowed

- GIVEN the user is on step N with all required fields correctly filled
- WHEN the user clicks "Next"
- THEN validation passes AND navigation to step N+1 occurs

#### Scenario: Invalid step — blocked with error toast

- GIVEN the user is on step N with at least one required field invalid
- WHEN the user clicks "Next"
- THEN navigation is blocked AND an error toast lists the violated fields AND focus moves to the first invalid field

#### Scenario: Empty required field

- GIVEN the user leaves a required field blank
- WHEN validation runs
- THEN the field is highlighted in error state AND an inline error message appears below the field

#### Scenario: Cross-field rule — photo size

- GIVEN the user uploads a photo larger than 5 MB
- WHEN validation runs on the photo field
- THEN validation fails with message "Photo must be under 5 MB" AND step cannot proceed

#### Scenario: Cross-field rule — date range

- GIVEN the user enters an end date earlier than the start date
- WHEN validation runs
- THEN validation fails with message "End date must be after start date"

### Requirement: FV2 — Backward Navigation Skips Validation

The composable MUST NOT run validation when the user navigates backward (to a previous step).

#### Scenario: Back navigation — no validation

- GIVEN the user is on step N ≥ 2 with invalid data
- WHEN the user clicks "Back"
- THEN navigation to step N−1 occurs with no error shown

### Requirement: FV3 — Real-Time Inline Feedback

The composable SHOULD clear field-level errors as the user corrects them (on `input` or `change` events).

#### Scenario: Error cleared on correction

- GIVEN a field is in error state after validation
- WHEN the user enters a valid value in that field
- THEN the error message disappears without needing to click "Next" again
