# CIERRE Form Specification

**Change**: apptallernuxt-phase2d-cierre | **Date**: 2026-05-04 | **Type**: New Capability

---

## Purpose

Closure confirmation screen — final step of the Phase 2 workflow. Technician reviews a job summary and signs off before the service order is formally closed. 8 fields, 1 step, 0 new components, VERY LOW risk.

---

## Phase Comparison

| Aspect            | INGRESO | CONTROL | ENTREGA | CIERRE |
|-------------------|---------|---------|---------|--------|
| Fields            | 39      | 18      | 12      | 8      |
| Steps             | 5       | 2       | 1       | 1      |
| Signature         | No      | Yes     | Yes     | No     |
| Conditional logic | No      | No      | Yes     | No     |
| RUT validation    | No      | No      | Yes     | No     |
| New components    | Many    | 3       | 0       | 0      |
| Risk              | High    | Medium  | Low     | Very Low |

---

## Requirements

### Requirement: R1 — Confirmation Page Layout

The page MUST render a single-step confirmation form (no wizard). It MUST display a read-only summary section (7 fields) and an editable section (2 fields). The submit button "Cerrar Solicitud" MUST be disabled until `confirmacionCierre` is checked. An auto-save status indicator MUST be visible at all times.

#### Scenario: S1 — Page loads and displays all 7 read-only summary fields

- GIVEN the page receives context from prior stores (INGRESO, CONTROL, ENTREGA)
- WHEN the `/cierre` page mounts
- THEN callID, custmrName, Vehiculo, U_PATENTE, FechaHoraCierre, EstadoVidrio, and Tecnico MUST all be visible
- AND all 7 fields MUST render in a disabled/read-only state

#### Scenario: S2 — Page loads and restores NotasCierre from localStorage draft

- GIVEN `localStorage['draft:cierre:{callID}']` exists with a saved `NotasCierre` value
- WHEN the cierre page mounts
- THEN the `NotasCierre` textarea MUST be pre-populated with the draft value
- AND the auto-save indicator MUST show the last saved timestamp

#### Scenario: S3 — Page loads from API fallback when no draft found

- GIVEN no localStorage draft exists for the current callID
- WHEN the cierre page mounts
- THEN read-only fields MUST load from route params or store context
- AND `NotasCierre` MUST be empty
- AND `confirmacionCierre` MUST be unchecked

---

### Requirement: R2 — Read-Only Summary Fields

Seven fields MUST be displayed as read-only and pre-populated on mount. The user MUST NOT be able to edit any of them. Values MUST match those from prior forms or the API.

| Field           | Source                                          |
|-----------------|-------------------------------------------------|
| callID          | INGRESO store / route params                    |
| custmrName      | INGRESO store / route params                    |
| Vehiculo        | INGRESO store / route params                    |
| U_PATENTE       | INGRESO store / route params                    |
| FechaHoraCierre | Generated at page load (current ISO timestamp)  |
| EstadoVidrio    | ENTREGA store (`inputVidrio01` display value)   |
| Tecnico         | CONTROL store (QA technician name)              |

If a value is unavailable from any source, the field MUST display "—" as placeholder.

#### Scenario: S11 — User attempts to edit a read-only field

- GIVEN the form is fully rendered
- WHEN the user clicks on any read-only summary field
- THEN the value MUST remain unchanged

#### Scenario: S12 — Read-only field shows disabled visual state

- GIVEN the form is fully rendered
- WHEN the user inspects any read-only summary field
- THEN the field MUST render with a disabled/readonly visual style (no cursor, grayed)

---

### Requirement: R3 — Editable Closure Fields

Two editable fields MUST be present:

| Field               | Type     | Required | Constraints           |
|---------------------|----------|----------|-----------------------|
| `NotasCierre`       | textarea | No       | max 500 chars         |
| `confirmacionCierre`| checkbox | Yes      | must be `true` to submit |

Validation errors MUST be shown inline beneath each field.

#### Scenario: S4 — User types in NotasCierre textarea → auto-save fires after 2s

- GIVEN the form is mounted and the user begins typing in `NotasCierre`
- WHEN 2 seconds pass without further keystrokes (debounce elapsed)
- THEN the draft MUST be saved to `localStorage['draft:cierre:{callID}']`
- AND the auto-save indicator MUST update to show "Guardado a las HH:MM"

#### Scenario: S5 — User checks confirmacionCierre → Submit button enabled

- GIVEN the form is rendered and `confirmacionCierre` is unchecked
- WHEN the user checks `confirmacionCierre`
- THEN the "Cerrar Solicitud" button MUST become enabled (no longer disabled)

#### Scenario: S6 — User unchecks confirmacionCierre → Submit button disabled

- GIVEN `confirmacionCierre` is checked and the submit button is enabled
- WHEN the user unchecks `confirmacionCierre`
- THEN the "Cerrar Solicitud" button MUST become disabled again

---

### Requirement: R4 — Form Submission

When `confirmacionCierre` is `true`, submitting the form MUST POST to `/api/sbo9/cierre/submit` with the full payload. On success the page MUST show a confirmation message and navigation buttons. On error the page MUST stay mounted and allow retry.

