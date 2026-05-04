# Design: Phase 3.A — INGRESO Endpoints

## Technical Approach

Replace Phase 2 stubs in `draft.post.ts` and `submit.post.ts`, and create the new `draft.get.ts`, all wiring the Phase 3.0 utilities (`sbo9Client`, `redisClient`, `pdfGenerator`) already deployed. Extend `ServiceCall` type with 5 optional vehicle fields. Add Zod validation on submit. Tests mock both utilities — no real I/O.

## Architecture Decisions

| Decision | Choice | Alternatives | Rationale |
|----------|--------|--------------|-----------|
| Draft key pattern | `draft:INGRESO:{callId}` (no userId) | `draft:INGRESO:{callId}:{userId}` | Phase 3.A is single-user; matches Phase 3.0 design note; trivially extendable later |
| Zod validation location | Inside handler, inline schema | Separate `schemas/` file | Phase 3.A scope is one form; extract when Control/Entrega/Cierre follow |
| File handling in submit | `readMultipartFormData` → embed in PDF | Dedicated attachment endpoint | Simpler for Phase 3.A; keeps API surface minimal |
| Email notification | Non-blocking `notifyEmail(...).catch(warn)` | Blocking | Email failure must not fail the submit; consistent with Phase 3.0 design |
| `DraftResponse.timestamp` | Return `number` (Unix ms) | ISO string | Spec says `timestamp: number`; draft.post stub currently returns ISO string — fix this in MODIFY |
| Type extension location | `server/utils/types/sbo9.ts` (existing) | New `types/ingresoTypes.ts` | Keep types co-located; optional fields don't break existing fixtures |

## Data Flow

```
GET /api/sbo9/ingreso/draft?callId=…
  │
  ├─ loadDraft("draft:INGRESO:{callId}")
  │     ├─ hit  → merge Redis draft + B1 call → 200
  │     └─ miss → getServiceCall(callId)
  │                   ├─ 200 → return B1 fields → 200
  │                   ├─ NOT_FOUND → 404
  │                   └─ RETRY_EXHAUSTED/TIMEOUT → 502

POST /api/sbo9/ingreso/draft
  │
  ├─ Zod: require callId
  ├─ saveDraft("draft:INGRESO:{callId}", {callId, step, formData, timestamp}, 86400)
  │     └─ Redis error → silent, continue
  └─ return { draftId: "draft:{callId}", timestamp: Date.now() }

POST /api/sbo9/ingreso/submit
  │
  ├─ Zod: validate body (callId, aceptacionEmail, aceptacionNombre required)
  ├─ getServiceCall(callId)           ← blocking; 404/502 → error
  ├─ readMultipartFormData()          ← extract tableroFoto, inspeccionFotos
  ├─ generateIngresoReceipt(data)     ← blocking; error → 500
  ├─ uploadAttachment(callId, buf)    ← blocking; RETRY_EXHAUSTED → 502
  ├─ notifyEmail(callId, payload)     ← non-blocking; failure → warn only
  ├─ deleteDraft(key)                 ← fire-and-forget
  └─ return { success: true, docId }
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `server/api/sbo9/ingreso/draft.get.ts` | Create | GET handler: load draft from Redis, merge with B1 call |
| `server/api/sbo9/ingreso/draft.post.ts` | Modify | Replace stub: Zod validate + `saveDraft` + return `timestamp: number` |
| `server/api/sbo9/ingreso/submit.post.ts` | Modify | Replace stub: Zod + full submit flow (getServiceCall → PDF → upload → notify → deleteDraft) |
| `server/utils/types/sbo9.ts` | Modify | Extend `ServiceCall` with optional: `itemCode?`, `serialNumber?`, `color?`, `year?`, `vin?` |
| `server/__tests__/api/sbo9/ingreso/draft.get.test.ts` | Create | 5 scenarios for GET handler |
| `server/__tests__/api/sbo9/ingreso/draft.post.test.ts` | Create | 4 scenarios for POST draft |
| `server/__tests__/api/sbo9/ingreso/submit.post.test.ts` | Create | 4 scenarios for POST submit |

## Interfaces / Contracts

```typescript
// types/sbo9.ts — extended ServiceCall
export interface ServiceCall {
  callId: string
  clientName: string
  clientRut: string
  vehiclePlate: string
  vehicleModel: string
  mileage: number
  status: string
  createdAt: string
  // Phase 3.A additions (optional — backward compatible)
  itemCode?: string
  serialNumber?: string
  color?: string
  year?: string
  vin?: string
}

// Draft GET response shape
interface DraftGetResponse extends ServiceCall {
  step?: number
  formData?: Record<string, unknown>
}

// Draft POST body (Zod schema)
const draftSchema = z.object({
  callId: z.string().min(1),
  step: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  formData: z.record(z.unknown()),
})

// Submit POST body (Zod schema — key fields)
const submitSchema = z.object({
  callId: z.string().min(1),
  aceptacionEmail: z.string().email().trim(),
  aceptacionNombre: z.string().min(1).trim(),
  // + remaining 24 form fields as z.string().optional()
})
```

## Error Mapping

| Source error | HTTP response |
|---|---|
| `SBO9APIError('NOT_FOUND')` | 404 `{ error: "Service call not found in B1" }` |
| `SBO9APIError('RETRY_EXHAUSTED' \| 'TIMEOUT')` | 502 `{ error: "B1 service unavailable", retryable: true }` |
| Zod parse fail | 400 `{ error: "...", issues: [...] }` |
| `pdfGenerator` throw | 500 `{ error: "Submission failed" }` |
| Redis error | silent — logged, continue |

## Testing Strategy

| Layer | What | Approach |
|-------|------|----------|
| Unit | `draft.get` — Redis hit, miss, B1 404, B1 502 | `vi.mock('../../../utils/redisClient')`, `vi.mock('../../../utils/sbo9Client')` |
| Unit | `draft.post` — happy path, missing callId, Redis error | Same mocks |
| Unit | `submit.post` — happy path, 404, 502, PDF error | Mock all 4 utils |
| Fixture reuse | B1 responses | Use fixtures from `server/__tests__/fixtures/sbo9dataapi/` (Phase 3.0) |

No real B1 calls. No real Redis. `REDIS_URL` absent in tests → no-op client (by Phase 3.0 design).

## Migration / Rollout

No migration required. Stubs are replaced in-place; signatures change minimally (timestamp type fix). Phase 3.0 foundation must be deployed first.

## Open Questions

- [ ] Does `pdfGenerator.generateIngresoReceipt` accept photos (Buffer[]) already, or needs extension for Phase 3.A? Review current signature before implementing submit.
