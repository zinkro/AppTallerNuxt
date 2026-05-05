# Delta for ingreso-form

## MODIFIED Requirements

### Requirement: R1 — Stepper Layout & Rendering

The page MUST render a Vuetify `v-stepper` with 5 steps in this exact order:

| # | Step Name | Key Behavior |
|---|-----------|-------------|
| 1 | Identificación | 13 read-only fields from SAP |
| 2 | Tablero | 3 range fields + 1 mandatory photo |
| 3 | Accesorios | Radio/checkbox groups |
| 4 | Inspección Exterior | DiagramPad × 2 + multiple photos |
| 5 | Aceptación | FirmaPad + email + submit |

The stepper MUST be visible when the page scrolls. Step navigation buttons (Next/Back) MUST appear within the step content. A sequencing progress indicator MUST be shown at the top of the page showing INGRESO as "current" and CONTROL/ENTREGA/CIERRE as "locked".

(Previously: No sequencing indicator; no cross-form prefill; no per-step validation via composable; no userId pass-through)

#### Scenario: Empty form on first load

- GIVEN the user navigates to `/ingreso` with no draft in localStorage or server
- WHEN the page mounts
- THEN step 1 is active, all fields are empty, no validation errors shown

#### Scenario: Draft recovery from localStorage

- GIVEN a draft exists in localStorage key `ingreso-draft`
- WHEN the page mounts
- THEN form state is populated from the draft AND a "Draft loaded" snackbar is shown

#### Scenario: Forward navigation with valid step

- GIVEN the user is on step N and all required fields pass Zod validation
- WHEN the user clicks "Next"
- THEN `useFormValidation` passes AND step N+1 activates

#### Scenario: Forward navigation with invalid step

- GIVEN the user is on step N with a required field failing Zod validation
- WHEN the user clicks "Next"
- THEN `useFormValidation` blocks navigation AND an error toast lists invalid fields AND the field is highlighted

#### Scenario: Backward navigation

- GIVEN the user is on step N ≥ 2
- WHEN the user clicks "Back"
- THEN step N−1 activates with no validation triggered

#### Scenario: Step 1 — Identificación fields read-only

- GIVEN step 1 is active
- WHEN the user views the 13 identification fields
- THEN all fields are rendered as disabled/readonly inputs

#### Scenario: Step 2 — Tablero range fields

- GIVEN step 2 is active
- WHEN the user views the Tablero section
- THEN 3 number-range inputs (0–10) and 1 photo upload field are visible

#### Scenario: Viewport overflow

- GIVEN the form content exceeds viewport height
- WHEN the user scrolls down
- THEN the `v-stepper` header remains visible

### Requirement: R5 — Auto-Save Draft

The system MUST debounce form state saves to `POST /api/sbo9/ingreso/draft` with a 2-second delay after the last user input. The request MUST include the `userId` extracted by `useFormSequencing` / session store.

(Previously: No userId included in draft save requests)

#### Scenario: Debounce — single save after typing

- GIVEN the user is typing into a field
- WHEN the user stops typing
- THEN exactly one POST fires 2 seconds after the last keystroke, including `userId`

#### Scenario: Rapid input — single save

- GIVEN the user edits multiple fields within 2 seconds
- WHEN 2 seconds pass after the last edit
- THEN only ONE POST is made

#### Scenario: Auto-save success

- GIVEN a save request returns 200
- WHEN the save completes
- THEN no notification is shown (silent)

#### Scenario: Auto-save failure

- GIVEN a save request returns 4xx or 5xx
- WHEN the save fails
- THEN `useToastNotifier` shows a warning toast "Draft save failed, retry manually"

#### Scenario: Navigate away

- GIVEN the user clicks a nav link leaving `/ingreso`
- WHEN the route guard fires
- THEN a final save attempt is triggered immediately (without debounce)

#### Scenario: Draft conflict resolution on reload

- GIVEN both localStorage and `GET /api/sbo9/ingreso/draft` have data
- WHEN the page mounts
- THEN server draft is preferred; localStorage is discarded

#### Scenario: Last-saved timestamp display

- GIVEN a successful save has occurred
- WHEN the user views the bottom of the form
- THEN "Last saved: X minutes ago" is displayed and updates every 30 seconds

### Requirement: R6 — Form Submission

The system MUST send `POST /api/sbo9/ingreso/submit` with all field values, image PNGs, and `userId` when the user submits from step 5. On success, `useFormSequencing` MUST mark INGRESO as complete and unlock CONTROL.

(Previously: No userId in submit; no sequencing state update on success; no toast on success/failure)

#### Scenario: Submit success with toast and redirect

- GIVEN all required fields are valid and step 5 passes validation
- WHEN the user clicks Submit and backend returns 200
- THEN `useToastNotifier` shows a success toast AND sequencing unlocks `/control` AND the page redirects to `/control` after 2 seconds

#### Scenario: Submit disabled

- GIVEN any required field is empty or any required diagram/signature is missing
- WHEN the user views step 5
- THEN the submit button is disabled

#### Scenario: Submit in progress

- GIVEN the user clicks Submit
- WHEN the POST is in flight
- THEN a loading spinner is shown and the button is disabled

#### Scenario: Submit 4xx error

- GIVEN the POST returns 400–499
- WHEN the response is received
- THEN `useToastNotifier` shows a permanent error toast with the server message AND form data is preserved

#### Scenario: Submit 5xx / B1 timeout error

- GIVEN the POST returns 500+ or times out
- WHEN the response is received
- THEN `useToastNotifier` shows a permanent error toast "Server error — please retry" AND form data is preserved

#### Scenario: Duplicate submission prevented

- GIVEN the user clicks Submit
- WHEN the request is already in flight
- THEN subsequent clicks are ignored

## ADDED Requirements

### Requirement: R7 — userId Pass-Through

The page MUST extract `userId` via the multi-user composable and include it in every backend call (draft + submit).

#### Scenario: userId included in all requests

- GIVEN an authenticated user with userId "user-abc"
- WHEN any API call fires (draft or submit)
- THEN the request includes `userId="user-abc"` per backend contract
