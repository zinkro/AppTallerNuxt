# Control Form Specification

## Overview

Phase 2B adds `pages/control.vue` — a 2-step form for QA control inspection.
17 fields total: 6 read-only identification fields (Step 1) + 10 QA radio checks + 1 photo upload (Step 2).
Reuses all components from Phase 2A without modification.

---

## Requirements

### Requirement R1: CONTROL Form Page Layout & Navigation

`pages/control.vue` MUST render a 2-step v-stepper: Step 1 "Identificación", Step 2 "Control QA".
The Next button MUST be disabled until Step 1 passes validation (all fields populated from source).
The Submit button MUST appear only on Step 2 and be disabled until all Step 2 fields are valid.
On load the page MUST populate the store from localStorage draft (key `draft:control:{callID}`) or fallback to API.
On submit the page MUST POST to `/api/sbo9/control/submit` and on success redirect to `/entrega`.

#### Scenario: Page mounts and populates from localStorage draft

- GIVEN a draft exists in localStorage under `draft:control:{callID}`
- WHEN the user navigates to `/control`
- THEN all 6 Step 1 fields MUST display the draft values
- AND the form MUST land on Step 1

#### Scenario: Page mounts and falls back to API when no draft exists

- GIVEN no localStorage draft exists for the callID
- WHEN the user navigates to `/control`
- THEN the page MUST fetch identification data from the API
- AND populate Step 1 fields with the API response

#### Scenario: User navigates forward from Step 1

- GIVEN Step 1 is visible and all 6 fields are populated
- WHEN the user clicks "Next"
- THEN the stepper MUST advance to Step 2

#### Scenario: User navigates back from Step 2

- GIVEN the user is on Step 2
- WHEN the user clicks "Back"
- THEN the stepper MUST return to Step 1 without clearing field values

#### Scenario: Submit succeeds

- GIVEN all Step 2 fields are valid and photo is uploaded
- WHEN the user clicks "Submit"
- THEN the form MUST POST to `/api/sbo9/control/submit`
- AND on `{ success: true }` response redirect to `/entrega`

#### Scenario: Submit fails with API error

- GIVEN all Step 2 fields are valid
- WHEN the API returns `{ error: "..." }`
- THEN the form MUST display the error message inline
- AND MUST NOT navigate away

---

### Requirement R2: Step 1 (Identificación) — Read-Only Fields

Step 1 MUST render exactly 6 `<FormFieldText readonly>` fields.

| Field name | Label | Required |
|---|---|---|
| callID | Call ID | read-only |
| custmrName | Cliente | read-only |
| Vehiculo | Vehículo | read-only |
| U_PATENTE | Patente | read-only |
| TipoServicio + U_TIPOVIDRIO | Servicio / Vidrio | read-only |
| Aseguradora | Aseguradora | read-only |

Fields MUST NOT be editable by the user.
Values MUST be pre-populated on page load; no validation errors MUST appear for read-only fields.

#### Scenario: All 6 fields display correct values

- GIVEN the store is populated from draft or API
- WHEN Step 1 renders
- THEN each of the 6 fields MUST display its corresponding value
- AND each field MUST have the `readonly` prop set to `true`

#### Scenario: Read-only fields cannot be edited

- GIVEN Step 1 is visible
- WHEN the user attempts to type into any field
- THEN the input MUST remain unchanged

#### Scenario: No validation errors shown for empty read-only fields

- GIVEN a field has no value (e.g. Aseguradora is blank)
- WHEN Step 1 renders
- THEN no error message MUST be shown for that field

---

### Requirement R3: Step 2 (Control QA) — 10 Checks + Photo

Step 2 MUST render 10 `<FormFieldRadio>` instances and 1 `<PhotoUpload>`.

| Field | Options | Required |
|---|---|---|
| inputControl01 | Check / Ninguno | MUST |
| inputControl02 | Check / Ninguno | MUST |
| inputControl03 | Check / Ninguno | MUST |
| inputControl04 | Check / Ninguno | MUST |
| inputControl05 | Check / Ninguno | MUST |
| inputControl06 | Check / Ninguno | MUST |
| inputControl07 | Check / Ninguno | MUST |
| inputControl08 | Check / Ninguno | MUST |
| inputControl09 | Check / Ninguno | MUST |
| inputControl10 (ADAS) | Si / N/A / No | MUST |
| photoControl | JPG/PNG ≤ 5MB | MUST (1 file) |

All 10 checks MUST be required. The photo MUST be required (minFiles=1, maxFiles=1).

#### Scenario: All 10 checks render with correct options

- GIVEN the user reaches Step 2
- WHEN Step 2 renders
- THEN inputControl01–09 MUST each show options `[{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }]`
- AND inputControl10 MUST show options `[{ label: 'Si', value: 'si' }, { label: 'N/A', value: 'n-a' }, { label: 'No', value: 'no' }]`

#### Scenario: Validation blocks submission when a check is empty

- GIVEN the user leaves inputControl05 unselected
- WHEN the user clicks "Submit"
- THEN an inline error MUST appear below inputControl05
- AND the form MUST NOT submit

