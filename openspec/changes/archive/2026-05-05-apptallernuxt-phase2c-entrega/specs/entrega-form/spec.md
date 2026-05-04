# ENTREGA Form Specification

**Change**: apptallernuxt-phase2c-entrega | **Date**: 2026-05-04 | **Type**: New Capability

---

## Purpose

Delivery receipt form — final workflow step. Client signs delivery confirmation. 12 fields, 1 step, 100% reuse of Phase 2B components.

---

## Phase Comparison

| Aspect              | INGRESO        | CONTROL      | ENTREGA       |
|---------------------|----------------|--------------|---------------|
| Fields              | 39             | 18           | 12            |
| Steps               | 5              | 2            | 1             |
| Signature           | No             | Yes          | Yes           |
| Conditional logic   | No             | No           | Yes (firma)   |
| RUT validation      | No             | No           | Yes           |
| New components      | Many           | 3            | 0             |
| Risk                | High           | Medium       | Low           |

---

## Requirements

### Requirement: R1 — Form Page & Layout

The page MUST render a single-step form (no wizard). It MUST display a read-only header (callID, custmrName, Vehiculo, U_PATENTE, U_NSINIESTRO, Aseguradora) and an editable section with 7 fields. The submit button MUST be disabled until validation passes. An auto-save status indicator MUST be visible at all times.

#### Scenario: S1 — Form loads from localStorage draft

- GIVEN a `localStorage['draft:entrega:{callID}']` entry exists for the current callID
- WHEN the entrega page mounts
- THEN the form MUST pre-populate all editable fields from the draft
- AND the auto-save indicator MUST show the last saved timestamp

#### Scenario: S2 — Form loads from API fallback

- GIVEN no localStorage draft exists for the current callID
- WHEN the entrega page mounts
- THEN the form MUST load read-only header values from route params or the store
- AND all editable fields MUST be empty

#### Scenario: S4 — Auto-save status shows last save time

- GIVEN the user has made any field change
- WHEN the 2-second debounce fires
- THEN the auto-save indicator MUST update to show "Guardado a las HH:MM"

---

### Requirement: R2 — Read-Only Identification Fields

Six fields (callID, custmrName, Vehiculo, U_PATENTE, U_NSINIESTRO, Aseguradora) MUST be displayed as read-only. The user MUST NOT be able to edit them. Values MUST match those passed via route params or the localStorage draft.

#### Scenario: S3 — Read-only fields display with correct SAP values

- GIVEN the page receives callID, custmrName, Vehiculo, U_PATENTE via route params or store
- WHEN the form renders
- THEN all six header fields MUST display the correct values
- AND they MUST appear disabled (no editable input state)

#### Scenario: S18 — User attempts to edit read-only field

- GIVEN the form is fully rendered
- WHEN the user clicks on any read-only header field
- THEN the value MUST remain unchanged

#### Scenario: S19 — Read-only field shows disabled visual state

- GIVEN the form is fully rendered
- WHEN the user inspects a read-only field
- THEN the field MUST render with a disabled/readonly visual style (no cursor, grayed)

---

### Requirement: R3 — Editable Reception Fields

`NombreRecepcion` MUST be text, required, min 2 chars. `RutRecepcion` MUST be text, required, Chilean RUT format (`XX.XXX.XXX-X`). `EmailRecepcion` MUST be text, optional, valid email format if provided. Inline validation errors MUST be shown on blur or submit attempt.

#### Scenario: S5 — User enters NombreRecepcion → auto-saves

- GIVEN the form is displayed
- WHEN the user types into NombreRecepcion and pauses 2 seconds
- THEN the draft MUST be written to `localStorage['draft:entrega:{callID}']`

#### Scenario: S6 — User leaves RutRecepcion empty → inline error

- GIVEN the form is displayed
- WHEN the user focuses then blurs RutRecepcion without entering a value
- THEN an inline error "RutRecepcion is required" MUST appear below the field

#### Scenario: S7 — User enters invalid RUT format → validation error

- GIVEN the user enters "12345678" (no dots/dash) in RutRecepcion
- WHEN focus leaves the field
- THEN an inline error "Formato RUT inválido (ej: 12.345.678-9)" MUST appear

---

### Requirement: R4 — Vidrio & Availability Options

`inputVidrio01` MUST be a radio group, required, with exactly 3 options: `co` (Conforme Original), `cc` (Conforme Copia), `re` (Rechazado). `inputClienteNoDisponible01` MUST be a checkbox, optional. When the checkbox is checked, the signature field MUST become optional.

#### Scenario: S8 — clienteNoDisponible checked → signature optional

- GIVEN the form is displayed with canvasFirma required
- WHEN the user checks inputClienteNoDisponible01
- THEN the canvasFirma field MUST be marked optional
- AND no signature validation error MUST appear on submit

#### Scenario: S10 — clienteNoDisponible unchecked → signature required again

- GIVEN the user previously checked inputClienteNoDisponible01
- WHEN the user unchecks it
- THEN canvasFirma MUST be required again
- AND attempting to submit without a signature MUST block submission

---

### Requirement: R5 — Signature Capture

`canvasFirma` MUST use the existing `FirmaPad` component. It MUST be required unless `inputClienteNoDisponible01` is checked. The Zod schema MUST use `.superRefine()` to express this conditional rule.

#### Scenario: S9 — Submit without signature when required → blocked

- GIVEN inputClienteNoDisponible01 is unchecked
- WHEN the user attempts to submit without drawing a signature
- THEN submission MUST be blocked
- AND an error "Firma requerida" MUST appear near canvasFirma

#### Scenario: S13 — Submit with incomplete signature blocked

