# Proposal: Phase 3.0 — Foundation Infrastructure

## Intent

Build the shared infrastructure layer required by all 4 B1 integration phases (3.A–3.D). No real integration happens yet — this phase creates the tested, typed, injectable components that integration phases will consume.

## Scope

### In Scope
- `sbo9Client.ts` — HTTP client wrapping sbo9dataapi REST API
- `redisClient.ts` — Draft persistence with localStorage fallback
- `pdfGenerator.ts` — PDF generation base (4 form-specific methods)
- Mock fixtures for sbo9dataapi (happy path + error scenarios)
- Shared TypeScript interfaces (`ServiceCall`, `FormSubmissionRequest`, `SBO9APIError`)
- Integration tests (strict TDD, all mocked via MSW/Vitest)

### Out of Scope
- Actual B1 calls from form pages (that's 3.A–3.D)
- UI changes of any kind
- Real sbo9dataapi HTTP calls during tests
- Redis container provisioning (already in docker-compose)

## Capabilities

### New Capabilities
- `sbo9-client`: HTTP wrapper around sbo9dataapi with retry logic and auth
- `redis-draft-client`: Draft save/load/delete with TTL and localStorage fallback
- `pdf-generator`: Server-side PDF generation for all 4 form types
- `sbo9-mock-fixtures`: Fixture set for testing without sbo9dataapi

### Modified Capabilities
- None

## Approach

Pure infrastructure, no UI, no routing changes. Each component is:
1. Written with strict TDD (RED → GREEN → REFACTOR)
2. Fully mockable (no external deps in tests)
3. Typed via shared interfaces in `types/sbo9.ts`

`sbo9Client.ts` uses `$fetch` (Nuxt H3 compatible) with exponential backoff retry (3x). Auth via `X-Internal-Secret` header from `process.env.SBO9_SECRET`.

`redisClient.ts` uses `ioredis` (already in stack). On connection failure, silently degrades to `localStorage` (client) or no-op (server).

`pdfGenerator.ts` uses `@pdf-lib/pdf-lib` — pure Node, no Chromium, testable. Methods return `Buffer`.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `server/utils/sbo9Client.ts` | New | HTTP client + retry |
| `server/utils/redisClient.ts` | New | Draft persistence |
| `server/utils/pdfGenerator.ts` | New | PDF generation |
| `types/sbo9.ts` | New | Shared interfaces |
| `server/__tests__/fixtures/sbo9dataapi/` | New | Mock responses |
| `server/__tests__/sbo9Client.test.ts` | New | Client tests |
| `server/__tests__/redisClient.test.ts` | New | Redis tests |
| `server/__tests__/pdfGenerator.test.ts` | New | PDF tests |
| `package.json` | Modified | Add @pdf-lib/pdf-lib |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| `@pdf-lib/pdf-lib` API surface unfamiliar | Low | Isolate in pdfGenerator, stub font loading |
| Redis not available in CI | Low | Fallback behavior tested explicitly |
| ioredis already in stack? | Low | Verify in package.json before install |

## Rollback Plan

All new files. Delete `server/utils/sbo9Client.ts`, `redisClient.ts`, `pdfGenerator.ts`, `types/sbo9.ts`, fixture directory, and test files. `package.json` reverts by removing `@pdf-lib/pdf-lib`. No existing code is modified.

## Dependencies

- `@pdf-lib/pdf-lib` — add to package.json
- `ioredis` — likely already present (verify)
- Redis container — already in docker-compose
- `msw` or Vitest `http` module — verify availability for HTTP mocking

## Success Criteria

- [ ] All 6 components implemented
- [ ] 100% test coverage for error paths (retry exhaustion, Redis unavailable, PDF font fallback)
- [ ] 0 real HTTP calls in test suite
- [ ] 0 lint errors, 0 TypeScript errors
- [ ] All existing 494 tests still pass
- [ ] Foundation ready for 3.A INGRESO integration