**Submit payload**:
```
{ callID, custmrName, Vehiculo, U_PATENTE, FechaHoraCierre, EstadoVidrio, Tecnico, NotasCierre, confirmacionCierre }
```

**Success response**: `{ success: true, cierreId: "CIERRE-..." }`
**Error response**: `{ success: false, message: "error description" }`

#### Scenario: S7 — Submit succeeds → confirmation message + navigation buttons shown

- GIVEN `confirmacionCierre` is checked and all fields are valid
- WHEN the user clicks "Cerrar Solicitud"
- THEN a POST MUST be sent to `/api/sbo9/cierre/submit`
- AND on `{ success: true }` the page MUST display "¡Solicitud cerrada exitosamente!"
- AND two buttons MUST appear: "Nueva Solicitud" (routes to `/ingreso`) and "Ir a Dashboard" (routes to `/`)

#### Scenario: S8 — Submit button disabled when confirmacionCierre unchecked

- GIVEN `confirmacionCierre` is unchecked
- WHEN the user inspects the "Cerrar Solicitud" button
- THEN the button MUST be disabled and MUST NOT trigger a POST on click

#### Scenario: S9 — Submit fails → error shown, retry allowed

- GIVEN `confirmacionCierre` is checked
- WHEN the POST to `/api/sbo9/cierre/submit` returns `{ success: false, message: "..." }`
- THEN the page MUST display the API error message
- AND the form MUST remain mounted
- AND the "Cerrar Solicitud" button MUST remain actionable for retry

#### Scenario: S10 — Success → user clicks "Nueva Solicitud" → routes to /ingreso

- GIVEN the success confirmation is displayed
- WHEN the user clicks "Nueva Solicitud"
- THEN the router MUST navigate to `/ingreso`
- AND the form store MUST be reset

---

### Requirement: R5 — Auto-Save Draft

Field changes to `NotasCierre` MUST trigger a 2-second debounce auto-save to `localStorage['draft:cierre:{callID}']`. On page load the store MUST restore from localStorage first; if no draft exists it MUST fall back to API or leave fields empty.

*(Scenarios S2, S3, S4 cover this requirement — see above.)*

---

### Requirement: R6 — Data Dependencies & Cross-Store Loading

The page MUST read context data from prior phase stores or URL params. If a cross-store value is unavailable after all fallbacks, the field MUST display "—".

| Data           | Primary Source         | Fallback          |
|----------------|------------------------|-------------------|
| callID         | INGRESO store          | URL params        |
| custmrName     | INGRESO store          | URL params        |
| Vehiculo       | INGRESO store          | URL params        |
| U_PATENTE      | INGRESO store          | URL params        |
| EstadoVidrio   | ENTREGA store          | URL params        |
| Tecnico        | CONTROL store          | URL params        |
| FechaHoraCierre| Generated on mount     | —                 |

*(S1, S11, S12 cover read-only enforcement; S3 covers API fallback.)*

---

## Validation Schema (Zod)

```ts
cierreSchema = z.object({
  // Read-only — optional for validation, pre-populated on mount
  callID:          z.string().optional(),
  custmrName:      z.string().optional(),
  Vehiculo:        z.string().optional(),
  U_PATENTE:       z.string().optional(),
  FechaHoraCierre: z.string().optional(), // ISO timestamp
  EstadoVidrio:    z.string().optional(),
  Tecnico:         z.string().optional(),

  // Editable
  NotasCierre:         z.string().max(500).optional(),
  confirmacionCierre:  z.boolean().refine(val => val === true, {
    message: "Debes confirmar para cerrar la solicitud",
  }),
})
```

---

## API Contract (Stubs — Phase 3 integration)

| Endpoint                          | Method | Description        |
|-----------------------------------|--------|--------------------|
| `/api/sbo9/cierre/draft`          | POST   | Save draft         |
| `/api/sbo9/cierre/submit`         | POST   | Submit closure     |

**Success**: `{ success: true, cierreId: "CIERRE-..." }`
**Error**: `{ success: false, message: "error description" }`

---

## Scenario Coverage Summary

| ID  | Description                                         | Req  | Type        |
|-----|-----------------------------------------------------|------|-------------|
| S1  | Page loads, all 7 read-only fields visible          | R1, R2 | Happy path |
| S2  | Restores NotasCierre from localStorage draft        | R1, R5 | Happy path |
| S3  | API fallback when no draft found                    | R1, R5 | Edge case  |
| S4  | NotasCierre auto-saves after 2s debounce            | R3, R5 | Happy path |
| S5  | Checkbox checked → submit enabled                   | R3    | Happy path |
| S6  | Checkbox unchecked → submit disabled                | R3    | Edge case  |
| S7  | Submit succeeds → confirmation + nav buttons        | R4    | Happy path |
| S8  | Submit blocked when checkbox unchecked              | R4    | Edge case  |
| S9  | Submit fails → error shown, retry allowed           | R4    | Error state|
| S10 | "Nueva Solicitud" button routes to /ingreso         | R4    | Happy path |
| S11 | User cannot edit read-only fields                   | R2    | Edge case  |
| S12 | Read-only fields show disabled visual state         | R2    | Edge case  |
