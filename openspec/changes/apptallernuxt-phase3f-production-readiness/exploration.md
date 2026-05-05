# Exploration: Phase 3.F — Production Readiness

## Current State

### sbo9Client (`server/utils/sbo9Client.ts`)
- 3 retries, 5s flat timeout for ALL operations (query, upload, email)
- Retry on 500/502/503; bail on 404 and timeout
- No circuit breaker, no health probe, no per-operation timeout differentiation
- Auth via `X-Internal-Secret` header, no key rotation/fallback

### Middleware (`server/api/sbo9/_middleware.ts`)
- Auth: validates presence of `auth_token` cookie (stub, no JWT validation yet)
- Logging: `console.log` only — raw text, no structure
- No rate limiting, no per-user throttle, no IP protection
- No request ID, no correlation header

### Error handling (`server/utils/sbo9-error-handler.ts`)
- `handleSbo9Error()` returns a flat object `{ error, upstream, timestamp }`
- No severity classification (user error vs system error)
- No centralized capture — errors vanish into console

### Redis client (`server/utils/redisClient.ts`)
- Lazy singleton, graceful no-op if `REDIS_URL` missing
- Errors swallowed with `console.error` — no structured audit trail
- Single connection, no health check, no reconnect strategy

### Endpoints (ingreso/submit, draft, control, etc.)
- `console.error` scattered throughout for non-blocking failures
- No request IDs, no correlation tracing
- No audit record of who submitted what, when, outcome

### Environment / Config
- `LOG_LEVEL` and `LOG_FORMAT` defined in `.env.example` but unused
- No Sentry, no rate-limit, no audit-log, no circuit-breaker vars

### Existing health check (`/api/sbo9/health`)
- Returns hardcoded `{ status: 'ok' }` — no real probes

---

## Affected Areas

- `server/utils/sbo9Client.ts` — timeout tuning, circuit breaker, health probe
- `server/utils/redisClient.ts` — health check, structured errors
- `server/utils/sbo9-error-handler.ts` — replace/extend with structured error logger
- `server/api/sbo9/_middleware.ts` — add rate limiter hook + request ID
- `server/api/sbo9/health.get.ts` — real B1 + Redis probes
- `server/api/sbo9/ingreso/submit.post.ts` — add audit log calls
- `server/api/sbo9/ingreso/draft.post.ts` — add audit log calls
- `server/api/sbo9/control/submit.post.ts` — same pattern
- `server/api/sbo9/entrega/submit.post.ts` — same pattern
- `.env.example` — new variables
- NEW: `server/utils/logger.ts` — structured logger
- NEW: `server/utils/rateLimiter.ts` — per-user + per-IP limiter using Redis
- NEW: `server/utils/auditLogger.ts` — audit event writer (Redis + optional file)
- NEW: `server/utils/circuitBreaker.ts` — B1 circuit breaker
- `__tests__/` — 20+ new unit tests

---

## Approaches

### 1. Error Monitoring: Sentry vs Custom Structured Logger vs Both

| Approach | Pros | Cons | Effort |
|----------|------|------|--------|
| Sentry only | Full stack traces, UI, alerts, replays | External dependency, cost, vendor lock | Low |
| Custom structured logger | Zero deps, JSON to stdout (works with any collector) | No auto-alerting, need infra to ship logs | Low |
| Both (Sentry + structured log) | Best coverage: Sentry for alerts, logs for audit | Two integrations to maintain | Medium |

**Recommendation: Start with custom structured logger (JSON to stdout), add Sentry as opt-in via `SENTRY_DSN`.**

Reasoning:
- The app already runs in Docker with `LOG_FORMAT=json` defined but unused — structured stdout is the natural next step, consumable by any log shipper (Loki, Datadog, CloudWatch)
- Sentry can be added as a thin wrapper that calls `captureException()` when `SENTRY_DSN` is present — zero impact on architecture
- Avoids mandatory external dependency for a first production release

### 2. Rate Limiting: Redis vs In-Memory vs Middleware Service

