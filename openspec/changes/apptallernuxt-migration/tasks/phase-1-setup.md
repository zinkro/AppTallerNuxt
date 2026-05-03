# Tasks: Phase 1 SETUP — Docker + Nginx + Nitro Base

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 800–1100 |
| 400-line budget risk | **High** |
| Chained PRs recommended | **Yes** |
| Suggested split | PR 1 (Infra: Docker+Nginx+Env) → PR 2 (Nuxt+Endpoints) → PR 3 (Tests+Docs) |
| Delivery strategy | single-pr (override with chained if needed) |

**Decision needed before apply**: Yes  
**Chained PRs recommended**: Yes  
**400-line budget risk**: High

---

## Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Docker + Nginx + Environment config | PR 1 | Infrastructure-only; no app code yet |
| 2 | Nuxt scaffolding + health endpoints | PR 2 | Depends on PR 1; focuses on server middleware |
| 3 | Test fixtures + documentation | PR 3 | Depends on PR 2; e2e validation |

---

## Phase 1: Project Foundation (Tasks 1–3)

**Purpose**: Initialize Nuxt 4.4 scaffold, git repo, and TypeScript configuration.

- [ ] 1.1 **Run Nuxt scaffolding**: `npm create nuxt@latest . -- --typescript --eslint --prettier --docker --playwright` (30 min)
  - **Files**: `package.json`, `nuxt.config.ts`, `playwright.config.ts`, scaffolding (~40 files)
  - **Verify**: `npm run dev` works locally on `:3000`

- [ ] 1.2 **Initialize git**: `git init` + commit initial scaffolding with msg `feat: Initialize Nuxt 4.4 scaffolding with TypeScript + ESLint + Prettier + Playwright` (10 min)
  - **Files**: `.git/`, `.gitignore` (update to include `node_modules`, `.nuxt`, `dist`, `.env.local`, `.output`)

- [ ] 1.3 **Configure Nuxt for auto-imports + aliases**: Update `nuxt.config.ts` to set TypeScript strict, components auto-import, composables auto-import, and path aliases (`@` → `./`, `@components` → `./components`, etc.) (15 min)
  - **Verify**: `tsc --noEmit` passes; no missing import errors

---

## Phase 2: Docker Infrastructure (Tasks 4–6)

**Purpose**: Multi-stage Dockerfile, docker-compose stack, and environment configuration.

- [ ] 2.1 **Create Dockerfile (multi-stage)**: Build `builder` stage → `prod` and `dev` target stages (45 min)
  - **Builder stage**: `FROM node:20-alpine`, copy `package*.json`, `npm ci`, copy source, `npm run build`
  - **Prod target**: `FROM node:20-alpine`, install `dumb-init`, copy `.output` + `node_modules` from builder, run as `node` user, health check
  - **Dev target**: `FROM node:20-alpine`, install `nodemon`, expose `:3000 :24678`, bind-mount support
  - **Verify**: `docker build --target dev . -t app:dev` succeeds; `docker build --target prod . -t app:prod` succeeds; prod image < 800 MB

- [ ] 2.2 **Create `.dockerignore`**: Exclude `.nuxt`, `dist`, `.output`, `node_modules`, `.git`, `.env.local`, `docs`, `__tests__`, `.DS_Store` (10 min)

- [ ] 2.3 **Create `docker-compose.yml` (prod-like)**: Services: `app` (build prod target, env vars for `NODE_ENV=production`, `NUXT_API_SECRET`, `SAP_API_URL`, `REDIS_URL`), `nginx` (image `nginx:1.27-alpine`, volumes for config + certs); network `apptaller-net`; healthcheck for app (30 min)
  - **Verify**: `docker-compose up -d` starts both services; app responds on :3000; nginx on :80/443

- [ ] 2.4 **Create `docker-compose.dev.yml`**: Overrides: `target: dev`, `NODE_ENV=development`, bind-mount `.:/app`, expose `:24678`, add `redis` service (image `redis:7-alpine`) (15 min)
  - **Verify**: `docker-compose -f docker-compose.yml -f docker-compose.dev.yml up` works; HMR available

---

## Phase 3: Nginx Reverse Proxy (Tasks 7–9)

**Purpose**: SSL/TLS termination, security headers, static caching, and proxy routing.

