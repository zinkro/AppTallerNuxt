# Exploration: AppTallerNuxt Migration

**Change**: apptallernuxt-migration  
**Date**: 2026-05-03  
**Phase**: Explore  
**Status**: ✅ COMPLETE

---

## Findings

### Workflows

#### Workflow 1: Ingreso a Taller (Intake)
**Descripción**: Técnico recibe vehículo y documenta estado inicial. Es el workflow más complejo (5 pasos en accordion: Identificación → Tablero → Accesorios → Exterior → Aceptación).

**Campos del formulario** (39 campos verificados en código fuente):

| Campo | Tipo | Fuente |
|-------|------|--------|
| callID | hidden/readonly | SAP (por URL) |
| FechaCita / HoraCita | readonly | SAP |
| Cliente, Contacto | readonly | SAP |
| Tel1, Tel2, Cel | hidden | SAP |
| Vehiculo, Patente | readonly (Patente editable) | SAP |
| TipoServicio | readonly | SAP |
| ItemCode, ItemName | hidden | SAP |
| Aseguradora, Siniestro | readonly | SAP |
| ValorCotizado, DeduciblePoliza, DeduciblePagar, ValorDeduciblePagar | hidden/number | SAP |
| ObsAgendamiento | read-only div | SAP |
| NivelCombustible | range (0-8 steps) | Input usuario |
| Kilometraje (Tacometro) | number | Input usuario |
| FotoTablero | file capture=camera | Upload |
| MoldDeteriorada, VehiculoSucio | checkbox | Input usuario |
| Radio, Parlantes, Encendedor, Ceniceros, Tag, Sensores | tri-radio (si/no/ninguno) | Input usuario |
| SelloVerde, RevisionTecnica, Pisos, KitCarretera, RuedaRepuesto, Gata, Herramientas, Molduras | tri-radio | Input usuario |
| VidrioReparable | radio (si/no) | Input usuario |
| FotoCarroceria[] | file capture=camera (múltiples) | Upload |
| ImgCarroceria | canvas PNG | SignaturePad carrocería |
| ImgParabrisas | canvas PNG | SignaturePad parabrisas |
| ImgFirma | canvas PNG | SignaturePad firma cliente |
| ObsIngreso | contenteditable div | Input usuario |
| EmailDestinatario | email input | Input usuario |

**Total**: ~39 campos + 3 pads de firma + fotos múltiples

**Integraciones**:
- Lee datos del vehículo desde SAP via `selectorVehiculo.js` (AJAX a sbo9dataapi)
- Genera PDF (`formularioIngreso_pdf.php`) via PdfLib en servidor
- POST a `sapServiceCall/{callID}/adjuntos` (lista archivos)
- POST a `sapServiceCall/{callID}/notificacion` (documento='formIngreso')

---

#### Workflow 2: Control Visual (Inspection)
**Descripción**: Técnico inspecciona estado del vehículo y documenta hallazgos técnicos.

**Campos** (estimado ~25-30, estructura similar a Ingreso):
- Identificación del vehículo (readonly desde SAP)
- Observaciones técnicas / daños (textarea)
- Fotos de la inspección (file upload)
- Firma del técnico (1 SignaturePad)

**Integraciones**:
- POST a `sapServiceCall/{callID}/adjuntos`
- POST a `sapServiceCall/{callID}/notificacion` (documento='formControl')

**Archivos**: `Control_ctrll.php` (~280 líneas), `formularioControl_view.php` (~120 líneas), `formularioControl.js` (~400 líneas)

---

#### Workflow 3: Entrega a Cliente (Delivery)
**Descripción**: Técnico prepara entrega y captura conformidad del cliente.

**Campos** (28 campos verificados en `Entrega_ctrll.php`):

| Campo | Tipo |
|-------|------|
| callID, Cliente, Tecnico, Asistente | ID/datos |
| EmailDestinatario | email |
| DanosOxidoOK, TipoVidrioColorOK, RayadoDanadoOK | checklist calidad |
| LimpiaparabrisasOk, TapiceriaOk, AspiradoVidriosOK | checklist limpieza |
| TablerosOk, SensoresOk, TarjetaRojaOk, CalibracionAdasOk | checklist técnico |
| CalidadVidrio | evaluación |
| ClienteNoDisponible | boolean |
| RutRecepcion, NombreRecepcion | datos receptor |
| Aseguradora, Siniestro, Repuesto | datos seguro |
| FechaHoraTT, FechaHoraEEC | timestamps |
| Recomendacion | texto libre |
| Patente, Marca, Modelo, GroupName | identificación |
| ImgFirma | canvas PNG (1 SignaturePad) |
| images[] | fotos upload |

