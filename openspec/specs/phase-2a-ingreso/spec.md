# Phase 2a — Ingreso de Vehículos

Fase de registro inicial del vehículo al ingresar al taller. Captura identificación, condición del tablero, accesorios, inspección exterior, y aceptación del cliente.

## Metadata

- **Status**: pending
- **Priority**: P0
- **Owner**: Developer
- **Created**: 2026-05-07
- **Dependencies**: phase-1-setup

---

### Requirement: R1 — Multi-Step Form Layout

The ingreso page MUST display a multi-step form with 5 sequential steps and progress indication.

`pages/ingreso.vue` MUST use `FormContainer` component wrapping all 5 steps.  
The form MUST show a progress indicator displaying current step number and total steps (e.g., "Step 2 of 5").  
Each step MUST be navigable only after the previous step is valid.  
The form MUST display a summary before final submission.

#### Scenario: Form displays 5 steps

- GIVEN the user navigates to `/ingreso`
- WHEN the page loads
- THEN 5 steps are visible in the progress indicator
- AND each step renders its specific fields

#### Scenario: Steps are sequential

- GIVEN the user is on Step 1
- WHEN Step 1 has invalid or empty required fields
- THEN the user cannot proceed to Step 2
- AND the "Next" button is disabled

---

### Requirement: R2 — Step 1: Identificación

Step 1 MUST capture vehicle identification fields.

The following fields MUST be present:
- Patente (license plate) — required, text
- Marca (brand) — required, text
- Modelo (model) — required, text
- Año (year) — required, number
- Color — required, text
- Kilometraje (mileage) — required, number
- N chassis — readonly, auto-populated or manual entry
- Motor número — readonly or optional

#### Scenario: Required fields validation

- GIVEN the user is on Step 1
- WHEN a required field is empty
- THEN the field displays a validation error
- AND the user cannot proceed to Step 2

#### Scenario: Chassis number is read-only

- GIVEN the N chassis field exists
- WHEN the page loads
- THEN the field is marked as readonly OR auto-populated from a lookup

---

### Requirement: R3 — Step 2: Tablero

Step 2 MUST capture the dashboard/console condition.

The following fields MUST be present (scale 0-10):
- Condición — range slider (0-10)
- Limpieza — range slider (0-10)
- Daños — range slider (0-10)

The following components MUST be present:
- Foto Tablero — photo upload, required
- Diagrama Tablero — interactive diagram for marking damage areas

#### Scenario: Dashboard photos captured

- GIVEN the user is on Step 2
- WHEN a photo is uploaded
- THEN the photo is stored in the form state
- AND displayed as a thumbnail preview

#### Scenario: Damage diagram interaction

- GIVEN the Diagrama Tablero component is rendered
- WHEN the user clicks/taps on areas
- THEN those areas are highlighted as damaged

---

### Requirement: R4 — Step 3: Accesorios

Step 3 MUST capture presence/absence of vehicle accessories.

For each accessory, the user MUST select one option:
- Estado de cargas (charging status)
- Gata (jack)
- Herramientas
- Llave de ruedas
- Triángulos
- Extintor
- Alfombras
- Radios / GPS
- Otros

Each accessory MUST have options: Sí/No/NA (no aplica).

#### Scenario: Accessory checklist displayed

- GIVEN the user is on Step 3
- WHEN the step renders
- THEN all accessories are visible with radio button options

---

### Requirement: R5 — Step 4: Inspección Exterior

Step 4 MUST capture exterior damage documentation.

The following diagrams MUST be present:
- Diagrama Carrocería — body diagram
- Diagrama Parabrisas — windshield diagram

The following photo uploads MUST be present:
- Foto Inspección 1 — required
- Foto Inspección 2 — required
- Foto Inspección 3 — optional

#### Scenario: Exterior photos captured

- GIVEN the user uploads inspection photos
- THEN each photo is stored with a timestamp
- AND displayed as a preview

---

### Requirement: R6 — Step 5: Aceptación

Step 5 MUST capture customer acceptance and signature.

The following fields MUST be present:
- Email — required, email validation
- Nombre — required, text
- Firma — signature pad, required

The summary of all previous steps MUST be displayed before the signature.

#### Scenario: Customer signs

- GIVEN the user reaches Step 5
- WHEN the Firma Pad component is rendered
- THEN the user can draw a signature
- AND the signature is captured as image data

#### Scenario: Form summary displayed

- GIVEN Step 5 is rendered
- THEN a summary of Steps 1-4 data is visible
- AND the customer can review before accepting

---

### Requirement: R7 — Form Submission

Upon submission, the form data MUST be sent to the backend.

The submit button MUST be labeled "Registrar Ingreso" or similar.  
While submitting, a loading state MUST be displayed.  
On success, the user MUST be redirected to `/control` or shown a success message.  
On error, an error message MUST be displayed with retry option.

#### Scenario: Successful submission

- GIVEN all 5 steps are valid
- WHEN the user clicks "Registrar Ingreso"
- AND the submission succeeds
- THEN the user is redirected to `/control`
- AND a success toast is displayed

#### Scenario: Failed submission

- GIVEN the submission fails
- WHEN the API returns an error
- THEN an error message is displayed
- AND the user can retry

---

### Requirement: R8 — Auto-Save

The form MUST auto-save progress to prevent data loss.

Every field change MUST trigger a debounced auto-save (300-500ms).  
The auto-save status MUST be visible to the user.  
On page reload, the form MUST restore previously auto-saved data.

#### Scenario: Auto-save triggers

- GIVEN the user modifies a field
- WHEN 300ms pass without additional input
- THEN the form data is saved to storage

#### Scenario: Data restored on reload

- GIVEN the user previously auto-saved
- WHEN the user returns to `/ingreso`
- THEN the form is populated with saved data

---

### Requirement: R9 — Store Integration

The form MUST use Pinia stores for state management.

`stores/ingresoFormStore` MUST exist and manage all form fields.  
The store MUST have actions: `setField`, `resetForm`, `loadForm`.  
The store MUST persist to localStorage for auto-recovery.

#### Scenario: Store manages form state

- GIVEN a field is modified
- WHEN `setField` is called
- THEN the store updates the field value
- AND triggers reactivity

---

## Components Required

| Component | Purpose | Required |
|-----------|---------|----------|
| FormContainer | Multi-step form wrapper | Yes |
| FormFieldText | Text input field | Yes |
| FormFieldRange | Range slider (0-10) | Yes |
| FormFieldRadio | Radio button group | Yes |
| PhotoUpload | Photo capture | Yes |
| DiagramPad | Interactive damage diagram | Yes |
| FirmaPad | Signature capture | Yes |

## Stores Required

| Store | Purpose |
|-------|---------|
| ingresoFormStore | Manages all form fields |

## Composables Required

| Composable | Purpose |
|------------|---------|
| useAutoSave | Debounced auto-save |
| useFormValidation | Field validation |
| useFormSequencing | Step navigation |
| useToastNotifier | User notifications |
| useMultiUser | Multi-user support |

## Acceptance Criteria

- [ ] Page loads with 5 steps displayed
- [ ] Step 1 captures identification (Patente, Marca, Modelo, Año, Color, Km)
- [ ] Step 2 captures dashboard condition with photos and diagram
- [ ] Step 3 captures accessory checklist
- [ ] Step 4 captures exterior inspection with diagrams and photos
- [ ] Step 5 captures customer acceptance with signature
- [ ] Form validates each step before allowing progression
- [ ] Auto-save triggers on field changes
- [ ] Form submission sends data to backend
- [ ] Success redirects to `/control`
- [ ] Error displays user-friendly message