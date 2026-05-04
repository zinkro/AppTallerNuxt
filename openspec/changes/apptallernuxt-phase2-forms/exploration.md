# Exploration: Phase 2 FORMULARIOS — AppTallerNuxt

**Change**: apptallernuxt-phase2-forms  
**Date**: 2026-05-03  
**Mode**: Hybrid (openspec + engram)  
**Phase**: Explore  

---

## Current State

Phase 1 SETUP is archived (113/113 tests passing). The project has:
- Nuxt 4.4 + Vuetify 4 + TypeScript stack running
- Docker multi-stage + Nginx SSL ready
- Server API stubs at `/api/sbo9/*`
- Page stubs: `pages/ingreso.vue`, `pages/control.vue`, `pages/entrega.vue` (empty)
- No form implementation yet

Source system (appTallerV2) code is fully available and analyzed.

---

## Affected Areas

- `pages/ingreso.vue` — Replace stub with full 39-field accordion form + 3 diagram pads
- `pages/control.vue` — Replace stub with full 10-field QA checklist + photo upload
- `pages/entrega.vue` — Replace stub with full delivery form + 1 client signature
- `app/components/` — New: `DiagramPad.vue`, `SignaturePad.vue`, reusable field wrappers
- `app/stores/` — New: `ingreso.ts`, `control.ts`, `entrega.ts` (Pinia)
- `app/composables/` — New: `useIngreso.ts`, `useControl.ts`, `useEntrega.ts`
- `server/api/` — New endpoints: `ingreso.post.ts`, `control.post.ts`, `entrega.post.ts`

---

## Forms: Detailed Field Breakdown

### INGRESO Form (39 fields + 3 diagram pads)

Organized in 5 accordion sections (multi-step):

#### Section 1: Identificación del Cliente (13 fields — all read-only from SAP)
| # | Field Name | API Key | Type | R/O | Notes |
|---|-----------|---------|------|-----|-------|
| 1 | callID | callID | text | ✅ | SAP service call ID |
| 2 | Cliente | custmrName | text | ✅ | PII: customer name |
| 3 | Contacto | Contacto | text | ✅ | PII: contact name |
| 4 | Vehículo | Vehiculo | text | ✅ | Vehicle description |
| 5 | Patente | U_PATENTE | text | ⚠️ | Editable if null from SAP |
| 6 | Fecha/Hora Agendada | FechaHoraCita | text | ✅ | Appointment datetime |
| 7 | Técnico | Tecnico | text | ✅ | Assigned technician |
| 8 | Servicio | TipoServicio + U_TIPOVIDRIO | text | ✅ | Service type + glass type |
| 9 | Repuesto | ItemCode + ItemName | text | ✅ | Spare part code + name |
| 10 | Aseguradora | Aseguradora | text | ✅ | Insurance company |
| 11 | Siniestro | U_NSINIESTRO | text | ✅ | Insurance claim number |
| 12 | Deducible a pagar | U_DEDUAPAGAR | number | ✅ | PII: deductible in UF |
| 13 | Observaciones Agendamiento | U_MOTIVO | textarea | ✅ | Scheduling notes |

**Hidden fields** (passed in form, not shown):  
`Tel1`, `Tel2`, `Cel`, `ItemCode`, `ItemName`, `U_VALORCOTIZADO`, `U_DEDUCIBLE`, `U_VALORDEDUAPAGAR`

#### Section 2: Tablero de Control (3 fields + 1 photo)
| # | Field Name | API Key | Type | Required |
|---|-----------|---------|------|---------|
| 14 | Nivel Combustible | NivelCombustible | range (0-8) | ✅ |
| 15 | Kilómetros (Tacómetro) | Kilometraje | number | ✅ |
| 16 | Foto Tablero | FotoTablero | file (camera) | ✅ (validated in JS) |