#### Scenario: Photo upload is mandatory

- GIVEN all 10 checks are filled but no photo is uploaded
- WHEN the user clicks "Submit"
- THEN an inline error MUST appear on the photo field
- AND the form MUST NOT submit

#### Scenario: Invalid photo file type rejected

- GIVEN the user selects a `.pdf` file for the photo field
- WHEN the file is selected
- THEN an error MUST display indicating only JPG/PNG are accepted
- AND the file MUST NOT be accepted

---

### Requirement R4: Form Submission Workflow

The Submit button MUST be enabled only when all Step 2 fields pass validation.
The POST body MUST include: `callID`, all 6 Step 1 fields, `inputControl01`–`inputControl10`, and the photo file.

#### Scenario: Valid submit returns success

- GIVEN all fields are valid and photo uploaded
- WHEN the form is submitted
- THEN the API MUST receive `{ callID, custmrName, Vehiculo, U_PATENTE, TipoServicio, U_TIPOVIDRIO, Aseguradora, inputControl01...10, photo }`
- AND on `{ success: true, controlId: '...' }` the user MUST be redirected to `/entrega`

#### Scenario: API error shown without navigation

- GIVEN a valid form is submitted
- WHEN the API responds with `{ error: "Server error" }`
- THEN the error message MUST be displayed on Step 2
- AND the user MUST remain on the form

---

### Requirement R5: Auto-Save Draft

On any field value change the form MUST debounce 2 seconds then POST to `/api/sbo9/control/draft`.
The draft MUST be persisted in localStorage under key `draft:control:{callID}`.
On page load, localStorage MUST be checked before the API fallback.
The UI SHOULD display a "Draft saved" timestamp after each successful auto-save.

#### Scenario: Field change triggers auto-save after debounce

- GIVEN the user selects a radio value on inputControl03
- WHEN 2 seconds elapse without further changes
- THEN the form MUST POST to `/api/sbo9/control/draft`
- AND localStorage `draft:control:{callID}` MUST be updated

#### Scenario: Draft persists across page reload

- GIVEN a draft was saved in localStorage
- WHEN the user reloads the page
- THEN all previously saved field values MUST be restored from localStorage

---

### Requirement R6: Field Validation & Error Display

Validation MUST use vee-validate + zod, same as Phase 2A.
Step 1 schema: all fields optional (read-only, no user input).
Step 2 schema: all 10 checks required, photo required.
Errors MUST display inline below each invalid field.
Stepper step badges MUST show a red error icon if the step contains validation errors.

#### Scenario: Inline error appears for empty required check

- GIVEN the user clicks "Submit" without selecting inputControl01
- WHEN validation runs
- THEN an error message MUST appear directly below inputControl01
- AND the Submit button MUST remain disabled

#### Scenario: Step badge reflects validation errors

- GIVEN Step 2 has one or more validation errors
- WHEN the user is on Step 1 viewing the stepper
- THEN the Step 2 badge MUST display a red error icon

---

### Requirement R7: Component Reusability

`control.vue` MUST compose: `FormContainer`, `FormFieldText`, `FormFieldRadio`, `PhotoUpload`, `useFormValidation`, `useAutoSave`.
No modifications to these components are permitted in this phase.

#### Scenario: Components render correctly with control-specific props

- GIVEN `control.vue` is mounted
- WHEN the page renders
- THEN all reused components MUST render without errors
- AND each component MUST receive correct props (readonly, options, minFiles, maxFiles)

---

## API Contract

### POST `/api/sbo9/control/draft`

**Request body**:
```json
{
  "callID": "string",
  "inputControl01": "check|ninguno",
  "inputControl02": "check|ninguno",
  "...": "...",
  "inputControl10": "si|n-a|no"
}
```

**Response**: `{ success: true }` | `{ error: string }`

---

### POST `/api/sbo9/control/submit`

**Request body** (multipart/form-data):
```json
{
  "callID": "string",
  "custmrName": "string",
  "Vehiculo": "string",
  "U_PATENTE": "string",
  "TipoServicio": "string",
  "U_TIPOVIDRIO": "string",
  "Aseguradora": "string",
  "inputControl01": "check|ninguno",
  "...": "...",
  "inputControl10": "si|n-a|no",
  "photo": "<file>"
}
```

**Success response**: `{ success: true, controlId: string }`  
**Error response**: `{ error: string }`

---

## Success Criteria

| # | Criterion | Measurable via |
|---|---|---|
| 1 | Form renders with 2-step stepper | Scenario R1-mount |
| 2 | Step 1 shows 6 read-only fields populated | Scenario R2-display |
| 3 | Step 2 shows 10 checks with correct options | Scenario R3-options |
| 4 | Validation blocks empty checks | Scenario R3-validation, R6 |
| 5 | Photo upload required + type validated | Scenario R3-photo |
| 6 | Submit POSTs correct payload | Scenario R4-success |
| 7 | Error response shown inline | Scenario R4-error |
| 8 | Auto-save debounces and persists draft | Scenario R5 |
| 9 | Components reused without modification | Scenario R7 |
