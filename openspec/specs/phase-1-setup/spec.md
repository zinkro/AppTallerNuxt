# Phase 1 SETUP — Specification

**Change**: apptallernuxt-migration  
**Phase**: 1 - SETUP  
**Status**: Draft  
**Date**: 2026-05-03

---

## Purpose

Establish the foundational infrastructure layer: Docker containerization, Nuxt 4.4 scaffolding, Nginx reverse proxy with SSL/TLS, proxy middleware base for sbo9dataapi, environment configuration, health checks, and development tooling. This phase MUST be complete before Phases 2–6 begin.

---

## Requirements

### Requirement: Docker Multi-Stage Build

The project MUST provide a multi-stage `Dockerfile` with two named targets: `development` and `production`.

The `development` target MUST bind-mount source code, enable HMR via `NUXT_NITRO_LISTEN_0_0_0_0=true`, and expose port 3000.  
The `production` target MUST follow a builder→runtime pattern, produce an image under 800 MB (compressed), and include a `HEALTHCHECK` instruction.  
A `docker-compose.yml` MUST define services for `app` (unexposed) and `nginx` (public on :80 and :443 for dev; HTTPS in production).  
A `docker-compose.yml` with profiles MUST define services for `app`, `nginx`, and `redis` (for Phase 3 caching).

#### Scenario: Dev image with HMR

- GIVEN the Dockerfile exists
- WHEN `docker build -f Dockerfile --target development .` is executed
- THEN the dev image builds successfully
- AND the running container serves HMR on port 3000

#### Scenario: Prod image size constraint

- GIVEN the Dockerfile exists
- WHEN `docker build -f Dockerfile --target production .` is executed
- THEN the resulting image MUST be under 800 MB (gzip-compressed)

#### Scenario: Compose stack accessible via Nginx

- GIVEN `docker-compose.yml` exists
- WHEN `docker compose up` is executed
- THEN the app is accessible via Nginx at `http://localhost:63000` (HTTP mapped to 80) and `https://localhost:63443` (HTTPS mapped to 443)
- AND the app container port is NOT directly reachable from the host

---

### Requirement: Nginx Reverse Proxy

The project MUST include an Nginx configuration that terminates SSL/TLS, enforces HTTPS, sets security headers, enables gzip compression, and caches static assets.