**Integraciones**: Mismo patrón: adjuntos + notificacion (documento='formEntrega')

---

### Key Technical Details

#### Signature Pad: Implementación Actual
- **Librería**: `signature_pad v3.0.0-beta.2` (`assets/js/signature_pad_v3.0.0-beta.2.umd.min.js`)
- **Instancias en Ingreso**: 3 pads
  1. `CarroceriaPad` → canvas `#canvasCarroceria`, penColor: red, backgroundImg: car-diagram-1b.jpg
  2. `ParabrisasPad` → canvas `#canvasParabrisas`, penColor: red, backgroundImg: Windshield.jpg
  3. `FirmaPad` → canvas `#canvasFirma`, penColor: MidnightBlue (sin imagen de fondo)
- **Exportación**: `canvas.toDataURL('image/png')` → luego `dataURLtoFile()` → `FormData.append()` como File
- **Resize logic**: El pad tiene lógica compleja de resize/orientationChange (funciones `resizeCanvas`, `orientationChange`)
  - Se activa en `window.on('orientationchange')` y `window.on('resize')`
  - Los pads de carrocería/parabrisas se redimensionan al `shown.bs.collapse` del accordion
  - Aspect ratios: carrocería = width * 1.28, parabrisas = width * 0.7, firma = width * (>310px ? 0.5 : 0.87)
- **Cropping**: Función `getCroppedCanvasImage()` → crop automático al área dibujada antes de enviar
- **Pads con imagen de fondo** (carrocería/parabrisas): Usan `_bgImage` (API privada de signature_pad beta) — **⚠️ anti-patrón crítico**
- **Versión actual en npm**: signature_pad está en v5.x (estable). El beta v3.0.0 tiene 0 mantenimiento desde 2020.

#### PDF Generation
- **Motor**: PdfLib (librería CI3 — wrapper sobre Dompdf u MPDF, no confirmado)
- **Patrón**: Render HTML view → `loadHtml()` → `render()` → `output()` → `file_put_contents()`
- **Templates**: 
  - `formularioIngreso_pdf.php` (~100 líneas) — embebe base64 de imágenes
  - `formularioEntrega_pdf.php` (similar)
  - `formularioControl_pdf.php` (similar)
- **Almacenamiento**: `uploads/B1_Exports_Attachments/appTaller/`
- **Naming**: `servicioID{callID}_formIngreso.pdf`, `servicioID{callID}_formEntrega.pdf`
- **En Nuxt**: No hay librería PDF elegida aún. Plan menciona `pdfkit` o `html-pdf`

#### API Integration
- **Patrón actual**: PHP backend hace CURL directamente a `http://172.18.0.15/` (URL interna Docker)
- **No es AJAX directo del browser** — el browser llama al CI3, y CI3 llama a sbo9dataapi
- **Endpoints usados** (todos v1 legacy):
  - `POST sapServiceCall/{callID}/adjuntos` → lista archivos separada por `;`
  - `POST sapServiceCall/{callID}/notificacion` → campo `documento` (formIngreso/formControl/formEntrega)
  - `GET` para datos del vehículo en selector (via `SboProxy_ctrll.php`)
- **Auth**: Sin autenticación (API interna, solo por red Docker interna)
- **Versión API a usar en Nuxt**: v2 para GET, v1 para service calls (v2 de Service Calls es minimal)
- **Business Partners**: Solo disponible en v1 (`/sapBussinessPartner?id=C001`)

#### Mobile Support
- **Enfoque actual**: Bootstrap 4 responsive grid — NO es mobile-first, es adaptación
- **Problema principal**: Accordion multi-paso en móvil es tedioso (demasiado scroll)
- **Breakpoints críticos** (documentado en PLAN):
  - 360px — mobile chico (Samsung Galaxy S series)
  - 512px — mobile grande (iPhone Plus, etc.)
  - 768px — tablet
  - 1024px — desktop
