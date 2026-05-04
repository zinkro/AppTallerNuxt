# Spec: pdf-generator

## Capability
Server-side PDF generation for all 4 form types using `@pdf-lib/pdf-lib`. Returns `Buffer` for each form.

## Requirements

### REQ-001 — Library
MUST use `@pdf-lib/pdf-lib`. No Chromium, no puppeteer, no browser rendering.

### REQ-002 — generateIngresoReceipt(data)
Generates intake receipt PDF. Includes: callId, client name, vehicle info, intake date, damage notes, signature image (if present).

### REQ-003 — generateControlReport(data)
Generates quality control report PDF. Includes: callId, control date, technician, checklist fields, observations.

### REQ-004 — generateEntregaReceipt(data)
Generates delivery receipt PDF. Includes: callId, delivery date, client name, items delivered, client signature.

### REQ-005 — generateCierreReport(data)
Generates closure report PDF. Includes: callId, closure date, final status, total cost if present.

### REQ-006 — Output Format
Each method returns `Promise<Buffer>`. Never throws on missing optional fields — uses empty string placeholder.

### REQ-007 — No External Fonts at Runtime
MUST NOT fetch fonts from network. Use `StandardFonts.Helvetica` (bundled with pdf-lib) as default.

### REQ-008 — Minimal Styling
Professional, readable layout. No images required (signature is optional base64 embed). Header with form title, footer with generation timestamp.

## Scenarios

```
SCENARIO: generateIngresoReceipt returns Buffer
  GIVEN valid ingreso form data
  WHEN generateIngresoReceipt(data) is called
  THEN returns Buffer with length > 0
  AND PDF contains callId text

SCENARIO: generateControlReport returns Buffer
  GIVEN valid control form data
  WHEN generateControlReport(data) is called
  THEN returns Buffer with length > 0

SCENARIO: generateEntregaReceipt returns Buffer
  GIVEN valid entrega form data
  WHEN generateEntregaReceipt(data) is called
  THEN returns Buffer with length > 0

SCENARIO: generateCierreReport returns Buffer
  GIVEN valid cierre form data
  WHEN generateCierreReport(data) is called
  THEN returns Buffer with length > 0

SCENARIO: missing optional fields don't throw
  GIVEN ingreso data with no signature field
  WHEN generateIngresoReceipt(data) is called
  THEN returns Buffer without throwing

SCENARIO: no network calls during generation
  GIVEN network is mocked/offline
  WHEN any generate* method is called
  THEN completes successfully (uses bundled fonts only)
```
