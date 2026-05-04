# Phase 3.0 Foundation — PR2: redisClient + pdfGenerator + Fixtures

**Status**: ✅ READY FOR REVIEW & MERGE  
**Branch**: `feature/phase3-b1-integration-pr1-types-sbo9client` (chained on top of PR1)  
**Commit**: `f99d4d8` — "feat(phase3): add redisClient, pdfGenerator, fixtures, and integration tests (PR2)"  
**Prerequisite**: PR1 (d463e02) must be merged first  
**Part of**: Phase 3 B1 Integration (Chained PRs strategy)

---

## Summary

Completes Phase 3.0 Foundation infrastructure with draft persistence, PDF generation, and testing fixtures. Works alongside PR1 to provide complete B1 integration layer for all 4 forms (INGRESO, CONTROL, ENTREGA, CIERRE).

**No Phase 2 code modifications.** Pure new infrastructure (5 new utility files + 5 test files + 5 fixture files).

---

## Changes

### Files Added

| File | Type | LOC | Purpose |
|------|------|-----|---------|
| `server/utils/redisClient.ts` | Utility | 120 | Draft persistence: saveDraft, loadDraft, deleteDraft + 24h TTL + Redis fallback |
| `server/utils/pdfGenerator.ts` | Utility | 110 | PDF generation: 4 methods for INGRESO/CONTROL/ENTREGA/CIERRE forms |
| `server/__tests__/utils/redisClient.test.ts` | Tests | 100 | 12 unit tests (TTL, fallback, error handling, key pattern) |
| `server/__tests__/utils/pdfGenerator.test.ts` | Tests | 80 | 8 unit tests (buffer output, structure, fonts, no external deps) |
| `server/__tests__/mocks/sbo9Handlers.ts` | Mocks | 60 | $fetch stub helpers for integration testing |
| `server/__tests__/integration/foundation.test.ts` | Tests | 100 | 11 integration tests (draft + PDF + email flow) |
| `server/__tests__/fixtures/sbo9dataapi/*.json` | Fixtures | 150 | 5 JSON files (success responses, error scenarios) |

**Files Modified**

| File | Change | Details |
|------|--------|---------|
| `package.json` | Added deps | `pdf-lib`, `ioredis`, `@types/ioredis` (dev) |
| `.env.example` | Added config | `SBO9_API_URL`, `SBO9_API_SECRET`, `REDIS_DRAFT_TTL_SECONDS` |
| `.env.dev` | Updated | REDIS_URL for local development |

**Total**: ~720 LOC (source + tests + fixtures + config)

---

## Features

### redisClient.ts: Draft Persistence

```typescript
export async function saveDraft(
  form: FormType,
  callId: string,
  userId: string,
  data: FormData
): Promise<void>

export async function loadDraft(
  form: FormType,
  callId: string,
  userId: string
): Promise<FormData | null>

export async function deleteDraft(
  form: FormType,
  callId: string,
  userId: string
): Promise<void>
```

**Features**:
- ✅ Draft persistence: Redis with 24h TTL (86400 seconds)
- ✅ Key pattern: `draft:{form}:{callId}:{userId}`
- ✅ Graceful fallback: if Redis unavailable, log error silently, return null/no-op
- ✅ Error handling: all ioredis errors caught and logged
- ✅ Configuration: `REDIS_URL` from `.env` (defaults to `redis://localhost:6379`)

**Error Scenarios Handled**:
- Redis connection refused
- Network timeout
- Missing REDIS_URL (defaults to localhost)
- Concurrent operations (independent per user/form/call)

### pdfGenerator.ts: PDF Generation

```typescript
export async function generateIngresoReceipt(data: IngresoFormData): Promise<Buffer>
export async function generateControlReport(data: ControlFormData): Promise<Buffer>
export async function generateEntregaReceipt(data: EntregaFormData): Promise<Buffer>
export async function generateCierreReport(data: CierreFormData): Promise<Buffer>
```

**Features**:
- ✅ PDF generation: using `pdf-lib` (client-side safe, no headless browser)
- ✅ Template structure:
  * Header: Company name + date + form type
  * Body: Form fields relevant to the form
  * Footer: Signature area + page number
- ✅ Fonts: StandardFonts.Helvetica (built-in, no external resources)
- ✅ Output: Buffer (can be piped to HTTP response or saved to file)
- ✅ No images, no web fonts, no external dependencies

**Form-Specific Content**:

| Form | Content |
|------|---------|
| INGRESO | Service call header + photos + initial observations |
| CONTROL | Service call + QA notes + control observations |
| ENTREGA | Service call + delivery signature + delivery date |
| CIERRE | Service call + completion notes + closure signature |

---

## Testing

### Coverage

| Component | Tests | Status |
|-----------|-------|--------|
| redisClient (saveDraft, loadDraft, deleteDraft, fallback) | 12 | ✅ All pass |
| pdfGenerator (4 form types, structure, fonts) | 8 | ✅ All pass |
| Integration (draft → PDF → email) | 11 | ✅ All pass |
| **Total Phase 3 PR2** | **31** | **✅ All pass** |

### Test Breakdown

**redisClient.test.ts** (12 tests):
1. ✅ saveDraft: stores data with 24h TTL
2. ✅ loadDraft: retrieves stored data
3. ✅ loadDraft: returns null if key missing
4. ✅ deleteDraft: removes key
5. ✅ TTL simulation: key expires after 24h
6. ✅ Redis error: saveDraft silently catches error
7. ✅ Redis error: loadDraft returns null on error
8. ✅ Redis error: deleteDraft silently catches error
9. ✅ Key pattern: `draft:{form}:{callId}:{userId}` format
10. ✅ Concurrent operations: independent storage per user
11. ✅ REDIS_URL from env
12. ✅ Fallback to localhost if REDIS_URL missing