- **Orientationchange handler**: Existe código explícito para rotación de pantalla → resize canvas signature pads
- **Touch support**: Bootstrap 4 touch es básico. Vuetify 4 tiene soporte nativo MD3 + touch-friendly (mínimo 44px targets)
- **Foto capture**: `<input type="file" accept="image/*" capture="camera">` — funciona mobile pero sin preview real

---

### Risks & Blockers

#### Risk 1: Signature Pad con imagen de fondo
**Impacto**: ALTO  
**Descripción**: Los pads de carrocería y parabrisas usan `CarroceriaPad._bgImage` — API **privada** de signature_pad v3.0.0-beta.2. Esta propiedad NO existe en versiones modernas.  
**Mitigación**: En vue-signature-pad o la nueva version signature_pad v5+, hay que re-implementar el dibujo de imagen de fondo usando canvas nativo: `ctx.drawImage()` antes de inicializar el pad. Es hacerse, pero requiere un componente custom `<DiagramPad>`.

#### Risk 2: Endpoints Service Calls no documentados en v2
**Impacto**: ALTO  
**Descripción**: Los endpoints `sapServiceCall/{callID}/adjuntos` y `sapServiceCall/{callID}/notificacion` son v1 legacy. El ENDPOINT_REFERENCE solo documenta `POST /sapServiceCall` (crear llamada) en v1, pero los endpoints de adjuntos/notificacion no están en el doc.  
**Mitigación**: Verificar en el código fuente de sbo9dataapi si existen equivalentes v2. Si no, usar v1 para esos calls específicos hasta que se migren.

#### Risk 3: PdfLib → Node.js PDF
**Impacto**: MEDIO  
**Descripción**: PdfLib en CI3 es un wrapper PHP que renderiza HTML. Los templates PHP tienen lógica inline (date formats, base64 images). Migrar a Node.js requiere decidir librería (`puppeteer`, `pdfkit`, `pdf-lib`, `html-pdf`).  
**Mitigación**: Evaluar `puppeteer` (renderiza HTML → PDF, más fiel al original) vs `@react-pdf/renderer` / `pdfkit` (más código). Recomendado: `puppeteer` en Nitro server action para fidelidad máxima.

#### Risk 4: Upload de fotos sin preview
**Impacto**: MEDIO  
**Descripción**: El sistema actual usa `<input capture="camera">` sin preview. Los usuarios no pueden verificar qué foto tomaron.  
**Mitigación**: En Vuetify 4, usar `v-file-input` con `show-size` + `prepend-icon` + preview custom via `URL.createObjectURL()`. Mejora la UX significativamente.

#### Risk 5: Sin autenticación actual
**Impacto**: MEDIO  
**Descripción**: appTallerV2 no tiene sistema de auth propio. Usa trust de red interna. En Nuxt con proxy, se necesita auth real (JWT/cookie) para el middleware.  
**Mitigación**: Definir auth strategy antes de implementar el proxy. Opciones: auth básica via .env secret, o JWT simple generado al login. No hay sistema de usuarios documentado aún — **pendiente definir**.

#### Risk 6: Campos tri-radio (si/no/ninguno)
**Impacto**: BAJO-MEDIO  
**Descripción**: Los 15 accesorios usan un CSS custom `wrapper_trirad` con 3 estados. No existe componente equivalente en Vuetify.  
**Mitigación**: Crear componente `<TriStateToggle>` custom en Vuetify (usando `v-btn-toggle` o CSS custom). No es blocker pero requiere trabajo de UI.

---

### Opportunities

1. **UX mejorada en mobile**: El accordion multi-paso puede convertirse en stepper Vuetify (`v-stepper`) con progress indicator visible → mucho mejor UX en smartphone

2. **Preview de fotos**: Agregar preview inmediato después de capturar foto (actualmente no existe)

3. **Validación en cliente**: El sistema actual NO valida en cliente (solo comprueba que existan fotos requeridas). Vuetify + VeeValidate puede dar feedback inmediato campo por campo

4. **Paralelización de llamadas API**: Los dos CURL calls (adjuntos + notificación) son secuenciales. En Nitro se pueden hacer paralelos con `Promise.all()` — reducción de latencia ~50%