- GIVEN inputClienteNoDisponible01 is unchecked AND canvasFirma is empty
- WHEN the submit button is clicked
- THEN the API call MUST NOT be made
- AND the field error MUST be displayed

---

### Requirement: R6 — Photo Documentation

`FotoEntrega` MUST use the existing `PhotoUpload` component. It MUST be optional (0 or more photos). Accepted types: JPG, PNG, WebP. The field MUST support adding and removing individual photos before submission.

#### Scenario: S16 — User uploads photo

- GIVEN the form is displayed
- WHEN the user selects an image file via PhotoUpload
- THEN the photo MUST be added to the FotoEntrega array
- AND a thumbnail preview MUST appear

#### Scenario: S17 — User removes photo

- GIVEN one or more photos exist in FotoEntrega
- WHEN the user removes a photo
- THEN that photo MUST be removed from the array
- AND its thumbnail MUST disappear

#### Scenario: S14 — Submit with optional photo skipped → success

- GIVEN all required fields are valid and no photo is attached
- WHEN the user submits the form
- THEN the submission MUST succeed with FotoEntrega as empty array

#### Scenario: S15 — Submit with multiple photos

- GIVEN the user has added 3 photos
- WHEN the form is submitted
- THEN the payload MUST include all 3 photos in the FotoEntrega array

---

### Requirement: R7 — Auto-Save & Submission

Field changes MUST trigger a 2-second debounce auto-save to `localStorage['draft:entrega:{callID}']`. On submit, the form MUST POST to `/api/sbo9/entrega/submit`. Success MUST redirect to `/cierre`. Failure MUST display the API error message and allow retry without clearing the form.

#### Scenario: S11 — Submit succeeds → redirect to /cierre

- GIVEN all required fields are valid
- WHEN the user clicks submit
- THEN a POST to `/api/sbo9/entrega/submit` MUST be made with the full payload
- AND on `{ success: true }` the router MUST navigate to `/cierre`

#### Scenario: S12 — Submit fails → error shown, form remains

- GIVEN the API returns `{ success: false, message: 'SAP unavailable' }`
- WHEN the submit response is received
- THEN the error message MUST be displayed to the user
- AND the form MUST remain open with all field values intact

---

## Zod Schema

```ts
const entregaSchema = z.object({
  // Read-only (pre-populated, optional for schema validation)
  callID: z.string().optional(),
  custmrName: z.string().optional(),
  Vehiculo: z.string().optional(),
  U_PATENTE: z.string().optional(),
  U_NSINIESTRO: z.string().optional(),
  Aseguradora: z.string().optional(),

  // Editable — required
  NombreRecepcion: z.string().min(2, 'Mínimo 2 caracteres'),
  RutRecepcion: z.string().refine(validateRut, 'Formato RUT inválido (ej: 12.345.678-9)'),
  inputVidrio01: z.enum(['co', 'cc', 're']),

  // Editable — optional
  EmailRecepcion: z.string().email().optional().or(z.literal('')),
  inputClienteNoDisponible01: z.boolean().default(false),
  canvasFirma: z.instanceof(HTMLCanvasElement).optional(),
  FotoEntrega: z.array(z.instanceof(File)).optional(),
}).superRefine((data, ctx) => {
  if (!data.inputClienteNoDisponible01 && !data.canvasFirma) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['canvasFirma'],
      message: 'Firma requerida si el cliente está disponible',
    })
  }
})
```

---

## API Contract

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/sbo9/entrega/draft` | POST | Auto-save draft (stub) |
| `/api/sbo9/entrega/submit` | POST | Final submission (stub) |

**Payload**:
```json
{
  "callID": "string",
  "custmrName": "string",
  "Vehiculo": "string",
  "U_PATENTE": "string",
  "U_NSINIESTRO": "string",
  "Aseguradora": "string",
  "NombreRecepcion": "string",
  "RutRecepcion": "string",
  "EmailRecepcion": "string | null",
  "inputVidrio01": "co | cc | re",
  "inputClienteNoDisponible01": "boolean",
  "canvasFirma": "base64 string | null",
  "FotoEntrega": "File[] (multipart)"
}
```

**Success**: `{ success: true, entregaId: 'ENTR-...' }` → redirect `/cierre`  
**Error**: `{ success: false, message: 'string' }` → show error, retain form

---

## Mobile Breakpoints

Per project rules, the form MUST be tested and functional at 360px, 512px, 768px, and 1024px.

---

## Scenarios Index

| ID  | Description | Req |
|-----|-------------|-----|
| S1  | Load from localStorage draft | R1 |
| S2  | Load from API fallback | R1 |
| S3  | Read-only fields show correct SAP values | R2 |
| S4  | Auto-save indicator shows last save time | R1 |
| S5  | NombreRecepcion change triggers auto-save | R3 |
| S6  | Empty RutRecepcion → inline error | R3 |
| S7  | Invalid RUT format → validation error | R3 |
| S8  | clienteNoDisponible checked → firma optional | R4 |
| S9  | Submit without firma (required) → blocked | R5 |
| S10 | clienteNoDisponible unchecked → firma required | R4 |
| S11 | Submit succeeds → redirect /cierre | R7 |
| S12 | Submit fails → error shown, form intact | R7 |
| S13 | Submit with empty firma (no clienteNoDisponible) → blocked | R5 |
| S14 | Submit without photo → success | R6 |
| S15 | Submit with multiple photos → all in payload | R6 |
| S16 | Upload photo → thumbnail shown | R6 |
| S17 | Remove photo → removed from array | R6 |
| S18 | Click read-only field → no change | R2 |
| S19 | Read-only field has disabled visual state | R2 |
