# Spec: redis-draft-client

## Capability
Draft persistence layer with Redis primary storage, localStorage fallback (client), and no-op fallback (server).

## Requirements

### REQ-001 — Key Pattern
Draft key MUST follow: `draft:{form}:{callId}:{userId}`
- `form`: one of `ingreso | control | entrega | cierre`

### REQ-002 — saveDraft(form, callId, userId, data)
Saves JSON-serialized `data` to Redis with TTL from `DRAFT_TTL_SECONDS` env var (default: 86400 = 24h).

### REQ-003 — loadDraft(form, callId, userId)
Returns parsed draft object or `null` if not found / expired.

### REQ-004 — deleteDraft(form, callId, userId)
Removes the key from Redis. Silent if key doesn't exist.

### REQ-005 — Redis Unavailable Fallback
If Redis connection fails at any point:
- Server-side: log warning, return `null` / no-op silently — do NOT throw
- Client-side: use `localStorage` with the same key pattern transparently

### REQ-006 — TTL Source
TTL MUST be read from `process.env.DRAFT_TTL_SECONDS`. Default: `86400`.

## Scenarios

```
SCENARIO: saveDraft and loadDraft happy path
  GIVEN Redis is available
  WHEN saveDraft("ingreso", "SC-001", "user1", { field: "val" })
  AND  loadDraft("ingreso", "SC-001", "user1")
  THEN returns { field: "val" }

SCENARIO: loadDraft returns null when missing
  GIVEN Redis is available, key does not exist
  WHEN loadDraft("ingreso", "SC-001", "user1")
  THEN returns null

SCENARIO: deleteDraft removes key
  GIVEN a saved draft exists
  WHEN deleteDraft("ingreso", "SC-001", "user1")
  AND  loadDraft("ingreso", "SC-001", "user1")
  THEN returns null

SCENARIO: TTL applied on save
  GIVEN DRAFT_TTL_SECONDS = 86400
  WHEN saveDraft is called
  THEN Redis key TTL is set to 86400 seconds

SCENARIO: Redis unavailable — server no-op
  GIVEN Redis connection is refused
  WHEN saveDraft is called server-side
  THEN no exception thrown, warning logged

SCENARIO: Redis unavailable — server load returns null
  GIVEN Redis connection is refused
  WHEN loadDraft is called server-side
  THEN returns null without throwing

SCENARIO: correct key pattern
  GIVEN form="control", callId="SC-002", userId="u42"
  WHEN any operation is performed
  THEN Redis key used is "draft:control:SC-002:u42"
```
