# Spec: control-b1-draft-post

**Capability**: Save CONTROL form draft to Redis  
**Endpoint**: `POST /api/sbo9/control/draft`  
**Phase**: 3.B

---

## Requirements

### R1 — Save draft to Redis
Given a valid request body with `callId` and `formData`,  
When the endpoint is called,  
Then save to Redis key `draft:CONTROL:{callId}:default-user` with 24h TTL,  
And return `{ draftId: 'draft:CONTROL:{callId}:default-user', timestamp: <ISO> }`.

### R2 — 400 on missing callId
Given a request body without `callId`,  
When the endpoint is called,  
Then return HTTP 400 with `{ error: 'callId is required' }`.

### R3 — Partial step save
Given a request with `step: 2` and only step 2 fields,  
When the endpoint is called,  
Then save only the provided step data (do not overwrite other steps).

### R4 — Redis down graceful degradation
Given Redis is unavailable,  
When the endpoint is called,  
Then return HTTP 200 with `{ draftId: null, timestamp: <ISO>, cached: false }` — do not 500.

### R5 — Idempotent
Given the same `callId` is posted twice,  
When the second request arrives,  
Then overwrite the existing Redis key (upsert behavior, reset TTL).

---

## Scenarios

```
SCENARIO: Successful draft save
  Given body { callId: 'SC-001', step: 2, formData: { inputControl01: 'check', ... } }
  When POST /api/sbo9/control/draft
  Then 200 { draftId: 'draft:CONTROL:SC-001:default-user', timestamp: '...', cached: true }

SCENARIO: Missing callId
  Given body { step: 2, formData: {} }
  When POST /api/sbo9/control/draft
  Then 400 { error: 'callId is required' }

SCENARIO: Redis unavailable
  Given Redis connection error
  When POST /api/sbo9/control/draft
  Then 200 { draftId: null, timestamp: '...', cached: false }
```