#### Section 3: Control de Accesorios (15 fields — tri-state radio: si/ninguno/no)
| # | Field Name | API Key | Default |
|---|-----------|---------|---------|
| 17 | Radio / Panel de radio | Radio | ninguno |
| 18 | Parlantes | Parlantes | ninguno |
| 19 | Encendedor | Encendedor | ninguno |
| 20 | Ceniceros | Ceniceros | ninguno |
| 21 | TAG | Tag | ninguno |
| 22 | Sensor Lluvia | Sensores | ninguno |
| 23 | Sensor de luz | — (Accesorio07) | ninguno |
| 24 | Sello verde | SelloVerde | ninguno |
| 25 | Sello revisión técnica | RevisionTecnica | ninguno |
| 26 | Kit Cubre Piso | Pisos | ninguno |
| 27 | Kit carretera | KitCarretera | ninguno |
| 28 | Rueda repuesto | RuedaRepuesto | ninguno |
| 29 | Gata de levante | Gata | ninguno |
| 30 | Herramienta para tuercas | Herramientas | ninguno |
| 31 | Molduras Exteriores | Molduras | ninguno |

Each accessory has an optional comment (modal textarea) → not a separate field, stored embedded.

#### Section 4: Inspección Exterior (4 fields + 2 diagram pads + N photos)
| # | Field Name | API Key | Type |
|---|-----------|---------|------|
| 32 | Vehículo sucio/mojado | VehiculoSucio | checkbox |
| 33 | Moldura deteriorada | MoldDeteriorada | checkbox |
| 34 | **DiagramPad Carrocería** | ImgCarroceria | canvas → File (PNG) |
| 35 | Vidrio Reparable | VidrioReparable | radio (si/no) |
| 36 | **DiagramPad Parabrisas** | ImgParabrisas | canvas → File (PNG) |
| 37 | Fotos Carrocería | images[] | file[] (camera, multiple) |

#### Section 5: Aceptación del Cliente (2 fields + 1 signature)
| # | Field Name | API Key | Type |
|---|-----------|---------|------|
| 38 | Observaciones Ingreso | ObsIngreso | contenteditable div |
| 39 | Email Destinatario | EmailDestinatario | email |
| — | **Firma Cliente** | ImgFirma | canvas → File (PNG) |

**Total payload**: 39 form fields + 3 canvas images (ImgCarroceria, ImgParabrisas, ImgFirma) + N photos

