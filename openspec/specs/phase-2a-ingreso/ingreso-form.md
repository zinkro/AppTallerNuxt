# Ingreso Form — Specification

## Purpose

Defines requirements for the `/ingreso` page: 5-step stepper layout, navigation, field rendering per step, auto-save integration, submission workflow, and draft recovery.

---

## Requirements

### Requirement: R1 — Stepper Layout & Rendering

The page MUST render a Vuetify `v-stepper` with 5 steps in this exact order:

| # | Step Name | Key Behavior |
|---|-----------|-------------|
| 1 | Identificación | 13 read-only fields from SAP |
| 2 | Tablero | 3 range fields + 1 mandatory photo |
| 3 | Accesorios | Radio/checkbox groups |
| 4 | Inspección Exterior | DiagramPad × 2 + multiple photos |
| 5 | Aceptación | FirmaPad + email + submit |

The stepper MUST be visible when the page scrolls. Step navigation buttons (Next/Back) MUST appear within the step content.

#### Scenario: Empty form on first load

- GIVEN the user navigates to `/ingreso` with no draft in localStorage or server
- WHEN the page mounts
- THEN step 1 is active, all fields are empty, no validation errors shown

#### Scenario: Draft recovery from localStorage

- GIVEN a draft exists in localStorage key `ingreso-draft`
- WHEN the page mounts
- THEN form state is populated from the draft AND a "Draft loaded" snackbar is shown

#### Scenario: Forward navigation with valid step

- GIVEN the user is on step N and all required fields are filled
- WHEN the user clicks "Next"
- THEN step N+1 activates, no error badge on step N

#### Scenario: Forward navigation with invalid step

- GIVEN the user is on step N with missing required fields
- WHEN the user clicks "Next"
- THEN navigation is blocked AND a red error badge appears on step N's header

#### Scenario: Backward navigation

- GIVEN the user is on step N ≥ 2
- WHEN the user clicks "Back"
- THEN step N−1 activates with no validation triggered

#### Scenario: Step 1 — Identificación fields read-only

- GIVEN step 1 is active
- WHEN the user views the 13 identification fields
- THEN all fields are rendered as disabled/readonly inputs (not editable)

#### Scenario: Step 2 — Tablero range fields

- GIVEN step 2 is active
- WHEN the user views the Tablero section
- THEN 3 number-range inputs (0–10) and 1 photo upload field are visible

#### Scenario: Viewport overflow

- GIVEN the form content exceeds viewport height
- WHEN the user scrolls down
- THEN the `v-stepper` header remains visible (sticky or scrolls naturally per Vuetify default)

---

### Requirement: R5 — Auto-Save Draft

The system MUST debounce form state saves to `POST /api/sbo9/ingreso/draft` with a 2-second delay after the last user input.

#### Scenario: Debounce — single save after typing

- GIVEN the user is typing into a field
- WHEN the user stops typing
- THEN exactly one POST request fires 2 seconds after the last keystroke

#### Scenario: Rapid input — single save

- GIVEN the user edits multiple fields within 2 seconds
- WHEN 2 seconds pass after the last edit
- THEN only ONE POST request is made

#### Scenario: Auto-save success

- GIVEN a save request returns 200
- WHEN the save completes
- THEN no notification is shown (silent)

#### Scenario: Auto-save failure

- GIVEN a save request returns 4xx or 5xx
- WHEN the save fails
- THEN a warning toast "Draft save failed, retry manually" is displayed

#### Scenario: Navigate away

- GIVEN the user clicks a nav link leaving `/ingreso`
- WHEN the beforeunload / route guard fires
- THEN a final save attempt is triggered immediately (without debounce)

#### Scenario: Draft conflict resolution on reload

- GIVEN both localStorage and `GET /api/sbo9/ingreso/draft` have data
- WHEN the page mounts
- THEN server draft is preferred; localStorage is discarded

#### Scenario: Last-saved timestamp display

- GIVEN a successful save has occurred
- WHEN the user views the bottom of the form
- THEN "Last saved: X minutes ago" is displayed and updates every 30 seconds

---

### Requirement: R6 — Form Submission

The system MUST send `POST /api/sbo9/ingreso/submit` with all field values and image PNGs when the user submits from step 5.

#### Scenario: Submit enabled

- GIVEN all required fields are valid, diagrams are drawn, signature is present
- WHEN the user views step 5
- THEN the submit button is enabled

#### Scenario: Submit disabled

- GIVEN any required field is empty or any required diagram/signature is missing
- WHEN the user views step 5
- THEN the submit button is disabled (grayed out)

#### Scenario: Submit in progress

- GIVEN the user clicks Submit
- WHEN the POST request is in flight
- THEN a loading spinner is shown and the button is disabled

#### Scenario: Submit success

- GIVEN the POST returns 200
- WHEN the response is received
- THEN a success modal is shown AND the app redirects to `/control` after 2 seconds

#### Scenario: Submit 4xx error

- GIVEN the POST returns 400–499
- WHEN the response is received
- THEN an error toast shows the server message AND form data is preserved

#### Scenario: Submit 5xx error

- GIVEN the POST returns 500+
- WHEN the response is received
- THEN "Server error, please retry" toast is shown AND form data is preserved

#### Scenario: Duplicate submission prevented

- GIVEN the user clicks Submit
- WHEN the request is already in flight
- THEN subsequent clicks are ignored (button stays disabled)
