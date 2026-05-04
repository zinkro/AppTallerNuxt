# CONTROL Form — Component Guide & API Reference

## Overview

The CONTROL form is the second step in the AppTaller workflow (Ingreso → **Control** → Entrega). It is a 2-step QA inspection form with **18 fields**:

- **Step 1 (Identificación)**: 7 read-only fields pre-populated from SAP
- **Step 2 (Control QA)**: 9 binary checks + 1 ADAS radio + 1 mandatory photo

No signature pad or drawing diagram is used in this form.

---

## Component Hierarchy

```
pages/control.vue
└── FormContainer (stepper, 2 steps)
    ├── Step 1 (Identificación)
    │   └── FormFieldText × 7 (all readonly)
    │       callID, custmrName, Vehiculo, U_PATENTE,
    │       TipoServicio, U_TIPOVIDRIO, Aseguradora
    └── Step 2 (Control QA)
        ├── FormFieldRadio × 9 (binary: check / ninguno)
        │   inputControl01 – inputControl09
        ├── FormFieldRadio × 1 (ADAS: si / n-a / no)
        │   inputControl10
        └── PhotoUpload × 1 (mandatory, 1 file)
            FotoTablero
```

---

## Form Structure

### Step 1 — Identificación (7 fields, all read-only)

These fields are pre-populated from the SAP call record on mount. The user cannot edit them.

| Field | Label | Source |
|-------|-------|--------|
| `callID` | Llamada ID | SAP call ID |
| `custmrName` | Nombre Cliente | SAP customer name |
| `Vehiculo` | Vehículo | SAP vehicle description |
| `U_PATENTE` | Patente | SAP license plate |
| `TipoServicio` | Tipo de Servicio | SAP service type |
| `U_TIPOVIDRIO` | Tipo de Vidrio | SAP glass type |
| `Aseguradora` | Aseguradora | SAP insurer |

### Step 2 — Control QA (10 radios + 1 photo, all required)

| Field | Label | Options | Type |
|-------|-------|---------|------|
| `inputControl01` | Control 01 | check / ninguno | radio |
| `inputControl02` | Control 02 | check / ninguno | radio |
| `inputControl03` | Control 03 | check / ninguno | radio |
| `inputControl04` | Control 04 | check / ninguno | radio |
| `inputControl05` | Control 05 | check / ninguno | radio |
| `inputControl06` | Control 06 | check / ninguno | radio |
| `inputControl07` | Control 07 | check / ninguno | radio |
| `inputControl08` | Control 08 | check / ninguno | radio |
| `inputControl09` | Control 09 | check / ninguno | radio |
| `inputControl10` | ADAS | si / n-a / no | radio (3-state) |
| `FotoTablero` | Foto Tablero | — | file (JPG/PNG, < 5MB) |

---

## Field Reference Table

| Name | Type | Validation | Required | Step |
|------|------|-----------|----------|------|
| `callID` | text | `z.string().min(1)` | ✅ | 1 |
| `custmrName` | text | `z.string().min(1)` | ✅ | 1 |
| `Vehiculo` | text | `z.string().min(1)` | ✅ | 1 |
| `U_PATENTE` | text | `z.string().min(1)` | ✅ | 1 |
| `TipoServicio` | text | `z.string().min(1)` | ✅ | 1 |
| `U_TIPOVIDRIO` | text | `z.string().min(1)` | ✅ | 1 |
| `Aseguradora` | text | `z.string().min(1)` | ✅ | 1 |
| `inputControl01` | radio | `z.enum(['check','ninguno'])` | ✅ | 2 |
| `inputControl02` | radio | `z.enum(['check','ninguno'])` | ✅ | 2 |
| `inputControl03` | radio | `z.enum(['check','ninguno'])` | ✅ | 2 |
| `inputControl04` | radio | `z.enum(['check','ninguno'])` | ✅ | 2 |
| `inputControl05` | radio | `z.enum(['check','ninguno'])` | ✅ | 2 |
| `inputControl06` | radio | `z.enum(['check','ninguno'])` | ✅ | 2 |
| `inputControl07` | radio | `z.enum(['check','ninguno'])` | ✅ | 2 |
| `inputControl08` | radio | `z.enum(['check','ninguno'])` | ✅ | 2 |
| `inputControl09` | radio | `z.enum(['check','ninguno'])` | ✅ | 2 |
| `inputControl10` | radio | `z.enum(['si','n-a','no'])` | ✅ | 2 |
| `FotoTablero` | file | `z.instanceof(File).optional()` | ✅ | 2 |

