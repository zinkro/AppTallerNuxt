# Design: Phase 1 SETUP — Docker + Nginx + Nitro Base

## Technical Approach

Scaffold a production-ready Docker environment with Nginx SSL termination, a multi-stage Nuxt 4 build, and a Nitro proxy skeleton with stub auth middleware. No external API calls happen in this phase — the proxy shell is validated with health probes and returns stubs.

## Architecture Decisions

| Decision | Choice | Rejected | Rationale |
|----------|--------|----------|-----------|
| Process manager | `dumb-init` in prod | bare `node`, PM2 | Correct PID 1 signal handling without PM2 overhead in container |
| SSL termination | Nginx (container-level) | Node HTTPS, cert-manager | Nginx is already the reverse proxy; centralizing TLS here avoids dual-termination |
| Internal transport | HTTP :3000 (Nginx → Nuxt) | HTTPS internal | TLS inside the same Docker network is unnecessary overhead |
| Dev vs Prod | Single Dockerfile, two `target` stages | Two Dockerfiles | Avoids drift; dev target skips `dumb-init` and health check |
| Nginx image | `nginx:latest` pinned at compose | `nginx:alpine` | Will pin to `nginx:1.27-alpine` in apply for reproducibility |
| Auth stub | Middleware returns 401 if no cookie | No middleware yet | Cookie path must exist early so Phase 3 replaces only the validation logic |

## Architecture Overview

```
Browser (HTTPS :443)
    │
    ▼
┌─────────────────────────────────────────┐
│  Docker network: tallernet              │
│                                         │
│  nginx:1.27-alpine                      │
│  - TLS termination (dev: self-signed)   │
│  - HTTP :80 → 301 :443                  │
│  - Gzip, security headers, 1y caching   │
│  - Upstream: app:3000                   │
│            │                            │
│            │ HTTP :3000 (internal)      │
│            ▼                            │
│  node:20-alpine (Nuxt 4 / Nitro)        │
│  - SSR pages: /, /ingreso, /control,    │
│    /entrega (all stubs Phase 1)         │
│  - GET /api/health → 200 ok             │
│  - GET /api/ready  → 200 ready          │
│  - /api/sbo9/* → 401 (auth stub)        │
└─────────────────────────────────────────┘
```

## Data Flow

### Healthcheck probe
```
Docker daemon → GET http://localhost:3000/api/health
                → Nitro handler → { status: 'ok', uptime }
```

### Nginx → Nuxt (SSR page)
```
Browser → :443 → Nginx (TLS) → HTTP :3000 → Nitro SSR → HTML
```

### Proxy stub (auth blocked)
```
Browser → /api/sbo9/documents/1/12345
          → Nginx → Nitro
          → _middleware.ts (no cookie) → 401
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `Dockerfile` | Create | Multi-stage: `builder` → `dev` / `prod` targets |
| `docker-compose.yml` | Create | Services: `app` + `nginx`; no Redis/SAP Phase 1 |
| `docker-compose.dev.yml` | Create | Override: source mount, `target: dev` |
| `nginx/nginx.conf` | Create | Reverse proxy + TLS + security headers + gzip |
| `nginx/certs/.gitkeep` | Create | Placeholder; dev self-signed certs live here (gitignored) |
| `.env.example` | Create | Canonical env var reference |
| `server/api/health.get.ts` | Create | Uptime probe |
| `server/api/ready.get.ts` | Create | Readiness probe (Phase 3 will add Redis check) |
| `server/api/sbo9/_middleware.ts` | Create | Auth stub — checks `auth_token` cookie, 401 if absent |
| `server/api/sbo9/health.get.ts` | Create | sbo9dataapi connectivity stub |
| `server/api/sbo9/documents/[objType]/[docEntry].get.ts` | Create | Proxy stub response |
| `server/middleware/logging.ts` | Create | Request logger (console Phase 1, Redis Phase 3) |
| `server/utils/sbo9-error-handler.ts` | Create | HTTP error normalizer for upstream errors |
| `pages/index.vue` | Create | Landing stub |
| `pages/ingreso.vue` | Create | Ingreso workflow stub |
| `pages/control.vue` | Create | Control workflow stub |
| `pages/entrega.vue` | Create | Entrega workflow stub |

## Interfaces / Contracts

```typescript
// Health response contract (consumed by Dockerfile HEALTHCHECK + k8s probes)
interface HealthResponse {
  status: 'ok'
  uptime: number        // process.uptime() in seconds
  timestamp: string     // ISO 8601
}

// Readiness contract (Phase 3 adds redis/sap fields)
interface ReadyResponse {
  ready: boolean
  app: 'healthy' | 'degraded'
  cache: 'enabled' | 'disabled'
}

// Error shape emitted by sbo9-error-handler (consumed by all /api/sbo9/* handlers)
interface SboError {
  statusCode: number
  message: string
  phase?: string   // e.g. 'auth-stub-phase-1'
}
```

## Environment Variables

```env
# Phase 1 required
NODE_ENV=development|production
NUXT_API_SECRET=dev-secret-key-change-in-prod

# Phase 3 (present in .env.example, not consumed Phase 1)
SAP_API_URL=https://sbo9dataapi.autovidrios.cl/api/v2
SAP_API_INTERNAL_SECRET=
REDIS_URL=redis://redis:6379
```

## Testing Strategy

| Layer | What | Approach |
|-------|------|----------|
| Unit | `health.get.ts`, `ready.get.ts`, `sbo9-error-handler.ts` | Vitest — pure function, no network |
| Integration | `GET /api/health`, `GET /api/sbo9/health` (stub 401) | `@nuxt/test-utils` setup |
| E2E | Nginx → Nuxt HTTPS round-trip | Playwright with `--ignore-https-errors` (self-signed dev cert) |

## Migration / Rollout

Phase 1 is greenfield — no data migration. appTallerV2 runs in parallel untouched.

## Open Questions

- [ ] Domain/hostname for dev self-signed cert — `localhost` or `apptaller.local`? (Affects `/etc/hosts` instructions for the team)
- [ ] Pin `nginx:latest` → `nginx:1.27-alpine` in apply? (Recommended yes for reproducibility)
