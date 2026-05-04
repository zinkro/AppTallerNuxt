# Spec: ingreso-draft-get

## Capability
GET endpoint that loads INGRESO form data — from Redis draft if available, fallback to B1 ServiceCall.

**File**: `server/api/sbo9/ingreso/draft.get.ts`  
**Route**: `GET /api/sbo9/ingreso/draft?callId={callId}`

---

## Requirements

### REQ-001 — Query Param Validation
MUST reject requests without `callId` with HTTP 400.

```
400 { message: "callId requerido" }
```

### REQ-002 — Redis Draft Load
MUST attempt `redisClient.loadDraft("draft:INGRESO:{callId}")` first.  
IF draft found: return draft data directly (200).  
IF Redis is down: continue to REQ-003 silently (no error thrown).

### REQ-003 — B1 Fallback
IF no draft in Redis: call `sbo9Client.getServiceCall(callId)`.  
IF ServiceCall found: map to INGRESO Step 1 field shape and return (200).  
IF ServiceCall NOT found (SBO9APIError code `NOT_FOUND`): return 404.  
IF B1 unreachable (SBO9APIError code `RETRY_EXHAUSTED`): return 502.

### REQ-004 — Response Shape (B1 fallback path)
```typescript
{
  docEntry: string        // = callId
  docStatus: string       // ServiceCall.status
  docDate: string         // ServiceCall.openDate (ISO)
  cardCode: string        // ServiceCall.clientRut (if present) or ""
  cardName: string        // ServiceCall.clientName
  itemCode: string        // ServiceCall.itemCode or ""
  itemName: string        // ServiceCall.vehicleModel
  serialNumber: string    // ServiceCall.serialNumber or ""
  km: string              // ServiceCall.mileage (as string)
  color: string           // ServiceCall.color or ""
  year: string            // ServiceCall.year or ""
  placa: string           // ServiceCall.vehiclePlate
  vin: string             // ServiceCall.vin or ""
}
```

### REQ-005 — Response Shape (Redis path)
Return the stored draft object as-is. Must include at minimum `docEntry` (= callId).

### REQ-006 — No Auth (Phase 3.A)
Redis key is `draft:INGRESO:{callId}` — no userId component until Phase 3.F.

---

## Scenarios

```
SCENARIO: Draft exists in Redis
  GIVEN callId=SC-001 has a saved draft in Redis
  WHEN GET /api/sbo9/ingreso/draft?callId=SC-001
  THEN 200 with draft data including all saved fields

SCENARIO: No draft → B1 has ServiceCall
  GIVEN callId=SC-002, no Redis draft, B1 returns ServiceCall
  WHEN GET /api/sbo9/ingreso/draft?callId=SC-002
  THEN 200 with { docEntry: "SC-002", cardName: "Cliente SA", placa: "AB1234", ... }

SCENARIO: No draft → B1 404
  GIVEN callId=SC-999, no Redis draft, B1 returns NOT_FOUND
  WHEN GET /api/sbo9/ingreso/draft?callId=SC-999
  THEN 404 { message: "Llamada de servicio no encontrada" }

SCENARIO: Missing callId
  GIVEN no callId query param
  WHEN GET /api/sbo9/ingreso/draft
  THEN 400 { message: "callId requerido" }

SCENARIO: Redis down → B1 fallback succeeds
  GIVEN Redis is unavailable, B1 returns ServiceCall for callId=SC-003
  WHEN GET /api/sbo9/ingreso/draft?callId=SC-003
  THEN 200 with B1-mapped data (Redis failure is silent)
```
