# INGRESO Form Component Guide

## Overview

The INGRESO form is a 5-step multi-step form for vehicle intake in the AppTallerNuxt application. It captures identification data from SAP, tablero condition ratings, accessory inventory, exterior inspection photos/diagrams, and a client acceptance signature.

Phase 2A provides the full UI with stub API endpoints. Real backend integration, authentication, and cloud storage are deferred to Phase 3.

---

## Components Used

| Component | Location | Purpose |
|-----------|----------|---------|
| `FormContainer` | `components/form/FormContainer.vue` | Multi-step orchestrator with step navigation |
| `FormFieldText` | `components/form/FormFieldText.vue` | Text/email input with label |
| `FormFieldCheckbox` | `components/form/FormFieldCheckbox.vue` | Single boolean checkbox |
| `FormFieldRadio` | `components/form/FormFieldRadio.vue` | Radio group (tri-state: si/ninguno/no) |
| `FormFieldRange` | `components/form/FormFieldRange.vue` | Numeric range slider (0–10) |
| `DiagramPad` | `components/form/DiagramPad.vue` | Canvas-based damage diagram |
| `FirmaPad` | `components/form/FirmaPad.vue` | Signature capture canvas |
| `PhotoUpload` | `components/form/PhotoUpload.vue` | File upload with preview & validation |

---

## Form Structure

### Step 1: Identificación (Read-Only)

13 fields populated from SAP (all `readonly`):

| Field | Type | Description |
|-------|------|-------------|
| `docEntry` | string | SAP document entry ID |
| `docStatus` | string | Document status |
| `docType` | string | Document type |
| `placa` | string | Vehicle license plate |
| `marca` | string | Vehicle brand |
| `modelo` | string | Vehicle model |
| `anio` | string | Vehicle year |
| `color` | string | Vehicle color |
| `km` | string | Kilometer reading |
| `propietario` | string | Owner name |
| `telefono` | string | Owner phone |
| `email` | string | Owner email |
| `observaciones` | string | General observations |

### Step 2: Tablero

| Field | Type | Description |
|-------|------|-------------|
| `tableroCondicion` | number (0–10) | Dashboard condition rating |
| `tableroLimpieza` | number (0–10) | Dashboard cleanliness rating |
| `tablerodanos` | number (0–10) | Dashboard damage rating |
| `tableroFoto` | File | Mandatory dashboard photo |
| DiagramPad | canvas | Vehicle interior diagram |

### Step 3: Accesorios

15 tri-state radio fields stored under `form.accesorios`:

- `rueda_repuesto`, `gato_hidraulico`, `llave_rueda`, `triangulo`, `kit_carretera`
- `radio`, `antena`, `encendedor`, `tapetes`, `manija_palanca`
- `parasol`, `espejo_retrovisor`, `espejo_lateral_izq`, `espejo_lateral_der`, `otros_accesorios`

Each can be set to `'si'`, `'ninguno'`, or `'no'`.

Optional comments per field stored in `form.accesorioComentarios[key]`.

### Step 4: Inspección Exterior

| Field | Type | Description |
|-------|------|-------------|
| `inspeccionGolpes` | boolean | Has dents/damage |
| `inspeccionRayones` | boolean | Has scratches |
| `inspeccionCristal` | boolean | Glass damage |
| `inspeccionOtros` | boolean | Other damage |
| DiagramPad (carrocería) | canvas | Body damage diagram |
| DiagramPad (parabrisas) | canvas | Windshield damage diagram |
| PhotoUpload × 3 | File | Inspection photos |

### Step 5: Aceptación

| Field | Type | Description |
|-------|------|-------------|
| `aceptacionEmail` | string (email) | Client email |
| `aceptacionNombre` | string | Client name |
| FirmaPad | canvas | Client signature |

---

## Store: `ingresoFormStore`

Pinia store managing form state. Location: `stores/ingresoFormStore.ts`.

### State

