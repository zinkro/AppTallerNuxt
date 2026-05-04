# Spec: control-b1-submit

**Capability**: Submit CONTROL form — PDF + photo to B1, notify email  
**Endpoint**: `POST /api/sbo9/control/submit`  
**Content-Type**: `multipart/form-data`  
**Phase**: 3.B

---

## Requirements

### R1 — Full submit flow
Given a valid multipart request with all required fields and `FotoTablero` file,  
When the endpoint is called,  
Then execute in sequence:
1. Validate all 10 radios + `callId` (sync)
2. `getServiceCall(callId)` → merge with form data
3. `generateControlReport(mergedData)` → PDF buffer
4. `uploadAttachment(callId, pdfBuffer, 'pdf')` → B1 attachment
5. `uploadAttachment(callId, photoBuffer, 'jpg')` → B1 attachment (photo)
6. `notifyEmail(callId, { formType: 'CONTROL' })` — non-blocking (fire-and-forget)
7. `deleteDraft('draft:CONTROL:{callId}:default-user')` — fire-and-forget
8. Return `{ success: true, docId: callId }`

### R2 — 400 on missing required fields
Given a request missing any radio field (`inputControl01`–`inputControl10`) or `callId`,  
When the endpoint is called,  
Then return HTTP 400 with `{ error: 'Missing required fields', missing: [...] }`.

### R3 — 400 on invalid radio values
Given `inputControl01`–`inputControl09` not in `['check', 'ninguno']`,  
Or `inputControl10` not in `['si', 'n-a', 'no']`,  
When the endpoint is called,  
Then return HTTP 400 with `{ error: 'Invalid radio value', field: '...' }`.

### R4 — 400 on missing FotoTablero
Given a request with no `FotoTablero` file,  
When the endpoint is called,  
Then return HTTP 400 with `{ error: 'FotoTablero is required' }`.

### R5 — 400 on invalid photo format
Given `FotoTablero` is not JPG or PNG, or exceeds 5MB,  
When the endpoint is called,  
Then return HTTP 400 with `{ error: 'Invalid photo: must be JPG/PNG < 5MB' }`.

### R6 — 502 on B1 getServiceCall failure
Given B1 returns 4xx/5xx on `getServiceCall`,  
When the endpoint is called,  
Then return HTTP 502 with `{ error: 'B1 ServiceCall unavailable' }`.

### R7 — 502 on PDF upload failure
Given PDF upload to B1 fails,  
When the endpoint is called,  
Then return HTTP 502 with `{ error: 'PDF upload failed' }`.

### R8 — Photo upload failure does NOT fail submission
Given photo upload to B1 fails after PDF was uploaded successfully,  
When this happens,  
Then log the error, continue flow, and return `{ success: true, docId: callId, photoUploaded: false }`.

### R9 — 502 on PDF generation failure
Given `generateControlReport()` throws,  
When the endpoint is called,  
Then return HTTP 502 with `{ error: 'PDF generation failed' }`.

### R10 — Email failure is non-blocking
Given `notifyEmail()` throws,  
When this happens after successful PDF + photo upload,  
Then log the error and still return `{ success: true, docId: callId }`.

---

## Scenarios

```
SCENARIO: Full happy path
  Given multipart body { callId: 'SC-001', inputControl01: 'check', ..., inputControl10: 'si', FotoTablero: <file> }
  When POST /api/sbo9/control/submit
  Then 200 { success: true, docId: 'SC-001' }
  And PDF uploaded to B1
  And photo uploaded to B1
  And email notification fired

SCENARIO: Missing radio field
  Given body without inputControl05
  When POST /api/sbo9/control/submit
  Then 400 { error: 'Missing required fields', missing: ['inputControl05'] }

SCENARIO: Invalid radio value
  Given inputControl01 = 'maybe'
  When POST /api/sbo9/control/submit
  Then 400 { error: 'Invalid radio value', field: 'inputControl01' }

SCENARIO: Missing photo
  Given no FotoTablero in multipart
  When POST /api/sbo9/control/submit
  Then 400 { error: 'FotoTablero is required' }

SCENARIO: Photo too large (>5MB)
  Given FotoTablero file = 6MB PNG
  When POST /api/sbo9/control/submit
  Then 400 { error: 'Invalid photo: must be JPG/PNG < 5MB' }

SCENARIO: B1 down
  Given sbo9dataapi returns 503
  When POST /api/sbo9/control/submit
  Then 502 { error: 'B1 ServiceCall unavailable' }

SCENARIO: Photo upload fails
  Given PDF upload succeeds, photo upload throws
  When POST /api/sbo9/control/submit
  Then 200 { success: true, docId: 'SC-001', photoUploaded: false }
```