- [ ] 3.1 **Create `docker/nginx.conf`**: Upstream `app:3000`, HTTP :80 → 301 HTTPS, SSL/TLS (:443, self-signed dev cert), security headers (`Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `X-XSS-Protection`, `Referrer-Policy`, `Permissions-Policy`), gzip compression, static asset caching (1y for `.js`, `.css`, `.png`, `.jpg`, etc.), API routes (no cache), SSR fallthrough (30 min)
  - **Verify**: `nginx -t` passes; `curl -I http://localhost` → 301; `curl -Ik https://localhost` includes all headers

- [ ] 3.2 **Create self-signed cert** (dev only): `openssl req -x509 -newkey rsa:4096 ... docker/certs/{cert.pem,key.pem}` (10 min)
  - **Files**: `docker/certs/cert.pem`, `docker/certs/key.pem` (git-ignored; `.gitkeep` placeholder committed)

- [ ] 3.3 **Wire Nginx into `docker-compose.yml`**: Add `nginx` service with volume mounts for `docker/nginx.conf` (ro) + `docker/certs/` (ro), port `:80:80`, `:443:443`, depends-on `app` (10 min)
  - **Verify**: `docker-compose up` includes nginx without errors

---

## Phase 4: Proxy Middleware Base (Tasks 10–13)

**Purpose**: Establish `/server/api/sbo9/` structure with stubs, auth middleware, and error handling.

- [ ] 4.1 **Create `server/api/health.get.ts`**: Endpoint handler returns `{ status: 'ok', app: 'AppTallerNuxt', version: '1.0.0-phase-1', uptime: process.uptime(), timestamp: ISO8601 }` (10 min)
  - **Verify**: `curl http://localhost:3000/api/health` → 200 JSON

- [ ] 4.2 **Create `server/api/ready.get.ts`**: Endpoint handler returns `{ ready: true, app: 'healthy', cache: 'disabled (Phase 3)', database: 'disabled (Phase 3)' }` or throw 503 on error (10 min)
  - **Verify**: `curl http://localhost:3000/api/ready` → 200 JSON

- [ ] 4.3 **Create `server/api/sbo9/_middleware.ts`**: Auth stub checks for `auth_token` cookie; 401 if missing; logs requests (console Phase 1); cleanup logging on response finish (25 min)
  - **Verify**: `curl /api/sbo9/x` no cookie → 401; with cookie → 200/handler response

- [ ] 4.4 **Create `server/api/sbo9/documents/[objType]/[docEntry].get.ts`**: Stub handler returns `{ message: 'Phase 1 SETUP stub', objType, docEntry, hint: 'Real impl in Phase 3' }` (10 min)
  - **Verify**: `curl /api/sbo9/documents/1/12345 -H "Cookie: auth_token=test"` → 200 JSON

---

## Phase 5: Environment & Configuration (Tasks 14–15)

**Purpose**: Establish environment variable templates and local dev setup.

- [ ] 5.1 **Create `.env.example`**: Template with all keys: `NODE_ENV`, `NUXT_API_SECRET`, `SAP_API_URL`, `SAP_API_VERSION`, `SAP_INTERNAL_SECRET`, `REDIS_URL`, `REDIS_CACHE_TTL`, `SSL_CERT_PATH`, `SSL_KEY_PATH`, `LOG_LEVEL`, `LOG_FORMAT`; comments for Phase 1 vs Phase 3 usage (10 min)
  - **Verify**: `.env.example` committed; contains placeholder values

- [ ] 5.2 **Create `.env.local` (dev only)**: Copy `.env.example` → `.env.local`; customize `NODE_ENV=development`, `NUXT_API_SECRET=dev-key`, `SAP_API_URL=http://localhost:3001` (mock); ensure `.gitignore` includes `.env.local` (5 min)
  - **Verify**: `.env.local` exists, is git-ignored, not committed

---

## Phase 6: Code Quality & Linting (Tasks 16–17)

**Purpose**: Configure ESLint, Prettier, and TypeScript type-checking.

- [ ] 6.1 **Configure ESLint** (via Nuxt scaffold): Verify `.eslintrc.cjs` exists; includes `eslint:recommended`, `@typescript-eslint/recommended`, `plugin:vue/vue3-recommended`, `plugin:nuxt/recommended`, `prettier`; disable `vue/multi-word-component-names` (15 min)
  - **Verify**: `npm run lint` runs on `.ts`/`.vue` files; exits 0 on clean code, non-0 on violations

- [ ] 6.2 **Configure Prettier**: Verify `.prettierrc.json` exists; settings: `semi: true`, `singleQuote: true`, `tabWidth: 2`, `trailingComma: 'es5'`, `printWidth: 100`, `arrowParens: 'always'` (10 min)
  - **Verify**: `npm run format` reformats consistently; `npm run format -- --check` for CI mode

---

## Phase 7: Documentation & Page Stubs (Tasks 18–20)

**Purpose**: Bootstrap page templates and Phase 1 deployment guide.

- [ ] 7.1 **Create page stubs** (4 files, 50 lines total): `pages/index.vue`, `pages/ingreso.vue`, `pages/control.vue`, `pages/entrega.vue` — each a minimal Vue 3 template (Navbar stub, Title, Phase 1 banner) (20 min)
  - **Verify**: `npm run dev` starts; pages load at `/`, `/ingreso`, `/control`, `/entrega` without 404

- [ ] 7.2 **Create `PHASE_1_SETUP.md`**: Quick-start (Dev local + Docker), file structure overview, health check URLs, next phase pointer (15 min)
  - **Files**: `PHASE_1_SETUP.md` in repo root

- [ ] 7.3 **Update main `README.md`**: Add reference to Phase 1, quick-start, and architecture diagram link (10 min)

---

## Phase 8: Initial Test Fixtures (Tasks 21–22)

**Purpose**: Establish test structure and verify endpoints.

- [ ] 8.1 **Create test: `server/api/health.test.ts`**: Vitest test for `health.get.ts` handler — verify response shape, uptime field, timestamp ISO format (20 min)
  - **Verify**: `npm run test server/api/health.test.ts` passes

- [ ] 8.2 **Create test: `server/api/sbo9/_middleware.test.ts`**: Vitest test for auth middleware — verify 401 without cookie, 200 with cookie stub (20 min)
  - **Verify**: `npm run test server/api/sbo9/_middleware.test.ts` passes

---

## Phase 9: Integration Verification (Task 23)

**Purpose**: Full stack smoke test.

- [ ] 9.1 **Smoke test**: Verify `docker-compose up` → app responsive → `/api/health` → 200 JSON; `/api/sbo9/documents/1/100` no cookie → 401; with cookie → 200 stub (30 min)
  - **Manual steps**: 
    1. `docker-compose up -d`
    2. `curl http://localhost/api/health` → should redirect to https or respond (depends on proxy setup)
    3. `curl -k https://localhost/api/health` → 200 JSON
    4. `curl -k https://localhost/api/sbo9/documents/1/100` → 401
    5. `curl -k https://localhost/api/sbo9/documents/1/100 -H "Cookie: auth_token=test"` → 200 stub

---

## Summary

**Total tasks**: 23 (grouped in 9 phases)  
**Estimated duration**: 8–10 developer hours  
**Critical path**: 1.1 → 2.1 → 3.1 → 4.1 → 5.1 → 6.1 → 8.1 → 9.1  
**Parallel streams**: Tasks 2.x, 3.x can run in parallel after 1.x complete  

**Deliverables**:
- ✅ Nuxt 4.4 project scaffolded
- ✅ Docker multi-stage Dockerfile (dev + prod targets)
- ✅ docker-compose (dev + prod configs)
- ✅ Nginx reverse proxy (SSL/TLS, security headers, static caching)
- ✅ Proxy middleware stubs (auth, health, readiness)
- ✅ Environment configuration template
- ✅ ESLint + Prettier configured
- ✅ Page stubs (index, ingreso, control, entrega)
- ✅ Test fixtures for health + auth
- ✅ Phase 1 documentation

**Success Criteria**:
- ✅ `npm run dev` works locally
- ✅ `docker-compose up` starts app + nginx
- ✅ `npm run lint` passes
- ✅ `npm run type-check` passes
- ✅ `/api/health` returns 200 JSON
- ✅ `/api/sbo9/*` returns 401 without auth_token cookie
- ✅ Nginx redirects HTTP → HTTPS, sets security headers
- ✅ Static assets cached with max-age=31536000