---

## How to Add a New QA Check

1. **Add field definition** in `utils/controlFieldDefinitions.ts`:
   ```typescript
   {
     name: 'inputControl11',
     label: 'Control 11',
     type: 'radio',
     step: 2,
     required: true,
     readonly: false,
     options: [{ label: 'Check', value: 'check' }, { label: 'Ninguno', value: 'ninguno' }],
   }
   ```

2. **Add field to Zod step2Schema** in `utils/controlFieldDefinitions.ts`:
   ```typescript
   inputControl11: binaryCheckEnum,
   ```

3. **Add field type to `ControlFormData` interface** in `stores/controlFormStore.ts`:
   ```typescript
   inputControl11: 'check' | 'ninguno' | null
   ```

4. **Add default value** in `defaultFormData()`:
   ```typescript
   inputControl11: null,
   ```

5. **Add to stepErrors step2Fields array** in the store.

6. **Add a test** in `__tests__/stores/controlFormStore.test.ts`.

The `FormFieldRadio` loop in Step 2 template (`v-for="field in step2RadioFields"`) will pick it up automatically.

---

## Auto-save Behavior

| Property | Value |
|----------|-------|
| Debounce | 2 seconds |
| Persistence | `localStorage` key: `draft:control:{callID}` |
| API endpoint | `POST /api/sbo9/control/draft` |
| Retry logic | 3 attempts on failure (handled by `useAutoSave`) |
| Trigger | Any `store.setField()` call via Vue `watch` |

On mount, the page first checks `localStorage` for a draft key. If found, it calls `store.loadDraft()` and skips the API call. If not found, it falls back to `GET /api/sbo9/control/draft`.

---

## DiagramPad / FirmaPad

**Not used.** The CONTROL form only uses radio checks and a photo. No drawing or signature pads are present.

---

## PhotoUpload Details

| Property | Value |
|----------|-------|
| Component | `PhotoUpload` |
| Field name | `FotoTablero` |
| `minFiles` | 1 (mandatory — form cannot submit without a photo) |
| `maxFiles` | 1 |
| Accepted types | JPG, PNG |
| Max size | < 5MB |

---

## API Endpoints

### `POST /api/sbo9/control/draft`

Auto-save draft during form fill.

**Request**: FormData with any subset of the 18 fields.

**Response (success)**:
```json
{ "draftId": "control-{uuid}", "timestamp": "2026-05-04T00:00:00.000Z" }
```

**Response (error)**:
```json
{ "error": "Invalid payload" }
```

### `POST /api/sbo9/control/submit`

Final form submission (multipart, includes photo).

**Request**: FormData with all 18 fields + `FotoTablero` file.

**Response (success)**:
```json
{ "success": true, "controlId": "control-{uuid}" }
```

**Response (error)**:
```json
{ "success": false, "error": "message" }
```

---

## Known Limitations

- **Draft persistence is Phase 3**: The `draft.post.ts` endpoint currently returns a mock response. Real SAP integration is Phase 3.
- **Submit endpoint is Phase 3**: The `submit.post.ts` endpoint currently returns a mock `controlId`. Real SAP document creation is Phase 3.
- **Real sbo9dataapi integration**: Phase 3 will connect the proxy middleware to the actual SAP backend.
- **Photo storage**: `FotoTablero` is accepted by the stub but not yet persisted. Phase 3 adds file storage.

---

## Future Improvements

| Phase | Work |
|-------|------|
| Phase 2C | Entrega form (15 fields, similar patterns) |
| Phase 3 | Real backend integration via sbo9dataapi proxy, JWT auth, file storage |
| Phase 4 | PDF generation from Control QA data |

---

**Date**: 2026-05-04  
**Status**: ✅ Phase 2B complete
