# Spec: control-b1-draft-get

**Capability**: Load CONTROL draft from Redis or B1 ServiceCall  
**Endpoint**: `GET /api/sbo9/control/draft?callId={callId}`  
**Phase**: 3.B

---

## Requirements

### R1 — Redis cache hit
Given a valid `callId` and an existing Redis draft under key `draft:CONTROL:{callId}:default-user`,  
When the endpoint is called,  
Then return the cached draft data with `source: 'redis'`.

### R2 — B1 fallback (no draft)
Given a valid `callId` and no Redis draft exists,  
When the endpoint is called,  
Then call `sbo9Client.getServiceCall(callId)` and return mapped Step 1 fields with `source: 'b1'`.

### R3 — 7-field mapping
Given a successful B1 ServiceCall response,  
When mapping to form data,  
Then include exactly:
- `callId` → `sc.callId`
- `custmrName` → `sc.clientName`
- `Vehiculo` → `sc.vehicleModel`
- `U_PATENTE` → `sc.vehiclePlate`
- `TipoServicio` → `sc.status`
- `U_TIPOVIDRIO` → `sc.itemCode ?? ''`
- `Aseguradora` → `sc.insurer ?? ''`

### R4 — 404 on missing ServiceCall
Given a `callId` that does not exist in B1,  
When the endpoint is called,  
Then return HTTP 404 with `{ error: 'ServiceCall not found' }`.

### R5 — 400 on missing callId
Given a request with no `callId` query param,  
When the endpoint is called,  
Then return HTTP 400 with `{ error: 'callId is required' }`.

### R6 — Redis down graceful degradation
Given Redis is unavailable,  
When the endpoint is called with a valid `callId`,  
Then fall through to B1 lookup (log warning, do not 500).

### R7 — Step 2 draft preserved
Given a Redis draft that contains both step 1 and step 2 data,  
When the endpoint is called,  
Then return the full draft including `step2` fields (radios + photo metadata).

---

## Scenarios

```
SCENARIO: Draft hit from Redis
  Given callId="SC-001" and Redis key "draft:CONTROL:SC-001:default-user" exists
  When GET /api/sbo9/control/draft?callId=SC-001
  Then 200 { source: 'redis', step1: {...}, step2: {...} }

SCENARIO: B1 fallback
  Given callId="SC-001" and no Redis draft
  When GET /api/sbo9/control/draft?callId=SC-001
  Then 200 { source: 'b1', step1: { callId: 'SC-001', Aseguradora: '' }, step2: null }

SCENARIO: Not found
  Given callId="SC-MISSING"
  When GET /api/sbo9/control/draft?callId=SC-MISSING
  Then 404 { error: 'ServiceCall not found' }

SCENARIO: Missing param
  When GET /api/sbo9/control/draft (no callId)
  Then 400 { error: 'callId is required' }
```
