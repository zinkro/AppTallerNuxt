# Proposal: Phase 3.F — Production Readiness

## Intent

The API layer for AppTallerNuxt currently has no error monitoring, no rate limiting, no audit trail, and flat 5s timeouts on all B1 calls. This creates concrete risks: abuse (unbounded requests), poor debuggability (no structured logs), compliance gaps (no submission audit), and cascade failures when B1 is slow or down. This change closes all four gaps before going to production.

## Scope

### In Scope
- Structured JSON logger (`server/utils/logger.ts`) with optional Sentry hook
- Rate limiter middleware (`server/utils/rateLimiter.ts`) using Redis sliding window
- Audit logger (`server/utils/auditLogger.ts`) writing to Redis + file
- B1 circuit breaker (`server/utils/circuitBreaker.ts`) with Redis state
- B1 per-operation timeouts injected into `server/utils/sbo9Client.ts`
- Health check endpoint update (`server/api/sbo9/health.get.ts`)
- Route middleware (`server/api/sbo9/_middleware.ts`) wiring all utilities
- 13 new `.env` variables with sensible defaults; `.env.example` updated
- 36+ tests covering all new utilities

### Out of Scope
- Sentry SDK installation (opt-in via `SENTRY_DSN` only; no new npm dependency)
- Database-backed audit storage (Redis + file is sufficient for now)
- Retry policy changes (3x with backoff stays as-is)
- Frontend error reporting or UX changes

## Capabilities

### New Capabilities
- `structured-logging`: JSON stdout logger with levels, context fields, optional Sentry forwarding
- `rate-limiting`: Redis sliding-window rate limiter per userId and per IP
- `audit-logging`: Event audit trail stored in Redis LIST, flushed async to file
- `circuit-breaker`: B1 circuit breaker state machine stored in Redis

### Modified Capabilities
- `phase-2c-entrega`: B1 call layer now checks circuit breaker state and applies per-operation timeouts
- `phase-2b-control`: All `/api/sbo9/*` routes now pass through rate-limit + request-id middleware

## Approach

All new utilities are pure TypeScript modules in `server/utils/`. They use the existing Redis client (no new dependencies). The route middleware wires them into the Nuxt H3 pipeline at the `/api/sbo9/_middleware.ts` entry point. Sentry is activated only if `SENTRY_DSN` is present in the environment — the logger checks for it at startup, not per-call.

Circuit breaker state is stored in Redis under `b1:circuit:state`. Rate limit counters use sliding-window keys `ratelimit:{type}:{id}`. Audit events write to a Redis LIST `audit:events` then flush asynchronously to the configured file path.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `server/utils/logger.ts` | New | JSON structured logger |
| `server/utils/rateLimiter.ts` | New | Redis sliding-window rate limiter |
| `server/utils/auditLogger.ts` | New | Audit event writer (Redis + file) |
| `server/utils/circuitBreaker.ts` | New | B1 circuit breaker state machine |
| `server/utils/sbo9Client.ts` | Modified | Per-op timeouts + circuit breaker injection |
| `server/api/sbo9/health.get.ts` | Modified | Real health checks (B1, Redis, circuit state) |
| `server/api/sbo9/_middleware.ts` | New | Route middleware (rate limit, requestId, logging) |
| `.env.example` | Modified | 13 new variables with descriptions |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Redis down breaks rate limiter + circuit breaker | Low | Both degrade gracefully: log warning + allow request |
| Circuit breaker opens during high B1 load | Med | Half-open probe re-tests before full recovery; duration is configurable |
| Audit file path not writable | Low | Error is logged to stdout; Redis buffer keeps events safe |
| Per-IP rate limit blocks shared NAT users | Low | IP limit (300/min) is generous; per-user limits are tighter |

## Rollback Plan

All new utilities are imported only by `_middleware.ts` and `sbo9Client.ts`. To roll back:
1. Delete `server/api/sbo9/_middleware.ts` — removes rate limiting and request logging from all routes
2. Revert `server/utils/sbo9Client.ts` to Phase 3.E version — removes circuit breaker + tuned timeouts
3. Redis keys (`ratelimit:*`, `audit:events`, `b1:circuit:*`) can be flushed with `redis-cli FLUSHDB` or ignored

No database migrations. No frontend changes. Rollback is a file revert.

## Dependencies

- Redis (already used in Phase 3.E for session/cache)
- Node.js `fs` module for audit file flush (built-in)
- `SENTRY_DSN` environment variable (optional; Sentry SDK NOT required)

## Success Criteria

- [ ] All errors logged as structured JSON to stdout
- [ ] Rate limiting enforced: 429 returned when threshold exceeded
- [ ] Audit trail records all form submissions, file uploads, B1 calls, and errors
- [ ] Circuit breaker transitions Closed → Open → Half-Open → Closed correctly
- [ ] B1 timeouts: query 3s, upload 15s, email 5s
- [ ] Health check reflects real state of B1, Redis, and circuit breaker
- [ ] 36+ tests passing, 0 regressions against Phase 3.E suite
- [ ] `.env.example` complete with all 13 new variables and descriptions
