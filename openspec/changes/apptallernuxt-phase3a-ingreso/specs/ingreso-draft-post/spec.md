# Spec: ingreso-draft-post

## Capability
POST endpoint that persists INGRESO form draft to Redis. Silent fallback if Redis is unavailable.

**File**: `server/api/sbo9/ingreso/draft.post.ts`  
**Route**: `POST /api/sbo9/ingreso/draft`

---

## Requirements

### REQ-001 — Body Validation
MUST reject requests without `callId` with HTTP 400.

```
400 { message: "callId requerido" }
```
Body parsed with `readBody(event)`. Zod schema validates minimum required fields.

### REQ-002 — Redis Persistence
MUST call `redisClient.saveDraft("draft:INGRESO:{callId}", payload)`.  
Key pattern: `draft:INGRESO:{callId}` (no userId — Phase 3.A).  
Full payload (all form fields passed in body) stored as-is.

### REQ-003 — Silent Redis Fallback
IF Redis is unavailable: MUST return 200 (success) without throwing.  
No error surfaced to client — localStorage is the implicit backup on the frontend.

### REQ-004 — Response Shape
```typescript
{
  draftId: string    // "draft:INGRESO:{callId}"
  timestamp: string  // ISO 8601 UTC
}
```

### REQ-005 — No-Op on Redundant Saves
Multiple saves with same callId overwrite the previous draft. This is by design (auto-save debounce).

---

## Scenarios

```
SCENARIO: Valid body with callId saved to Redis
  GIVEN POST body { callId: "SC-001", step: 2, tableroCondicion: "bueno" }
  WHEN POST /api/sbo9/ingreso/draft
  THEN 200 { draftId: "draft:INGRESO:SC-001", timestamp: <ISO> }
  AND redisClient.saveDraft called with key "draft:INGRESO:SC-001"

SCENARIO: Missing callId in body
  GIVEN POST body { step: 1, cardName: "Test" } (no callId)
  WHEN POST /api/sbo9/ingreso/draft
  THEN 400 { message: "callId requerido" }

SCENARIO: Redis down → silent success
  GIVEN REDIS_URL unset / Redis connection fails
  AND POST body { callId: "SC-001", step: 1 }
  WHEN POST /api/sbo9/ingreso/draft
  THEN 200 { draftId: "draft:INGRESO:SC-001", timestamp: <ISO> }
  AND no error thrown
```
