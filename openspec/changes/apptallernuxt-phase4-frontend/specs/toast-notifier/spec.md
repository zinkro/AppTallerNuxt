# Toast Notifier — Specification (New)

## Purpose

Defines requirements for `useToastNotifier` composable: a centralized notification layer for success, error, and warning toasts across all form pages.

## Requirements

### Requirement: TN1 — Success Toast on Form Submit

The composable MUST show a success toast when a form submission returns 200.

#### Scenario: Submit success — auto-dismiss

- GIVEN the user submits a form
- WHEN the backend returns 200
- THEN a green success toast "Form submitted successfully" appears AND auto-dismisses after 5 seconds

### Requirement: TN2 — Error Toast on Backend Failure

The composable MUST show a persistent error toast when the backend returns 5xx or times out.

#### Scenario: B1 timeout error toast

- GIVEN the user submits a form
- WHEN the backend returns 503 (B1 timeout)
- THEN a red error toast "Server error — please retry" appears AND remains until the user dismisses it

#### Scenario: 4xx error toast

- GIVEN the user submits a form
- WHEN the backend returns 400–499
- THEN a red error toast shows the server error message AND remains until dismissed

### Requirement: TN3 — Warning Toast for Non-Blocking Errors

The composable MUST show a warning toast for soft failures (e.g., photo upload failed but form can continue).

#### Scenario: Photo upload failure — non-blocking

- GIVEN the user uploads a photo that fails to upload
- WHEN the upload returns an error
- THEN a yellow warning toast "Photo upload failed — you may continue" is shown AND the form does NOT block progression

#### Scenario: Auto-save failure warning

- GIVEN auto-save POST fails
- WHEN the response returns 4xx/5xx
- THEN a yellow warning toast "Draft save failed, retry manually" is shown

### Requirement: TN4 — Toast Queue

The composable SHOULD queue multiple toasts and display them sequentially if more than one fires within the same interaction.

#### Scenario: Multiple errors — queued display

- GIVEN two fields fail validation simultaneously
- WHEN validation runs
- THEN both error messages appear (stacked or sequential), not overwriting each other

### Requirement: TN5 — Accessibility

All toasts MUST have `role="alert"` and `aria-live="polite"` (or `"assertive"` for errors) for screen-reader compatibility.