```typescript
interface IngresoFormState {
  form: {
    // Step 1 — Identificación
    docEntry: string
    docStatus: string
    docType: string
    placa: string
    marca: string
    modelo: string
    anio: string
    color: string
    km: string
    propietario: string
    telefono: string
    email: string
    observaciones: string

    // Step 2 — Tablero
    tableroCondicion: number   // 0–10
    tableroLimpieza: number    // 0–10
    tablerodanos: number       // 0–10
    tableroFoto: File | null

    // Step 3 — Accesorios
    accesorios: Record<string, 'si' | 'ninguno' | 'no' | null>
    accesorioComentarios: Record<string, string>

    // Step 4 — Inspección Exterior
    inspeccionGolpes: boolean
    inspeccionRayones: boolean
    inspeccionCristal: boolean
    inspeccionOtros: boolean

    // Step 5 — Aceptación
    aceptacionEmail: string
    aceptacionNombre: string
  }
  validationErrors: Record<string, string>
  touchedFields: Set<string>
  isDirty: boolean
  currentStep: number
  autoSaveError: string | null
}
```

### Actions

```typescript
const store = useIngresoFormStore()

// Set any top-level field
store.setField('docEntry', 'DOC-123')
store.setField('tableroCondicion', 7)

// Set nested fields with dot-notation
store.setField('accesorios.rueda_repuesto', 'si')
store.setField('accesorioComentarios.rueda_repuesto', 'sin desgaste')

// Validate a specific field (uses zod schema)
store.validateField('tableroCondicion')

// Reset entire form to initial state
store.resetForm()
```

### Getters

```typescript
// Returns true after any field has been modified
store.isDirty

// Current validation errors map
store.validationErrors

// Current active step (0–4)
store.currentStep
```

---

## Validation

Uses `vee-validate` + `zod` for client-side validation. Schema defined in `utils/ingresoFieldDefinitions.ts`.

### Validation Rules

| Field | Rule |
|-------|------|
| `aceptacionEmail` | Required, valid email format |
| `tableroCondicion` | Number, min 0, max 10 |
| `tableroLimpieza` | Number, min 0, max 10 |
| `tablerodanos` | Number, min 0, max 10 |
| `placa` | Required string |

Phase 3 will add: signature required, photo required, step-level validation gates.

---

## Auto-Save

Form auto-saves to `/api/sbo9/ingreso/draft` via the `useAutoSave` composable:

```typescript
const { debouncedSave, autoSaveError, lastSaveTime } = useAutoSave(
  () => formStore.form,        // data getter
  '/api/sbo9/ingreso/draft',   // endpoint
  2000,                        // debounce ms
)

// Watch form changes
watch(() => formStore.form, () => debouncedSave(), { deep: true })
```

- Triggered by any field change (debounced 2s)
- Retries on failure (up to 3 attempts, configurable)
- Error message shown via `autoSaveError` reactive ref
- Last save timestamp shown via `lastSaveTime` reactive ref

Auto-save status is displayed at the bottom of the page when active or errored.

---

## Canvas Components

### DiagramPad

Background image support for damage diagrams. Used in Step 2 (interior) and Step 4 (body, windshield).

```vue
<DiagramPad
  label="Diagrama Carrocería"
  bg-image="carroceria"
/>
```

### FirmaPad

Signature pad — same as DiagramPad but no background image. Required in Step 5.

```vue
<FirmaPad label="Firma del Cliente" />
```

### `useDrawingCanvas` Composable

Both components share this composable:

```typescript
const canvas = useDrawingCanvas(canvasRef, {
  bgImage: 'https://example.com/car.png',  // optional
  color: '#000',
  thickness: 2,
})

// Bind to mouse/touch events
canvas.draw(event)

// Undo last stroke
canvas.undo()

// Clear canvas
canvas.clear()

// Export canvas as PNG Blob
const blob = await canvas.exportBlob()
```

---

## File Uploads

`PhotoUpload` component validates before accepting:

- **File type**: JPG or PNG only
- **File size**: max 5 MB
- Shows thumbnail preview of selected file
- Allows removing the selected file before submit

```vue
<PhotoUpload
  label="Foto Tablero"
  @change="formStore.setField('tableroFoto', $event)"
/>
```

---