Nginx MUST listen on :80 and redirect all requests to :443 with HTTP 301.  
Nginx MUST listen on :443 with TLS (self-signed cert for dev; Let's Encrypt for prod).  
Nginx MUST proxy all non-static requests to the app on :3000.  
Nginx MUST set `X-Frame-Options`, `X-Content-Type-Options`, and `Strict-Transport-Security` on all responses.  
Nginx MUST enable gzip for `text/html`, `text/css`, `application/javascript`.  
Static paths (`/images/`, `/css/`, `/js/`) MUST return `Cache-Control: max-age=31536000`.

#### Scenario: HTTP → HTTPS redirect

- GIVEN Nginx is running
- WHEN `curl -I http://localhost`
- THEN the response is `301 Moved Permanently` with `Location: https://localhost`

#### Scenario: Security headers on HTTPS response

- GIVEN Nginx is running with a dev self-signed cert
- WHEN `curl -Ik https://localhost`
- THEN response headers include `Strict-Transport-Security`
- AND `X-Frame-Options` is present
- AND `X-Content-Type-Options: nosniff` is present

#### Scenario: Static asset long-term caching

- GIVEN a static file exists at `/images/logo.png`
- WHEN `curl -Ik https://localhost/images/logo.png`
- THEN `Cache-Control: max-age=31536000` is present in the response

---

### Requirement: Optimized Production Docker Image

The Dockerfile MUST produce a lean production image by excluding development-only artifacts.

The builder stage MUST install only production dependencies: `npm ci --omit=dev` OR use `npm install --omit=dev --omit=optional`.  
The production stage MUST copy ONLY: `.output/`, `node_modules/` (production filter), and `package.json`.  
The production image MUST NOT include: test files (`*.test.ts`, `*.spec.ts`), Vitest, Playwright, ESLint, Prettier, TypeScript (dev), or source maps.  
Playwright browsers MUST NOT be installed in the production image.  
The final image size SHOULD be minimized to exclude ~200MB+ of dev tooling.

#### Scenario: Production image excludes dev dependencies

- GIVEN the Dockerfile is built for production
- WHEN `docker build --target production` completes
- THEN `node_modules` contains only production packages
- AND no `*.test.ts` or `*.spec.ts` files exist in the image
- AND `vitest`, `playwright`, `eslint` are not present

#### Scenario: Production build generates no source maps

- GIVEN the production build completes
- WHEN the `.output` directory is examined
- THEN source maps are disabled (`GENERATE_SOURCEMAP=false`)

---

### Requirement: Nuxt 4.4 Project Scaffolding

The project MUST be initialized with Nuxt 4.4, TypeScript strict mode, Vuetify integration via vuetify-nuxt-module, and Playwright for E2E testing.

`nuxt.config.ts` MUST enable `vuetify-nuxt-module` in modules list.  
`nuxt.config.ts` MUST enable auto-imports for `components/`, `composables/`, and `utils/`.  
`nuxt.config.ts` MUST expose `runtimeConfig` reading from `process.env.NUXT_*`.  
`package.json` MUST include scripts: `dev`, `build`, `preview`, `test`, `test:e2e`, `test:e2e:ui`, `lint`, `format`, `type-check`.  
An `.env.example` file MUST exist with placeholder keys: `NUXT_API_SECRET`, `REDIS_URL`, `SAP_API_URL`.

#### Scenario: Dev server starts with HMR

- GIVEN the Nuxt project is scaffolded
- WHEN `npm run dev` is executed
- THEN the dev server starts and responds on `http://localhost:3000`
- AND file changes trigger HMR without full reload

#### Scenario: Component auto-import

- GIVEN `nuxt.config.ts` has auto-imports enabled
- WHEN a file `components/MyWidget.vue` is created
- THEN it is usable in templates without an explicit `import` statement

#### Scenario: TypeScript type-check passes

- GIVEN strict TypeScript is configured
- WHEN `npm run type-check` (`tsc --noEmit`) is executed
- THEN no type errors are reported for properly typed components

---

### Requirement: Proxy Middleware Base

The project MUST establish the `/server/api/sbo9/` directory structure with a stub event handler, auth check, logging, and error transformation. Full sbo9dataapi integration is deferred to Phase 3.

`/server/api/sbo9/health.get.ts` MUST exist and respond `{ status: 'ok' }` on `GET /api/sbo9/health`.  
A stub handler for `/server/api/sbo9/documents/[objType]/[docEntry].get.ts` MUST exist and return `401` when no auth token is present.  
All handlers MUST log incoming requests to `console.log` (upgraded to Redis/file in Phase 3).  
When sbo9dataapi is unreachable, the proxy MUST return `502 Bad Gateway` with a structured error body.

#### Scenario: Health stub responds

- GIVEN `/server/api/sbo9/health.get.ts` exists
- WHEN `GET /api/sbo9/health` is called
- THEN the response is `200 { status: 'ok' }`

#### Scenario: Auth stub blocks unauthenticated requests

- GIVEN the document stub handler exists
- WHEN `GET /api/sbo9/documents/someType/123` is called without an auth token
- THEN the response is `401 Unauthorized`

#### Scenario: Upstream unavailable returns 502

- GIVEN sbo9dataapi is not reachable
- WHEN any `/api/sbo9/*` proxy endpoint is called
- THEN the response is `502 Bad Gateway`
- AND the body contains `{ error: string, upstream: 'sbo9dataapi' }`

---

### Requirement: Environment Configuration

The project MUST define environment configuration for dev and prod, without committing secrets.

`.env.example` MUST exist in the repo root with placeholder values for all required keys.  
`.env.local` MUST be listed in `.gitignore`.  
`.env.production` MAY exist in repo but MUST NOT contain real secrets.  
`nuxt.config.ts` MUST read secrets via `runtimeConfig` using `process.env.NUXT_*`.

#### Scenario: Developer onboarding via .env.example

- GIVEN `.env.example` exists in the repo
- WHEN a developer copies it to `.env.local` and fills in values
- THEN `npm run dev` starts without missing-env errors

#### Scenario: Secret accessible in proxy middleware

- GIVEN `NUXT_API_SECRET=test123` is set in `.env.local`
- WHEN a proxy middleware reads `useRuntimeConfig().apiSecret`
- THEN the value equals `test123`

#### Scenario: Production env via Docker --env

- GIVEN the app is built as a prod image
- WHEN `docker run --env NUXT_API_SECRET=prod_secret` is executed
- THEN the running app uses the injected value

---

### Requirement: Health and Readiness Endpoints

The project MUST expose `/api/health` and `/api/ready` endpoints suitable for Kubernetes liveness/readiness probes.

`GET /api/health` MUST return `200 { status: 'ok', uptime: <number> }`.  
`GET /api/ready` MUST return `200` when the app is ready, or `503` when dependencies are not available (stub for Phase 1).  
The Dockerfile MUST include a `HEALTHCHECK` instruction pointing to `/api/health`.

#### Scenario: Health endpoint responds

- GIVEN the app is running
- WHEN `GET /api/health` is called
- THEN the response is `200 { status: 'ok', uptime: <seconds> }`

#### Scenario: Docker HEALTHCHECK is configured

- GIVEN the prod image is built
- WHEN `docker inspect <image>` is executed
- THEN the `Healthcheck` field is present with a non-empty `Test` array

---

### Requirement: Development Tooling

The project MUST configure ESLint, Prettier, and TypeScript type-checking with runnable npm scripts.

`npm run lint` MUST run ESLint on `.ts`, `.vue` files and exit non-zero on violations.  
`npm run format` MUST run Prettier and reformat files in place.  
`npm run type-check` MUST run `tsc --noEmit` and exit non-zero on type errors.  
A pre-commit hook stub SHOULD be documented; Husky integration MAY be deferred to Phase 5.

#### Scenario: Lint detects style violations

- GIVEN ESLint is configured
- WHEN a `.vue` file contains a violation (e.g., unused variable)
- AND `npm run lint` is executed
- THEN the command exits with non-zero status and reports the violation

#### Scenario: Prettier reformats files

- GIVEN Prettier is configured
- WHEN `npm run format` is executed
- THEN all `.ts` and `.vue` files are consistently formatted

---

## Out of Scope

- Actual sbo9dataapi integration (Phase 3)
- Form workflows (Phase 2)
- Caching implementation (Phase 3)
- Rate limiting (Phase 3)
- Audit logging (Phase 3)
- PDF generation (Phase 4)
- Full E2E test suites (Phase 5)

---

## Acceptance Tests (Vitest + Playwright structure)

```typescript
describe("Phase 1 SETUP", () => {
  describe("Docker", () => {
    test("development image builds with HMR support")
    test("production image is under 800 MB")
    test("docker compose --profile dev up exposes app via Nginx on :63000 (HTTP) and :63443 (HTTPS)")
  })

  describe("Nginx", () => {
    test("HTTP :80 redirects to HTTPS :443 with 301")
    test("HTTPS response includes Strict-Transport-Security header")
    test("static asset response includes Cache-Control: max-age=31536000")
  })

  describe("Nuxt", () => {
    test("npm run dev starts and responds on :3000")
    test("component in components/ is auto-imported")
    test("npm run type-check exits 0 for valid TypeScript")
  })

  describe("Proxy Middleware Base", () => {
    test("GET /api/sbo9/health returns 200 { status: 'ok' }")
    test("GET /api/sbo9/documents without token returns 401")
    test("proxy endpoint with upstream down returns 502")
  })

  describe("Health Checks", () => {
    test("GET /api/health returns 200 with uptime field")
    test("Docker image HEALTHCHECK is defined")
  })

  describe("Tooling", () => {
    test("npm run lint fails on violation file")
    test("npm run format reformats a file")
  })
})
```

---

## Success Criteria

| # | Criterion | Verified by |
|---|-----------|-------------|
| 1 | Docker builds (development + production) succeed | `docker build --target development/production` |
| 2 | `docker compose --profile dev up` starts app + nginx | manual + test |
| 3 | Nginx http→https redirect works | `curl -I http://localhost` |
| 4 | Nuxt dev server runs with HMR | `npm run dev` |
| 5 | `/server/api/sbo9/` structure exists | filesystem check |
| 6 | `/api/health` returns `{ status: 'ok' }` | vitest |
| 7 | ESLint + Prettier configured and runnable | `npm run lint/format` |
| 8 | `.env.example` contains all required keys | code review |
