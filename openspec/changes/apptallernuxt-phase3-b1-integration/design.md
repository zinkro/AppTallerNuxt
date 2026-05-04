# Design: Phase 3.0 — Foundation Infrastructure

## Technical Approach

Introduce three injectable server utilities (`sbo9Client`, `redisClient`, `pdfGenerator`) plus shared types and mock fixtures — all with zero coupling to existing Phase 2 stubs. Each utility is a pure TypeScript module. Phase 3.A–D will call them by replacing stub bodies; no stub signatures change.

## Architecture Decisions

| Decision | Choice | Alternatives | Rationale |
|----------|--------|--------------|-----------|
| HTTP client | Native `$fetch` (Nuxt built-in) | axios, node-fetch | Zero new runtime dep; already available in server context; supports retry via wrapper |
| Redis client | `ioredis` | native `redis`, `@upstash/redis` | Full ioredis types, mature reconnect logic, easy mock (`ioredis/built/utils/RedisCommander`) |
| PDF engine | `@pdf-lib/pdf-lib` | pdfmake, puppeteer | No headless browser, StandardFonts built-in, outputs Buffer, pure Node |
| Type location | `types/sbo9.ts` (project-level) | `server/utils/types/` | Shared with client composables if needed; consistent with Nuxt convention |
| Error strategy | Custom `SBO9APIError` extends `Error` | plain objects, H3 `createError` | Typed `.code` field enables exhaustive switch in callers; serializable |
| Mock layer | MSW + static JSON fixtures | Vitest `vi.mock`, nock | MSW intercepts at network level; same mocks reusable for unit + integration |

## Data Flow

```
Browser
  │  1. Fill form → Pinia + localStorage (Phase 2)
  │  2. "Guardar Draft"
  ▼
server/api/sbo9/ingreso/draft.post.ts
  │  → redisClient.saveDraft(key, data, ttl)
  │       ├─ Redis OK  → 200
  │       └─ Redis ERR → catch silently → 200 (client localStorage already has it)

  │  3. "Enviar"
  ▼
server/api/sbo9/ingreso/submit.post.ts
  │  a. sbo9Client.getServiceCall(callId)      ← GET /sapServiceCall?callId=…
  │  b. pdfGenerator.generateIngresoReceipt()  ← returns Buffer
  │  c. sbo9Client.uploadAttachment(callId, buf)← POST …/adjuntos
  │  d. sbo9Client.notifyEmail(callId, payload) ← POST …/notificacion
  │  e. redisClient.deleteDraft(key)            ← fire-and-forget
  └─ redirect hint → CONTROL form
```

```
sbo9Client error flow:
  fetch() → 200 → resolve(T)
           → 404 → reject(SBO9APIError 'NOT_FOUND')
           → 502 → retry 3× (0ms / 500ms / 1000ms)
                     └─ exhausted → reject('RETRY_EXHAUSTED')
           → timeout 5s → reject('TIMEOUT')
           → catch → reject('NETWORK_ERROR')
  All errors → console.error + Sentry.captureException (if SENTRY_DSN set)
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `types/sbo9.ts` | Create | `ServiceCall`, `FormSubmissionRequest`, `SBO9APIError`, error code union |
| `server/utils/sbo9Client.ts` | Create | HTTP wrapper: `getServiceCall`, `uploadAttachment`, `notifyEmail` + retry |
| `server/utils/redisClient.ts` | Create | `saveDraft`, `loadDraft`, `deleteDraft`; env-gated; no-op fallback |
| `server/utils/pdfGenerator.ts` | Create | 4 methods returning `Buffer`; StandardFonts only |
| `server/__tests__/fixtures/sbo9dataapi/serviceCall.success.json` | Create | Happy-path fixture |
| `server/__tests__/fixtures/sbo9dataapi/serviceCall.404.json` | Create | |
| `server/__tests__/fixtures/sbo9dataapi/serviceCall.502.json` | Create | |
| `server/__tests__/fixtures/sbo9dataapi/adjuntos.success.json` | Create | |
| `server/__tests__/fixtures/sbo9dataapi/notificacion.success.json` | Create | |
| `server/__tests__/mocks/sbo9Handlers.ts` | Create | MSW handlers using fixtures |
| `server/__tests__/integration/foundation.test.ts` | Create | sbo9Client + redisClient unit/integration tests |
| `package.json` | Modify | Add `@pdf-lib/pdf-lib`, `ioredis` |
| `server/utils/sbo9-error-handler.ts` | Keep | Existing — not modified |
| `server/api/sbo9/ingreso/submit.post.ts` | Keep stub | Modified in Phase 3.A |

## Interfaces / Contracts

```typescript
// types/sbo9.ts
export type SBO9ErrorCode =
  | 'NOT_FOUND' | 'RETRY_EXHAUSTED' | 'TIMEOUT' | 'NETWORK_ERROR' | 'UNKNOWN'

export class SBO9APIError extends Error {
  constructor(public readonly code: SBO9ErrorCode, message: string) {
    super(message)
    this.name = 'SBO9APIError'
  }
}

export interface ServiceCall {
  callId: string
  clientName: string
  clientRut: string
  vehiclePlate: string
  vehicleModel: string
  mileage: number
  status: string
  createdAt: string
}

export interface FormSubmissionRequest {
  callId: string
  formType: 'INGRESO' | 'CONTROL' | 'ENTREGA' | 'CIERRE'
  fields: Record<string, unknown>
  attachmentBuffer?: Buffer
}
```

```typescript
// server/utils/redisClient.ts (shape)
export interface DraftClient {
  saveDraft(key: string, data: unknown, ttlSeconds?: number): Promise<void>
  loadDraft(key: string): Promise<unknown | null>
  deleteDraft(key: string): Promise<void>
}
// Key pattern: draft:{form}:{callId}:{userId}
// Default TTL: REDIS_DRAFT_TTL_SECONDS env (default 86400)
// Server-side: ioredis or no-op if REDIS_URL missing
```

## Testing Strategy

| Layer | What | Approach |
|-------|------|----------|
| Unit | `sbo9Client` retry + error codes | Vitest `vi.spyOn(globalThis, 'fetch')`, assert 3 retries on 502 |
| Unit | `redisClient` TTL + fallback | ioredis mock (`jest-mock-extended` pattern) or manual stub |
| Unit | `pdfGenerator` output | Assert Buffer non-empty, page count = 1 |
| Integration | Full submit flow | MSW intercepts `/sapServiceCall*`; assert correct call sequence |
| Regression | Phase 2 tests | Run full suite — 0 failures allowed |

No real HTTP calls. No real Redis in CI. `REDIS_URL` unset → no-op client.

## Migration / Rollout

No migration required. Foundation utilities are additive. Phase 2 stubs continue to work unchanged. Phase 3.A–D can be delivered as separate PRs each importing from Foundation.

## Open Questions

- [ ] `ioredis` vs native `redis` package — confirm with Pablo before `sdd-tasks` (ioredis assumed)
- [ ] Sentry DSN: already configured in Nuxt? If not, Sentry calls are no-ops wrapped in `try/catch`