**Validations (client-side)**:
- `FotoTablero`: required (throws error if missing)
- `FotoCarroceria`: at least 1 required
- Image files: type must be image/*, size ≤ maxUploadFileSize
- `ImgFirma`: canvas.toDataURL() (not validated for empty in V2 — gap to fix)

---

### CONTROL Form (Visual Quality Check — 13 fields + 1 photo)

Organized in 3 accordion sections:

#### Section 1: Identificación del Vehículo (6 fields — all read-only)
| # | Field Name | API Key | Type |
|---|-----------|---------|------|
| 1 | callID | callID | text, R/O |
| 2 | Cliente | custmrName | text, R/O |
| 3 | Vehículo | Vehiculo | text, R/O |
| 4 | Patente | U_PATENTE | text, R/O |
| 5 | Servicio | TipoServicio + U_TIPOVIDRIO | text, R/O |
| 6 | Aseguradora | Aseguradora | text, R/O |

#### Section 2: Control QA (10 fields + 1 photo)
| # | Field Name | API Key | Type | Notes |
|---|-----------|---------|------|-------|
| 7 | Daños u óxido | inputControl01 | radio (check/ninguno) | |
| 8 | Tipo de vidrio y color OK | inputControl02 | radio (check/ninguno) | |
| 9 | Vidrio no rayado ni dañado | inputControl03 | radio (check/ninguno) | |
| 10 | Limpiaparabrisas posición OK | inputControl04 | radio (check/ninguno) | |
| 11 | Tapicería en buenas condiciones | inputControl05 | radio (check/ninguno) | |
| 12 | Vehículo aspirado y vidrios limpios | inputControl06 | radio (check/ninguno) | |
| 13 | Tableros en buenas condiciones | inputControl07 | radio (check/ninguno) | |
| 14 | Sensores funcionando | inputControl08 | radio (check/ninguno) | |
| 15 | Tarjeta roja colgada | inputControl09 | radio (check/ninguno) | |
| 16 | Calibración ADAS | inputControl10 | radio (si/n-a/no) | ⚠️ Different: 3 states incl. "no" |
| 17 | Foto Tablero | FotoTablero | file (camera) | |

**Note**: Control form is simpler than expected (~17 fields + photos). The "25-30 fields" estimate was based on the control+delivery combined.

---

### ENTREGA Form (Delivery — ~15 fields + 1 signature + photos)

Organized in 3 accordion sections:

#### Section 1: Identificación del Vehículo (4 fields — all read-only)
| # | Field Name | API Key | Type |
|---|-----------|---------|------|
| 1 | callID | callID | text, R/O |
| 2 | Cliente | custmrName | text, R/O |
| 3 | Vehículo | Vehiculo | text, R/O |
| 4 | Patente | U_PATENTE | text, R/O |

#### Section 2: Revisión de Calidad (5 fields — read-only vehicle summary)
| # | Field Name | API Key | Type |
|---|-----------|---------|------|
| 5 | Técnico | Tecnico | text, R/O |
| 6 | Asistente | _Asistant | text, R/O |
| 7 | Servicio | TipoServicio + U_TIPOVIDRIO | text, R/O |
| 8 | Repuesto | ItemCode + ItemName | textarea, R/O |

#### Section 3: Entrega (7 fields + 1 client signature + N photos)
| # | Field Name | API Key | Type | PII |
|---|-----------|---------|------|-----|
| 9 | Nombre quien recibe | inputNombreRecepcion | text | ✅ |
| 10 | RUT quien recibe | inputRutRecepcion | text | ✅ |
| 11 | Email quien recibe | inputEmailRecepcion | email | ✅ |
| 12 | Siniestro | U_NSINIESTRO + Aseguradora | text, R/O | |
| 13 | Calidad de Vidrio | inputVidrio01 | radio (co/cc/re) | |
| 14 | Recomendación seguridad | computed from problemTyp | computed text display | |
| 15 | Cliente no disponible | inputClienteNoDisponible01 | checkbox | |
| — | **Firma Cliente** | canvasFirma2 | canvas → File (PNG) | ✅ |
| — | Fotos Entrega | FotoEntrega[] | file[] (camera) | |

**Business Logic** (critical):
- `Recomendacion` is COMPUTED server-side based on `problemTyp` + `U_TIPOVIDRIO`:
  - `problemTyp ∈ {1,5,6,12}` AND `U_TIPOVIDRIO ∈ {PBS, LAT}` → "NO LAVAR VIDRIO 24 HRS"
  - `problemTyp ∈ {1,18}` AND `U_TIPOVIDRIO == LUN` → "NO UTILIZAR ALZAVIDRIO 24 HRS"
  - Otherwise → "SIN RECOMENDACIÓN"
- `inputVidrio01` conditionally shown (currently hardcoded `true`, was based on `problemTyp == 1`)

**Hidden fields** (passed): `Aseguradora`, `U_NSINIESTRO`, `_FechaHoraTT`, `_FechaHoraEEC`, `Recomendacion`, `Marca`, `Modelo`, `GroupName`

---

## Field Count Reconciliation

| Form | Editable | Read-only | Canvas | Total |
|------|----------|-----------|--------|-------|
| Ingreso | 26 | 13 | 3 (Carrocería + Parabrisas + Firma) | 39 + 3 canvas |
| Control | 11 | 6 | 0 | 17 |
| Entrega | 7 | 8 | 1 (Firma) | 15 + 1 canvas |

**Reality check**: The "39 fields" and "28 fields" estimates are close. Control is smaller (~17 not 25-30). The 3 "signature pads" in Ingreso are actually:
- `canvasCarroceria` → **diagram pad** (car diagram background, mark damage)
- `canvasParabrisas` → **diagram pad** (windshield background, mark damage)
- `canvasFirma` → **pure signature pad** (client signs acceptance)

---

## Diagram Pad Analysis: DiagramPad Component

The signature pads in Ingreso are NOT simple signatures — they are **diagram annotation pads**:

### CarroceriaPad
- Background image: `car-diagram-1b.jpg` (car top-down view)
- Pen color: red
- Purpose: technician marks damage locations on car body
- Aspect ratio: height = width × 1.28

### ParabrisasPad
- Background image: `Windshield.jpg` (windshield view)
- Pen color: red
- Purpose: technician marks damage/cracks on windshield
- Aspect ratio: height = width × 0.7

### FirmaPad (Ingreso) + canvasFirma2 (Entrega)
- No background image
- Pen color: MidnightBlue
- Purpose: client signature for acceptance
- Pure signature, no background

### DiagramPad Component Design (Vue 3 + HTML5 Canvas)

```
DiagramPad.vue
├── Props:
│   ├── backgroundImage?: string (URL or null for signature-only)
│   ├── penColor: string (default: 'red' for diagrams, 'MidnightBlue' for signatures)
│   ├── aspectRatio: number (default: 1.0)
│   ├── modelValue: string (base64 PNG for v-model)
│   └── disabled?: boolean
├── Emits:
│   └── update:modelValue (base64 PNG)
├── Methods (exposed via defineExpose):
│   ├── clear()
│   ├── undo()
│   ├── toDataURL() → string
│   └── isEmpty() → boolean
└── Implementation:
    ├── HTML5 Canvas (not SVG — needs pixel-perfect drawing + export)
    ├── ResizeObserver for responsive resizing
    ├── Pointer events (mouse + touch unified)
    └── Background image drawn on canvas before strokes
```

**Library Recommendation**: `signature_pad` v4.1.7 (already in `/assets/js/`)
- ✅ Stable release (not beta anymore)
- ✅ NPM package: `signature-pad@4.x`
- ✅ Framework-agnostic (wraps in Vue component)
- ✅ Supports background image via custom extension
- ⚠️ Background image support requires custom override (V2 used a patched version)

**Alternative**: Build custom Canvas composable (simpler, no dep)
- `useDrawingCanvas(canvasRef, options)` → less than 150 lines
- Full control, TypeScript-native, no external dep

---

## Technology Decisions

### 1. Form Management

**Option A: vee-validate alone** (already in stack)
- Pros: Already decided, Vue 3 native, works with Vuetify 4 inputs
- Cons: Need to write validation rules manually
- Effort: Low

**Option B: FormKit**
- Pros: Rich form generation from schema, built-in validation messages
- Cons: +30KB, opinionated schema, Vuetify 4 integration requires adapter
- Effort: Medium

**Option C: vee-validate + zod**
- Pros: Schema-based validation, TypeScript inference, reusable schemas
- Cons: Adds zod dependency, slightly more setup
- Effort: Low-Medium

**Recommendation**: **vee-validate + zod** — matches the project's TypeScript-first philosophy. The form schemas serve as both validation AND documentation of the data contract.

### 2. Signature/Diagram Pad

**Option A: signature-pad v4.x (npm)**
- Pros: Battle-tested, used in V2 (upgrade from beta)
- Cons: Background image support needs wrapper/hack for diagram mode
- Effort: Low

**Option B: Custom `useDrawingCanvas` composable**
- Pros: Zero dep, full control, TypeScript, handles background naturally
- Cons: Need to implement pointer capture, pressure, undo
- Effort: Medium (estimated 4-6 hours)

**Recommendation**: **Custom composable** — diagram pads with background images aren't really "signature pads." A focused composable (`useDrawingCanvas`) is cleaner, more maintainable, and avoids the hack needed to use signature_pad for diagram mode.

### 3. Multi-Step vs Single Page

**Option A: Accordion (like V2)**
- Pros: User familiar, single URL, easy navigation
- Cons: Validation state across sections is tricky
- Effort: Low

**Option B: Multi-step wizard (stepper component)**
- Pros: Clear progress, Vuetify 4 `v-stepper` built-in, validation per step
- Cons: New UX pattern (retraining), slightly more complex state
- Effort: Low-Medium (Vuetify handles UI)

**Recommendation**: **Vuetify 4 v-stepper** — maps perfectly to V2 accordion sections. Vuetify's stepper provides built-in progress, mobile-friendly navigation, and step validation.

### 4. State Management

**Decision already made**: Pinia stores per workflow.
- `stores/ingreso.ts` — form data + draft persistence
- `stores/control.ts` — QA checklist state
- `stores/entrega.ts` — delivery form data

Each store handles: reactive form data, validation state, draft auto-save, submission.

### 5. Auto-Save / Draft Persistence

**Strategy**: `localStorage` draft with debounce (1000ms)
- On every form field change → debounce 1s → serialize to localStorage
- On page load → check for draft → offer restore or fresh start
- On successful submit → clear draft

---

## Component Architecture

```
app/components/
├── form/
│   ├── DiagramPad.vue          ← Canvas drawing pad (wraps useDrawingCanvas)
│   ├── SignaturePad.vue         ← Client signature (wraps useDrawingCanvas, no bg)
│   ├── AccessoryToggle.vue      ← Tri-state radio (si/ninguno/no) with comment
│   ├── QACheckItem.vue          ← QA check (revisado/ninguno) with comment
│   ├── FuelGauge.vue            ← Analog fuel gauge display + range input
│   ├── PhotoCapture.vue         ← Camera input + preview list + delete
│   └── FormSection.vue          ← Wrapper for v-stepper-item content
└── workflow/
    ├── IngresoForm.vue          ← Composes all Ingreso sections
    ├── ControlForm.vue          ← Composes Control sections
    └── EntregaForm.vue          ← Composes Entrega sections

app/composables/
├── useDrawingCanvas.ts          ← Core canvas drawing logic
├── useIngreso.ts               ← Ingreso business logic + API call
├── useControl.ts               ← Control business logic + API call
└── useEntrega.ts               ← Entrega business logic + API call

app/stores/
├── ingreso.ts                  ← Pinia: ingreso form state + draft
├── control.ts                  ← Pinia: control form state + draft
└── entrega.ts                  ← Pinia: entrega form state + draft

server/api/
├── ingreso.post.ts             ← Proxy: validate → forward to sbo9 → attach files
├── control.post.ts             ← Proxy: validate → forward to sbo9
└── entrega.post.ts             ← Proxy: validate → forward to sbo9
```

---

## Data Persistence & Submission

### Upload Strategy
V2 sends images as binary `multipart/form-data` (after JS converts canvas to File object via `dataURLtoFile()`). This is the CORRECT approach (not base64 inline). We replicate this:

```
FormData {
  field1: string,
  ...,
  ImgCarroceria: File (PNG),
  ImgParabrisas: File (PNG),
  ImgFirma: File (PNG),
  images[]: File[] (camera photos)
}
→ POST /api/sbo9/ingreso (multipart/form-data)
→ Nuxt server validates → forwards to sbo9dataapi
→ sbo9dataapi processes → SAP B1
```

### Draft Auto-Save
```typescript
// In store
const draftKey = computed(() => `draft:ingreso:${callID.value}`)

watch(formData, debounce((val) => {
  // Exclude canvas images from draft (too large)
  const draftData = omit(val, ['ImgCarroceria', 'ImgParabrisas', 'ImgFirma'])
  localStorage.setItem(draftKey.value, JSON.stringify(draftData))
}, 1000), { deep: true })
```

---

## Security / PII Considerations

| Field | PII Level | Handling |
|-------|-----------|---------|
| custmrName, Contacto | Medium | Displayed read-only, not logged |
| Tel1, Tel2, Cel | High | Hidden fields, never logged |
| inputNombreRecepcion, inputRutRecepcion | High | Server-side sanitize, HTTPS only |
| ImgFirma, ImgFirma2 | Medium | Legal acknowledgment (not binding), stored server-side |
| EmailDestinatario | Medium | Validate server-side, used for PDF delivery |
| ImgCarroceria, ImgParabrisas | Low | Diagram images, no PII |

**Key Security Actions**:
1. Validate file MIME types server-side (not just extension)
2. Enforce max file size server-side
3. All form data over HTTPS only (already enforced by Nginx)
4. Rate-limit `/api/sbo9/ingreso` endpoint (prevent abuse)
5. RUT validation for Chilean national ID format (`XX.XXX.XXX-X`)

---

## Known Blockers & Risks

| Risk | Severity | Mitigation |
|------|----------|-----------|
| **DiagramPad canvas resizing on mobile** | High | ResizeObserver + aspect ratio constraints |
| **signature_pad background image** | High | Use custom composable instead |
| **File upload size limits** | Medium | Enforce both client + server side limits |
| **Canvas isEmpty() false positives** | Medium | Check pixel data, not just stroke count |
| **Mobile rotation canvas state loss** | Medium | Snapshot before resize, restore after |
| **sbo9dataapi multipart handling** | Medium | Test file upload against real API early |
| **PDF generation** | Low for Phase 2 | Defer to Phase 3 (server-side PDF) |
| **Auth integration** | Medium | Stubs exist, needs real JWT flow |

---

## Approaches

### Approach 1: Monolith Phase 2 (all 3 forms at once)
- Build Ingreso + Control + Entrega in one PR
- **Pros**: Single delivery, shared components built once
- **Cons**: 400+ line budget risk HIGH, large review surface, integration risk
- **Effort**: High (4-6 weeks)
- **400-line risk**: 🔴 HIGH

### Approach 2: Phased Sub-releases (recommended)

**Phase 2A — Foundation + Ingreso** (2-3 weeks)
- `useDrawingCanvas` composable
- `DiagramPad.vue` + `SignaturePad.vue`
- `AccessoryToggle.vue`, `FuelGauge.vue`, `PhotoCapture.vue`
- `IngresoForm.vue` complete (all 39 fields + 3 canvas)
- `stores/ingreso.ts` + `server/api/ingreso.post.ts`
- ~50-70 new tests

**Phase 2B — Control Form** (1-1.5 weeks)
- `QACheckItem.vue`
- `ControlForm.vue` complete
- `stores/control.ts` + `server/api/control.post.ts`
- ~20-30 new tests

**Phase 2C — Entrega Form** (1.5-2 weeks)
- `EntregaForm.vue` complete (reuses DiagramPad/SignaturePad from 2A)
- Business logic: Recomendación computation, conditional vidrio selection
- `stores/entrega.ts` + `server/api/entrega.post.ts`
- ~25-35 new tests

- **Pros**: Each sub-phase reviewable independently, lower risk, clear milestones
- **Cons**: 3 PRs instead of 1
- **400-line risk per sub-phase**: 🟡 MEDIUM

### Approach 3: Components-first (spike)
- Build all shared components (DiagramPad, AccessoryToggle, etc.) in isolation with Storybook-style test harness BEFORE any form page
- **Pros**: Highest confidence in component quality
- **Cons**: Slowest path, Storybook adds complexity
- **Effort**: Very High

---

## Recommendation

**Approach 2 (Phased Sub-releases)** is strongly recommended:

1. **Phase 2A** is the hardest and most novel (DiagramPad, complex multi-step form). Ship it, get feedback, refine patterns.
2. **Phase 2B** and **2C** reuse components and patterns established in 2A — significantly faster.
3. The component architecture is solid: `useDrawingCanvas` composable handles the highest-risk piece cleanly without external dependencies.
4. Start with `vee-validate + zod` for form validation — the Zod schemas become the source of truth for TypeScript types AND validation rules AND API payload documentation.

---

## Feasibility Estimate

| Sub-Phase | Scope | Estimated Effort | Complexity |
|-----------|-------|-----------------|-----------|
| 2A: Ingreso + Components | 39 fields, 3 canvas, ~8 components | 2-3 weeks | High |
| 2B: Control | 17 fields, 1 photo | 1 week | Low |
| 2C: Entrega | 15 fields, 1 canvas, business logic | 1.5 weeks | Medium |
| **Phase 2 Total** | | **4.5-5.5 weeks** | Medium-High |

**Test forecast**:
- 2A: ~50-70 new tests (composable + components + store + API endpoint)
- 2B: ~20-25 new tests
- 2C: ~25-30 new tests
- **Phase 2 Total new tests**: ~95-125 (bringing total to ~210-240)

---

## Ready for Proposal

**Yes** — with the recommended 3-sub-phase approach (2A + 2B + 2C).

The orchestrator should present Approach 2 to the user and confirm:
1. Sub-phase split confirmed? (2A → 2B → 2C)
2. Custom `useDrawingCanvas` composable vs `signature-pad@4.x` preference
3. `vee-validate + zod` confirmed (vs FormKit)
4. PDF generation deferred to Phase 3?

---

## References

- **Source form**: `/home/zinkro/Coding/appTallerV2/application/views/ingresoTaller/formularioIngreso_view.php`
- **Source JS**: `/home/zinkro/Coding/appTallerV2/application/views/ingresoTaller/js/formularioIngreso.js`
- **Control form**: `/home/zinkro/Coding/appTallerV2/application/views/controlVisual/formularioControl_view.php`
- **Entrega form**: `/home/zinkro/Coding/appTallerV2/application/views/entregaCliente/formularioEntrega_view.php`
- **Architecture doc**: `/home/zinkro/Coding/AppTallerNuxt/docs/planning/ARQUITECTURA.md`
- **System doc**: `/home/zinkro/Coding/appTallerV2/Docu/funcionamiento-detallado.md`
