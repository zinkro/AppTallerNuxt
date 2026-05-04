# Spec: control-photo-handling

**Capability**: FotoTablero multipart upload in CONTROL submit  
**Phase**: 3.B  
**Depends on**: spec-submit.md

---

## Context

CONTROL is the first form in the sequence (3.A–3.D) to include a binary photo upload. This spec covers the multipart parsing and photo attachment flow specifically.

## Technical Contract

### Multipart Parsing
- Use `readMultipartFormData(event)` from H3 (Nuxt built-in)
- Fields arrive as `MultipartData[]` — each has `name`, `data` (Buffer), `type`, `filename`
- Text fields (radios, callId) arrive as UTF-8 buffers — decode with `item.data.toString('utf-8')`
- Photo field arrives with `name: 'FotoTablero'` and binary `data`

### Photo Validation
| Check | Value | Error |
|-------|-------|-------|
| Field present | `FotoTablero` in parts | 400 `FotoTablero is required` |
| MIME type | `image/jpeg` or `image/png` | 400 `Invalid photo type` |
| File size | `data.length <= 5 * 1024 * 1024` | 400 `Photo exceeds 5MB` |

### Upload Flow
```
const parts = await readMultipartFormData(event)
const photoItem = parts.find(p => p.name === 'FotoTablero')
// validate presence, type, size
await sbo9Client.uploadAttachment(callId, pdfBuffer, 'pdf')   // step 1
await sbo9Client.uploadAttachment(callId, photoItem.data, 'jpg')  // step 2 — may fail gracefully
```

### `uploadAttachment` Signature (from Phase 3.0)
```typescript
uploadAttachment(callId: string, buffer: Buffer, type: 'pdf' | 'jpg'): Promise<void>
```

---

## Requirements

### R1 — Photo field name is `FotoTablero`
The multipart field name in the form MUST be `FotoTablero`. Any other name is ignored.

### R2 — Photo arrives as binary Buffer
The H3 `readMultipartFormData` result for `FotoTablero` MUST be read as raw `Buffer` (not string).

### R3 — Type check by MIME, not extension
Validate `item.type` (MIME), not `item.filename` extension. Filenames can be spoofed.

### R4 — Photo uploaded after PDF
PDF upload MUST complete before photo upload begins (sequential, not parallel).

### R5 — Photo upload failure is soft
If photo upload throws, catch and continue. Log: `[CONTROL submit] photo upload failed: {error}`.  
Response includes `photoUploaded: false` flag.

---

## Scenarios

```
SCENARIO: Valid JPEG photo
  Given FotoTablero = 2MB JPEG file
  Then passes validation, uploaded as 'jpg' attachment

SCENARIO: Valid PNG photo
  Given FotoTablero = 3MB PNG file
  Then passes validation, uploaded as 'jpg' attachment (type treated as image)

SCENARIO: Wrong MIME
  Given FotoTablero type = 'application/pdf'
  Then 400 { error: 'Invalid photo type' }

SCENARIO: Too large
  Given FotoTablero = 6MB JPEG
  Then 400 { error: 'Photo exceeds 5MB' }

SCENARIO: Upload soft failure
  Given uploadAttachment(callId, photo, 'jpg') throws network error
  Then 200 { success: true, docId: callId, photoUploaded: false }
  And warning logged
```
