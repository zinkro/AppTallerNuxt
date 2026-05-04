# Exploration: Phase 2C — ENTREGA Form

**Change**: apptallernuxt-phase2c-entrega | **Date**: 2026-05-04

---

## Source: PHP/CI3 appTallerV2 (`formularioEntrega_view.php`)

The legacy form has **3 accordion sections** that map directly to logical steps:

| Section (PHP accordion) | Fields | Nature |
|------------------------|--------|--------|
| Identificación del Vehículo | callID, custmrName, Vehiculo, U_PATENTE | 4 read-only |
| Revisión de Calidad | Tecnico, _Asistant, TipoServicio+U_TIPOVIDRIO, ItemCode+ItemName(textarea), QA checks 01–09, ADAS(10), FotoTablero | 11 fields (2 read-only + 9 radio QA + 1 file) |
| Entrega | NombreRecepcion, RutRecepcion, EmailRecepcion, U_NSINIESTRO+Aseguradora (readonly), inputVidrio01 (3-option radio), Recomendacion (computed display), canvasFirma, inputClienteNoDisponible01 (checkbox), FotoEntrega[] (multi-file) | 9 editable fields |

**Critical discovery**: The PHP `formularioEntrega_view.php` embeds BOTH the QA section (identical to Phase 2B CONTROL) AND the delivery section in the same form. Phase 2B already captured the QA section. Phase 2C ENTREGA is specifically the **3rd accordion section only** — the client delivery confirmation step.

---

## ENTREGA-Specific Fields (Step 3 of legacy / Phase 2C standalone)

### Read-only fields (pre-populated from SAP call)
| Field | Label | Notes |
|-------|-------|-------|
| callID | Llamada ID | Already in CONTROL step 1 |
| custmrName | Nombre Cliente | Already in CONTROL step 1 |
| Vehiculo | Vehículo | Already in CONTROL step 1 |
| U_PATENTE | Patente | Already in CONTROL step 1 |
| U_NSINIESTRO + Aseguradora | Siniestro | Combined display, read-only |

