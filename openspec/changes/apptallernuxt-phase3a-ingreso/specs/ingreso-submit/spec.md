# Spec: ingreso-submit

## Capability
POST endpoint that executes the full INGRESO B1 submission: validate → confirm ServiceCall → generate PDF → upload PDF → notify email → cleanup draft.

**File**: `server/api/sbo9/ingreso/submit.post.ts`  
**Route**: `POST /api/sbo9/ingreso/submit`

---

## Requirements

### REQ-001 — Required Field Validation
MUST reject with 400 if any of these are missing:
- `callId` (= `form.docEntry` from Pinia store)
- `aceptacionEmail`
- `aceptacionNombre`
- `firma` (base64 string)

```
400 { field: "callId", message: "Campo requerido" }
```

### REQ-002 — B1 ServiceCall Confirmation (blocking)
MUST call `sbo9Client.getServiceCall(callId)` to confirm ServiceCall exists.  
IF NOT_FOUND: return 404, abort.  
IF RETRY_EXHAUSTED: return 502, abort.

### REQ-003 — PDF Generation (blocking)
MUST call `pdfGenerator.generateIngresoReceipt({ callId, clientName, vehiclePlate, mileage, tableroCondicion, tableroLimpieza, tablerodanos, accesorios, inspeccionChecks, aceptacionEmail, aceptacionNombre, ... })`.  
IF error: return 500, abort.

### REQ-004 — PDF Upload (blocking)
MUST call `sbo9Client.uploadAttachment(callId, pdfBuffer, 'PDF')`.  
IF error: return 502, abort.

### REQ-005 — Email Notification (non-blocking)
MUST call `sbo9Client.notifyEmail(callId, { emailDestinatario, nombreDestinatario, patente })`.  
IF error: do NOT abort. Return 200 with `{ ..., emailWarning: true }`.

### REQ-006 — Draft Cleanup (fire-and-forget)
MUST call `redisClient.deleteDraft("draft:INGRESO:{callId}")` after successful upload.  
Errors ignored. Does not affect response.

### REQ-007 — Success Response
```typescript
{
  success: true
  docId: string       // = callId
  message: string     // "Ingreso registrado en B1"
  emailWarning?: true // only present if email step failed
}
```

### REQ-008 — Sequential Step Order
Steps MUST execute in order: REQ-002 → REQ-003 → REQ-004 → REQ-005 → REQ-006.  
Steps 002–004 are blocking (any failure aborts). Steps 005–006 are non-blocking.

---

## Scenarios

```
SCENARIO: Full happy path
  GIVEN valid body with all required fields, B1 OK, PDF OK, upload OK, email OK
  WHEN POST /api/sbo9/ingreso/submit
  THEN 200 { success: true, docId: "SC-001", message: "Ingreso registrado en B1" }
  AND deleteDraft called for "draft:INGRESO:SC-001"

SCENARIO: callId not found in B1
  GIVEN callId="SC-999" not in B1 (NOT_FOUND)
  WHEN POST /api/sbo9/ingreso/submit
  THEN 404 { message: "Llamada de servicio no encontrada" }

SCENARIO: B1 unreachable (RETRY_EXHAUSTED)
  GIVEN B1 returns RETRY_EXHAUSTED after 3 retries
  WHEN POST /api/sbo9/ingreso/submit
  THEN 502 { message: "Servicio no disponible, intente nuevamente" }

SCENARIO: Email fails → non-blocking
  GIVEN B1 OK, PDF OK, upload OK, notifyEmail throws
  WHEN POST /api/sbo9/ingreso/submit
  THEN 200 { success: true, docId: "SC-001", emailWarning: true }

SCENARIO: Missing required field
  GIVEN body missing aceptacionEmail
  WHEN POST /api/sbo9/ingreso/submit
  THEN 400 { field: "aceptacionEmail", message: "Campo requerido" }

SCENARIO: Draft deleted on successful submit
  GIVEN full happy path succeeds
  WHEN POST /api/sbo9/ingreso/submit
  THEN redisClient.deleteDraft("draft:INGRESO:SC-001") was called
```