## Page: `pages/ingreso.vue`

Entry point for the INGRESO form. Responsibilities:

1. Mount `FormContainer` with 5-step configuration
2. Load draft on mount (`/api/sbo9/ingreso/draft` GET)
3. Wire auto-save watcher
4. Call `/api/sbo9/ingreso/submit` POST on form submission
5. Redirect to `/control` on success (2s delay)

```typescript
// Exposed for testing
defineExpose({ handleSubmit })
```

---

## API Endpoints (Stubs — Phase 3 will implement real logic)

### `POST /api/sbo9/ingreso/draft`

Saves form draft. Accepts any partial form payload. Returns `{ ok: true }`.

### `GET /api/sbo9/ingreso/draft`

Retrieves saved draft. Returns the form payload or `null`.

### `POST /api/sbo9/ingreso/submit`

Submits final form. Returns `{ success: true, docId: string, message: string }`.

---

## Adding New Fields

1. **`utils/ingresoFieldDefinitions.ts`**:
   - Add `FieldDefinition` entry to `fieldDefinitions` array
   - Set correct `step` number (1–5) and `type`
   - Update `ingresoFormSchema` zod object with validation rule

2. **`stores/ingresoFormStore.ts`**:
   - Add field to the `form` initial state
   - Update the `IngresoForm` interface type

3. **`pages/ingreso.vue`**:
   - Add the field component in the appropriate `#step-N` slot

4. **Write tests** for the new field in `__tests__/stores/ingresoFormStore.test.ts` and `__tests__/flows/ingreso-workflow.test.ts`

---

## Phase 3 Deferred Work

This Phase 2A form is a **stub for Phase 3**. The following is NOT yet implemented:

| Feature | Phase 3 Plan |
|---------|-------------|
| Real JWT authentication | `server/api/sbo9/_middleware.ts` will validate token |
| File upload to cloud | MinIO/S3 integration in submit endpoint |
| sbo9dataapi integration | Real SAP document creation via `sbo9dataapi` |
| PDF generation | Form data → PDF via server-side renderer |
| Database persistence | PostgreSQL via Prisma (not just in-memory draft) |
| Toast notifications | `useToast` composable for user feedback |
| Step-level validation | `useFormValidation` per-step gate in `canProceedToStep` |

---

## Troubleshooting

### Canvas not drawing

- Check that `canvasRef` is properly bound with `ref="canvasRef"`
- Verify `ResizeObserver` is supported in the test environment (mock if needed)
- Check browser console for `Cannot read properties of null` — canvas ref not ready

### Photos not uploading

- Verify file size < 5 MB (component rejects silently if too large)
- Confirm file type is `image/jpeg` or `image/png`
- Phase 3: check file storage backend is configured

### Auto-save not working

- Check network tab for `POST /api/sbo9/ingreso/draft` requests
- If `autoSaveError` is shown, check server logs
- Clear `localStorage` if draft state is corrupt

### Tests failing after page changes

- Run `npm run test -- ingreso` to isolate ingreso-related tests
- Ensure `vi.mock('@/composables/useAutoSave', ...)` is at the top of any page test
- Use `vi.useFakeTimers()` before testing redirect timeout behavior

---

## Testing

```bash
# Run all tests
npm run test

# Run only ingreso-related tests
npm run test -- ingreso

# Run with coverage
npm run test -- --coverage

# Interactive test UI
npm run test:ui
```

### Test Files

| File | What It Tests |
|------|-------------|
| `__tests__/stores/ingresoFormStore.test.ts` | Store state, setField, validateField, resetForm |
| `__tests__/pages/ingreso.test.ts` | Page mount, draft load, submit, redirect |
| `__tests__/flows/ingreso-workflow.test.ts` | Full workflow integration (32 tests) |
| `__tests__/components/form/FormContainer.test.ts` | Step navigation, submit emit |
| `__tests__/composables/useAutoSave.test.ts` | Auto-save debounce, retry, error |
| `__tests__/composables/useDrawingCanvas.test.ts` | Canvas draw, undo, clear, export |

Coverage target: **> 85%** across all Phase 2A files.