### Editable fields (user input required)
| Field | Label | Type | Validation |
|-------|-------|------|-----------|
| NombreRecepcion | Nombre (quien recibe) | text | required, min 2 |
| RutRecepcion | RUT | text | required, format validation |
| EmailRecepcion | Email | text | optional (pre-populated), email format |
| inputVidrio01 | Conformidad vidrio | radio (3-opt) | required: `co` / `cc` / `re` |
| inputClienteNoDisponible01 | Cliente no disponible | checkbox | optional |
| canvasFirma | Firma cliente | canvas/signature | required unless clienteNoDisponible |
| FotoEntrega | Fotos adjuntas | file (multi) | optional, image/* |

**Recomendacion**: Computed display string (derived from `problemTyp` + `U_TIPOVIDRIO`), **NOT a form field** — it's a read-only computed value. No schema field needed.

---

## Field Count Summary

| Category | Count | Details |
|----------|-------|---------|
| Read-only (from SAP) | 5 | callID, custmrName, Vehiculo, U_PATENTE, U_NSINIESTRO+Aseguradora |
| Editable text | 3 | NombreRecepcion, RutRecepcion, EmailRecepcion |
| Radio (3-option) | 1 | inputVidrio01 |
| Checkbox | 1 | inputClienteNoDisponible01 |
| Signature (canvas) | 1 | canvasFirma |
| Multi-file | 1 | FotoEntrega |
| **TOTAL** | **12** | Simpler than CONTROL (18) |

---

## Step Structure Proposal

Given ENTREGA is simpler and delivery-focused, **1 step is sufficient**. The legacy accordion step 1 (Identificación) can be collapsed into a read-only summary header, not a separate wizard step.

| Option | Steps | Rationale |
|--------|-------|-----------|
| **A (recommended)**: 1 step | 1 | Read-only summary header + delivery form inline. Clean, no step navigation overhead. |
| B: 2 steps | 2 | Step 1 = read-only identification (mirrors CONTROL step 1), Step 2 = delivery inputs. Consistent with CONTROL pattern but unnecessary for simpler form. |

**Recommendation: Option A — 1 step**, with a collapsible/read-only identification summary at the top of the page (not a wizard step).

---

## Component Reuse Strategy

All Phase 2A/2B components are candidates for reuse:

| Component | Used in INGRESO | Used in CONTROL | ENTREGA usage | New? |
|-----------|----------------|-----------------|---------------|------|
| `FormContainer.vue` | ✅ | ✅ | ✅ wrapper | No |
| `FormFieldText.vue` | ✅ | ✅ | ✅ NombreRecepcion, RutRecepcion, EmailRecepcion + read-onlys | No |
| `FormFieldRadio.vue` | ✅ | ✅ | ✅ inputVidrio01 (3-option) | No |
| `FormFieldCheckbox.vue` | ✅ | ❌ | ✅ inputClienteNoDisponible01 | No |
| `FirmaPad.vue` | ✅ | ❌ | ✅ canvasFirma | No |
| `PhotoUpload.vue` | ✅ | ✅ | ✅ FotoEntrega (multi) | No |
| `DiagramPad.vue` | ✅ | ❌ | ❌ not needed | N/A |
| `FormFieldRange.vue` | ✅ | ❌ | ❌ not needed | N/A |

**Component reuse: 6/6 needed components already exist. No new components required.**

The only potential new need is **multi-file upload** support in `PhotoUpload.vue` — the legacy form shows a dynamic list with "add more" button. Check if current `PhotoUpload.vue` handles multiple files or only single.

---

## Data Flow

Follow CONTROL pattern:
- `entregaFormStore.ts` (Pinia) — mirrors `controlFormStore.ts`
- `entregaFieldDefinitions.ts` — mirrors `controlFieldDefinitions.ts`
- Auto-save draft: `POST /api/sbo9/entrega/draft` stub
- Submit: `POST /api/sbo9/entrega/submit` stub
- Pre-populate read-only fields from store/props (same as CONTROL step 1)

**Computed field `Recomendacion`**: Derived from `problemTyp` + `U_TIPOVIDRIO`. These values come from the SAP call data. Implement as a computed property in the store, NOT a form field in the schema.

**Conditional validation**: `canvasFirma` is required UNLESS `inputClienteNoDisponible01 === true`. This is the only conditional validation rule in ENTREGA — similar complexity to CONTROL.

---

## Validation Complexity

| Aspect | CONTROL | ENTREGA |
|--------|---------|---------|
| Required fields | All QA checks + file | 3 text + 1 radio + signature (conditional) |
| Conditional logic | None | 1 rule: firma required unless clienteNoDisponible |
| Format validation | None | RUT format (Chilean ID), email format |
| Schema steps | 2 | 1 |

**Verdict**: ENTREGA validation is slightly more nuanced than CONTROL due to:
1. Conditional signature requirement
2. RUT format validation (Chile-specific, e.g. `12.345.678-9`)

RUT validation should be a Zod `.refine()` — already a pattern in the project (check if RUT validator exists in utils).

---

## API Endpoints

Following CONTROL precedent:
- `server/api/sbo9/entrega/draft.post.ts` — stub, returns 200 + echo body
- `server/api/sbo9/entrega/submit.post.ts` — stub, returns 200 + success message

No real SAP integration needed for Phase 2C. Same approach as INGRESO and CONTROL.

---

## Risk Assessment

| Risk | Severity | Notes |
|------|----------|-------|
| Multi-file upload | LOW | `PhotoUpload.vue` may need minor enhancement for dynamic multi-file list — verify before design phase |
| RUT validation | LOW | Need a Chilean RUT validator — likely 10 lines of Zod `.refine()`, possibly already exists |
| Conditional signature | LOW | Straightforward Zod `.superRefine()` pattern |
| Recomendacion computed | LOW | Pure computed from existing SAP data, no new API needed |
| Step count confusion | NONE | 1-step form is clearly simpler than CONTROL |

**Overall risk**: LOW. ENTREGA is the simplest Phase 2 form. All patterns are established.

---

## Comparison to CONTROL

| Metric | INGRESO | CONTROL | ENTREGA (forecast) |
|--------|---------|---------|-------------------|
| Total fields | 39 | 18 | **12** |
| Steps | 5 | 2 | **1** |
| New components | 2 | 0 | **0** |
| Tests added | 294 | 60 | **~35–45** |
| PRs needed | 5 | 2 | **1–2** |
| Complexity | High | Medium | **Low** |

---

## Affected Files (forecast)

```
utils/entregaFieldDefinitions.ts          — NEW (mirrors controlFieldDefinitions)
stores/entregaFormStore.ts                — NEW (mirrors controlFormStore)
server/api/sbo9/entrega/draft.post.ts     — NEW stub
server/api/sbo9/entrega/submit.post.ts    — NEW stub
pages/entrega.vue                         — MODIFY (currently placeholder)
__tests__/utils/entregaFieldDefinitions.test.ts  — NEW
__tests__/stores/entregaFormStore.test.ts         — NEW
__tests__/flows/entrega-workflow.test.ts          — NEW
components/form/PhotoUpload.vue           — POSSIBLY minor multi-file enhancement
```

---

## Recommendations for Proposal

1. **1-step form** with read-only identification summary header (not a wizard step)
2. **12 fields** total — ~10 schema fields (5 read-only + 3 text + 1 radio + 1 checkbox + 1 signature + 1 file)
3. **100% component reuse** — no new components needed
4. **Single PR** likely sufficient (forecast ~200–280 LOC) — below 400 LOC threshold
5. **Verify PhotoUpload multi-file support** before design phase
6. **Implement RUT validator** as a Zod refine helper in `utils/`

### Ready for Proposal: YES