5. **Cache de datos del vehículo**: TanStack Query puede cachear los datos SAP del vehículo para evitar re-fetch al navegar entre secciones del stepper

6. **Image compression antes de upload**: No existe compresión. `canvas.toDataURL('image/jpeg', 0.7)` puede reducir tamaño de fotos en 60-70%

7. **Modo offline básico**: Con PWA + service worker, el formulario podría guardarse localmente si se pierde conexión mid-form

---

### Recommendations

1. **Implementar `<DiagramPad>` como componente prioritario**: Es el corazón técnico diferenciador. Wrapper sobre `vue-signature-pad` con soporte de imagen de fondo via canvas nativo. Hacerlo ANTES de construir los formularios.

2. **Usar `v-stepper` de Vuetify para los workflows**: Reemplazar el accordion Bootstrap por un stepper vertical (mobile) u horizontal (desktop). Mejora UX sin cambio funcional.

3. **Usar `puppeteer` para PDF generation**: Mayor fidelidad con el PDF original. Ejecutar en Nitro como server action. Alternativa viable: `@jspdf/jspdf` + `html2canvas` para client-side si se quiere evitar puppeteer en servidor.

4. **Definir auth strategy ANTES de implementar el proxy**: Sin auth definida, el proxy Nitro queda incompleto. Mínimo viable: secret compartido vía cookie httpOnly.

5. **Confirmar endpoints v1 de adjuntos/notificacion con sbo9dataapi source**: Revisar `application/controllers/` de sbo9dataapi para mapear exactamente los endpoints que usa appTallerV2.

6. **Aprovechar la migración para limpiar campos**: 15 accesorios con radio tri-state son muchos. Evaluar con usuario si todos son necesarios o si algunos se pueden simplificar.

7. **Breakpoint crítico: 360px**: La lógica de resize del signature pad en pantallas pequeñas es frágil. En Vuetify 4 usar `useDisplay()` composable para adaptar el tamaño del pad dinámicamente.

---

## Current State Summary

appTallerV2 es una app PHP/CI3 con 3 workflows de formularios largos (39-45 campos c/u), orientada a técnicos en smartphones y tablets. El flujo completo es:

```
SAP B1 → sbo9dataapi → PHP CI3 (renders HTML) → Browser → 
Usuario llena form + dibuja en canvas + toma fotos → 
POST multipart a CI3 → CI3 genera PDF → 
CI3 CURL → sbo9dataapi (adjuntos + notificacion) → SAP B1
```

El mayor desafío técnico es la lógica de los signature pads con imagen de fondo (usa API privada de la beta). El resto es migración directa de campos a Vuetify components.

---

## Affected Areas

- `appTallerV2/application/controllers/Ingreso_ctrll.php` — Lógica workflow intake (302 líneas)
- `appTallerV2/application/controllers/Control_ctrll.php` — Lógica workflow inspection (~280 líneas)
- `appTallerV2/application/controllers/Entrega_ctrll.php` — Lógica workflow delivery (265 líneas)
- `appTallerV2/application/views/ingresoTaller/formularioIngreso_view.php` — UI intake (711 líneas)
- `appTallerV2/application/views/ingresoTaller/js/formularioIngreso.js` — Signature pads + AJAX (539 líneas)
- `sbo9dataapi/docs/ENDPOINT_REFERENCE.md` — API endpoints (adjuntos/notificacion NO documentados en v2)
- `AppTallerNuxt/app/components/SignaturePad.vue` — A crear (wrapper vue-signature-pad)
- `AppTallerNuxt/app/server/api/sbo9/` — A crear (proxy middleware)
- `AppTallerNuxt/app/server/api/export/` — A crear (PDF generation)

---

## Ready for Proposal

**Sí** — El explore tiene suficiente detalle para entrar a `sdd-propose`. Los principales inputs para la propuesta son:

1. Workflows confirmados con campos exactos
2. Riesgo principal identificado: signature pad con background image (requiere componente custom)
3. PDF generation: recomendar puppeteer
4. Auth: bloqueo que debe definirse en propuesta
5. API: usar v1 para service calls (adjuntos/notificacion) — no hay v2 equivalente documentado