| Approach | Pros | Cons | Effort |
|----------|------|------|--------|
| Redis sliding window | Shared across instances, accurate, already have ioredis | Redis must be available | Low |
| In-memory (Map + TTL) | No deps, simple | Per-instance only (fails with multiple pods) | Low |
| External (nginx rate_limit, Traefik) | App is unaware | Config complexity, less granular per-user | Medium |

**Recommendation: Redis sliding window counter for user-scoped limits + simple in-memory fallback when Redis is down.**

Key limits:
- Draft saves: 100/min per userId (allow rapid typing)
- Form submits: 10/min per userId (sequential workflow, should be rare)
- General /api/sbo9/*: 300/min per IP (broad DDoS protection, not too strict)

### 3. Audit Logging: Redis List vs File vs Hybrid

| Approach | Pros | Cons | Effort |
|----------|------|------|--------|
| Redis LIST + EXPIRE | Fast, already available, queryable by key | Memory pressure, lost if Redis wiped | Low |
| File (append JSON lines) | Persistent, grep-friendly | Disk I/O, rotation needed, per-instance | Medium |
| Redis + async file flush | Both: fast writes, durable persistence | More complexity | Medium |

**Recommendation: Redis LIST as primary (fast, queryable), with async flush to JSON-lines file as persistence layer. Retention via Redis TTL (30d default, configurable).**

Audit events to capture:
- `FORM_SUBMIT` — callId, form, userId, timestamp, status (success/error), duration
- `FILE_UPLOAD` — callId, filename, size, status, duration
- `DRAFT_SAVE` — callId, userId, status
- `B1_API_CALL` — endpoint, method, status, duration
- `EMAIL_NOTIFY` — callId, status
- `ERROR` — type, code, message, userId, callId, stack (truncated)

### 4. B1 Connection Tuning: Per-Operation Timeouts + Circuit Breaker

**Current**: 5s for everything.

**Proposed**:
```
getServiceCall:   3s (simple JSON query, should be fast)
uploadAttachment: 15s (binary upload, SAP can be slow)
notifyEmail:      5s (external email relay)
```

**Circuit Breaker**: Track consecutive B1 failures. If ≥5 failures in 60s, open circuit for 30s — return `CIRCUIT_OPEN` error immediately, do not call B1. Close after one successful probe.

State: `b1:circuit:{open|closed|half-open}` in Redis with TTL.

| Pattern | Benefit | Risk |
|---------|---------|------|
| No circuit breaker | Simple | Request threads pile up during B1 outage |
| Circuit breaker (Redis state) | Fast-fail, protect server | One more Redis key to manage |

### 5. Health Check Endpoint

Extend `/api/sbo9/health` to:
1. Ping Redis with `PING` command → reports `redis: ok | error`
2. Ping B1 with a lightweight call (HEAD or cached last-call result) → `b1: ok | error | circuit_open`
3. Report last-hour error count from audit log
4. Return HTTP 200 if all OK, HTTP 503 if any critical dependency is down

Used as k8s liveness probe AND monitoring dashboard source.

---

## Recommendation

Implement in this order (each is independently mergeable):

1. **Structured Logger** — `server/utils/logger.ts` — replace all `console.log/error` — zero risk
2. **B1 timeout tuning** — 3 constants in `sbo9Client.ts` — trivial change, high value
3. **Audit Logger** — `server/utils/auditLogger.ts` — additive, no existing code changes
4. **Rate Limiter** — `server/utils/rateLimiter.ts` + hook in `_middleware.ts` — test carefully
5. **Circuit Breaker** — `server/utils/circuitBreaker.ts` + inject into `sbo9Client.ts`
6. **Health Endpoint** — replace stub in `server/api/sbo9/health.get.ts`
7. **Sentry opt-in** — thin wrapper in logger, triggered by `SENTRY_DSN` presence
8. **Config + .env.example** — add all new variables

---

## Design Decisions

### Logger Interface
```ts
interface AppLogger {
  info(msg: string, ctx?: LogContext): void
  warn(msg: string, ctx?: LogContext): void
  error(msg: string, ctx?: LogContext & { err?: Error }): void
}
interface LogContext {
  requestId?: string
  userId?: string
  callId?: string
  form?: string
  duration?: number
  [key: string]: unknown
}
```
Output: JSON line to stdout. Sentry `captureException()` called only on `error()` when `SENTRY_DSN` set.

### Rate Limiter Key Pattern
```
rl:user:{userId}:{endpoint}         → per-user per-endpoint
rl:ip:{hashedIp}:global             → per-IP global
```
Counter stored as Redis string with INCR + EXPIRE. Sliding window via Lua script for accuracy.

### Audit Log Key Pattern
```
audit:event:{timestamp}:{uuid}      → individual event
audit:list:{form}:{callId}          → list of event IDs for a submission
```

### Circuit Breaker State
```
b1:circuit:state    → "closed" | "open" | "half-open"
b1:circuit:failures → integer count
b1:circuit:opened_at → ISO timestamp
```

---

## New Environment Variables
```env
# Error Monitoring
SENTRY_DSN=                          # optional, enables Sentry if set

# Rate Limiting
RATE_LIMIT_ENABLED=true              # false in dev/test
RATE_LIMIT_DRAFT_PER_MIN=100         # per userId
RATE_LIMIT_SUBMIT_PER_MIN=10         # per userId
RATE_LIMIT_IP_PER_MIN=300            # per IP

# Audit Logging
AUDIT_LOG_ENABLED=true
AUDIT_LOG_RETENTION_DAYS=30

# B1 Timeouts (ms)
B1_TIMEOUT_QUERY_MS=3000
B1_TIMEOUT_UPLOAD_MS=15000
B1_TIMEOUT_EMAIL_MS=5000

# Circuit Breaker
B1_CIRCUIT_FAILURE_THRESHOLD=5
B1_CIRCUIT_OPEN_DURATION_MS=30000
```

---

## Test Strategy (20+ tests)

| File | Tests |
|------|-------|
| `logger.test.ts` | JSON output format, log levels, Sentry opt-in behavior |
| `rateLimiter.test.ts` | Under limit passes, over limit throws 429, Redis fallback |
| `auditLogger.test.ts` | Event written to Redis, event schema, TTL set, flush to file |
| `circuitBreaker.test.ts` | Closed→Open on threshold, Open returns error immediately, Half-open probe |
| `sbo9Client.test.ts` (extend) | Per-operation timeout values, circuit breaker injection |
| `health.get.test.ts` | Returns 200 when all OK, 503 when Redis/B1 down |

---

## Risks

- **Rate limiter too strict** on draft saves could break the real-time save-as-you-type UX — start permissive (100/min) and tune from metrics
- **Circuit breaker false positives** — if threshold is too low (e.g., 2 failures), a transient blip opens the circuit and blocks all B1 traffic. Start at 5.
- **Audit log Redis memory** — each event is small (~500 bytes JSON) but high-frequency traffic could grow quickly. TTL + max list length cap mitigates this.
- **Sentry in dev** — must default to disabled. If `SENTRY_DSN` is accidentally set in local `.env.local`, devs will pollute production error tracking.
- **`_middleware.ts` currently a stub** — rate limiter will be added here, but auth is still stub (no real JWT). Rate limit bypass by simply omitting the cookie is possible until real auth is in.

---

## Files to Create

```
server/utils/logger.ts
server/utils/rateLimiter.ts
server/utils/auditLogger.ts
server/utils/circuitBreaker.ts
server/__tests__/logger.test.ts
server/__tests__/rateLimiter.test.ts
server/__tests__/auditLogger.test.ts
server/__tests__/circuitBreaker.test.ts
server/__tests__/health.sbo9.test.ts    (extend existing)
```

## Files to Modify

```
server/utils/sbo9Client.ts              — per-op timeouts + circuit breaker hook
server/utils/redisClient.ts             — health check method
server/utils/sbo9-error-handler.ts      — use structured logger
server/api/sbo9/_middleware.ts          — add rate limiter + requestId
server/api/sbo9/health.get.ts           — real probes
server/api/sbo9/ingreso/submit.post.ts  — add audit log calls
server/api/sbo9/ingreso/draft.post.ts   — add audit log calls
.env.example                            — new variables
```

---

## Ready for Proposal
Yes. The current state is well-understood, the design decisions are clear, and there are no ambiguous requirements. The proposal should define scope boundaries (which pieces are Phase 3.F vs deferred) and confirm the Sentry decision with the user.
