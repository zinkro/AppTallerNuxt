# Spec: sbo9-client

## Capability
HTTP client wrapping sbo9dataapi REST API with retry, auth, and typed error handling.

## Requirements

### REQ-001 — Base Configuration
The client MUST read `SBO9_BASE_URL` and `SBO9_SECRET` from environment at module load time.
- Production default: `https://sbo9dataapi.autovidrios.cl`
- Docker default: `http://172.18.0.15:8080`

### REQ-002 — Auth Header
Every request MUST include `X-Internal-Secret: {SBO9_SECRET}` header.

### REQ-003 — getServiceCall(callId)
`GET /sapServiceCall?callId={callId}` → returns `ServiceCall`.
- On 404 → throws `SBO9APIError` with `code: 'NOT_FOUND'`
- On 5xx → triggers retry

### REQ-004 — uploadAttachment(callId, file)
`POST /sapServiceCall/{callId}/adjuntos` with multipart body.
- On success → returns `{ success: true, adjuntoId: string }`
- On 5xx → triggers retry

### REQ-005 — notifyEmail(callId, payload)
`POST /sapServiceCall/{callId}/notificacion` with JSON body.
- On success → returns `{ success: true }`
- On 5xx → triggers retry

### REQ-006 — Retry Logic
On 5xx or network timeout, retry up to 3 times with exponential backoff:
- Attempt 1: immediate
- Attempt 2: 500ms delay
- Attempt 3: 1000ms delay
- After 3 failures → throws `SBO9APIError` with `code: 'RETRY_EXHAUSTED'`

### REQ-007 — Error Typing
All errors MUST be `SBO9APIError` (from `types/sbo9.ts`), never raw exceptions.

## Scenarios

```
SCENARIO: getServiceCall happy path
  GIVEN callId = "SC-001" exists in sbo9dataapi
  WHEN getServiceCall("SC-001") is called
  THEN returns ServiceCall object with expected fields

SCENARIO: getServiceCall not found
  GIVEN callId = "SC-999" does not exist
  WHEN getServiceCall("SC-999") is called
  THEN throws SBO9APIError { code: 'NOT_FOUND', status: 404 }

SCENARIO: retry on 502
  GIVEN sbo9dataapi returns 502 on first 2 calls, then 200
  WHEN getServiceCall("SC-001") is called
  THEN retries twice, returns ServiceCall on 3rd attempt

SCENARIO: retry exhausted
  GIVEN sbo9dataapi always returns 503
  WHEN getServiceCall("SC-001") is called
  THEN throws SBO9APIError { code: 'RETRY_EXHAUSTED' } after 3 attempts

SCENARIO: auth header always sent
  GIVEN any request is made
  WHEN the request is captured by mock
  THEN X-Internal-Secret header is present with correct value

SCENARIO: uploadAttachment success
  GIVEN callId = "SC-001", valid file buffer
  WHEN uploadAttachment("SC-001", file) is called
  THEN returns { success: true, adjuntoId: "adj-123" }

SCENARIO: notifyEmail success
  GIVEN callId = "SC-001", valid email payload
  WHEN notifyEmail("SC-001", payload) is called
  THEN returns { success: true }
```