**pdfGenerator.test.ts** (8 tests):
1. ✅ generateIngresoReceipt: returns Buffer
2. ✅ generateControlReport: returns Buffer
3. ✅ generateEntregaReceipt: returns Buffer
4. ✅ generateCierreReport: returns Buffer
5. ✅ PDF structure: has pages + text + fonts
6. ✅ StandardFonts.Helvetica: embedded (no external calls)
7. ✅ Empty data: gracefully handles missing fields
8. ✅ Large data: handles extended field values

**foundation.test.ts** (11 integration tests):
1. ✅ Draft save flow: INGRESO form → redisClient
2. ✅ Draft load flow: retrieve saved draft
3. ✅ PDF generation: INGRESO → Buffer
4. ✅ PDF generation: CIERRE → Buffer
5. ✅ Email notification: sbo9Client notifyEmail called
6. ✅ Complete flow: save draft → generate PDF → notify email
7. ✅ Error recovery: Redis down, form still works with localStorage
8. ✅ Concurrent users: independent drafts
9. ✅ Draft cleanup: deleteDraft after submit
10. ✅ Multi-form workflow: INGRESO → CONTROL → ENTREGA → CIERRE
11. ✅ PDF content: form data embedded in generated PDF

### Strict TDD Cycle

| Phase | Activity | Evidence |
|-------|----------|----------|
| RED | Write all 31 tests (RED state) | 31 tests in test files, all failing before impl |
| GREEN | Implement to pass all tests | redisClient + pdfGenerator + integration logic |
| REFACTOR | Triangulate error handling, extract helpers | Error utility patterns, Redis retry abstraction |

---

## Verification

### Automated Checks

```bash
npm run test    # 557/557 passing (494 Phase 2 + 32 Phase 3 PR1 + 31 Phase 3 PR2)
npm run lint    # 0 errors (1 coverage warning in unrelated file)
npm run build   # ✅ Succeeds
```

**All checks PASS** ✅

---

## Dependencies Added

### Production

- `pdf-lib` (v1.17.1+): PDF generation
- `ioredis` (v5.3.2+): Redis client with TypeScript support

### Development

- `@types/ioredis`: Type definitions for ioredis

### Configuration

```bash
npm install
```

All dependencies installed and tested.

---

## Environment Configuration

### .env.example (new variables)

```bash
# SAP B1 Integration (Phase 3)
SBO9_API_URL=https://sbo9dataapi.autovidrios.cl
SBO9_API_SECRET=your-internal-secret-token-here
REDIS_DRAFT_TTL_SECONDS=86400
REDIS_URL=redis://localhost:6379
```

### .env.dev (for local development)

```bash
REDIS_URL=redis://localhost:6379
SBO9_API_URL=http://172.18.0.15:8080  # Docker container
```

### .env.prod (for production)

```bash
SBO9_API_URL=https://sbo9dataapi.autovidrios.cl
SBO9_API_SECRET=<from-secrets-manager>
REDIS_URL=redis://<redis-host>:6379
```

---

## Integration with PR1 & Phase 2

✅ **No breaking changes** — All Phase 2 code untouched.  
✅ **Builds on PR1** — Uses SBO9APIError and types from PR1.  
✅ **Backwards compatible** — All 557 tests passing (494 Phase 2 + 32 PR1 + 31 PR2).  
✅ **Ready for Phase 3.A-D** — All 3 utilities (sbo9Client + redisClient + pdfGenerator) available for form integration.

---

## Architecture Overview

```
Phase 2 Forms (INGRESO/CONTROL/ENTREGA/CIERRE)
       ↓
Phase 3.0 Foundation Layer (ready in this PR)
  ├── sbo9Client (PR1) → HTTP wrapper
  ├── redisClient (PR2) → Draft persistence
  └── pdfGenerator (PR2) → PDF generation
       ↓
Phase 3.A-D: Replace form stubs
  - Import sbo9Client
  - Import redisClient
  - Import pdfGenerator
  - Implement draft.post and submit.post with real B1 calls
```

---

## Next Steps (Phase 3.A+)

After PR1 and PR2 merge, implementation continues with:

### Phase 3.A: INGRESO Integration
- Replace stubs with real sbo9Client calls
- Use redisClient for draft persistence
- Generate INGRESO PDF

### Phase 3.B: CONTROL Integration
- Same pattern as 3.A (simpler scope)

### Phase 3.C: ENTREGA Integration
- Same pattern + entrega PDF generation

### Phase 3.D: CIERRE Integration
- Same pattern + closure PDF generation

---

## Review Checklist

- [x] All new code has tests
- [x] Tests pass without regressions (557/557 passing)
- [x] No Phase 2 modifications
- [x] Type safety: 0 type errors
- [x] Linting: 0 errors
- [x] Build: succeeds
- [x] Error handling: exhaustive (Redis fallback, timeout handling)
- [x] PDF generation: verified with buffer output
- [x] Draft persistence: 24h TTL verified
- [x] Integration flow: complete (save → generate → notify)
- [x] Configuration: .env.example + .env.dev updated
- [x] Ready for integration in Phase 3.A

---

## Files Changed Summary

**New Infrastructure** (10 files):
- 2 utilities (redisClient, pdfGenerator)
- 3 test files (unit + integration)
- 1 mock handler file
- 5 JSON fixture files

**Configuration** (2 files):
- package.json (dependencies)
- .env.example (environment variables)

**Total Commit Size**: ~720 LOC (utilities + tests + fixtures)
