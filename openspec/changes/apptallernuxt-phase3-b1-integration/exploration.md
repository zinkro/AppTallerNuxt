# Exploration: Phase 3 — SAP B1 Integration & Document Generation

**Change**: apptallernuxt-phase3-b1-integration  
**Date**: 2026-05-04  
**Mode**: Strict TDD | Hybrid (openspec + engram)  
**Status**: COMPLETE — Ready for Proposal

---

## Current State

### Architecture Stack (Phase 2 output)

```
Browser → Nuxt 4 server/api/sbo9/{form}/ → STUB (returns fake docId/draftId)
```

All 4 forms have **identical stub pattern**:
- `draft.post.ts` → returns `{ draftId: "draft-{Date.now()}", timestamp }`
- `submit.post.ts` → returns `{ success: true, docId: "DOC-{Date.now()}" }` (or `cierreId`)
- `_middleware.ts` → validates `auth_token` cookie (Phase 3: full JWT planned)

No real B1 calls. No database persistence. No PDF generation.

### Real Integration Layer (sbo9dataapi)

sbo9dataapi is a **PHP 8.3 / CodeIgniter 4** REST API that acts as the middleware between apps and SAP B1.

**Connection method**: NOT direct SAP SDK. NOT Service Layer (OData). Uses **SQLSRV driver** connecting directly to:
- Host: `192.168.2.30:1433` (SQL Server — SAP Business One database)
- Database: `SBO-AUX` (auxiliary/reporting DB on same SQL Server instance as SBO)
- Auth: SQL Server credentials
- Calls: **Stored Procedures** under `[SBO-AUX].[dbo].*` and `[SBO-AUX].[sbo9DataApi].*`

**This is the critical discovery**: B1 integration is via SQL Server Stored Procedures, NOT SAP Service Layer/OData/DI API.

### Legacy PHP (appTallerV2) Integration Flow

```
User submits form → PHP uploads files to filesystem →
→ curl POST /sapServiceCall/{callId}/adjuntos   (send file list)
→ curl POST /sapServiceCall/{callId}/notificacion  (send email)
```

Files saved to: `uploads/B1_Exports_Attachments/appTaller/`  
PDF generated via: `dompdf` library → HTML template → PDF → saved to same path

### sbo9dataapi Service Calls API

Relevant endpoints for AppTaller:

| Method | URL (v1) | Description |
|--------|----------|-------------|
| GET | `/sapServiceCall?callId={id}` | Get service call header |
| POST | `/sapServiceCall/{callId}/adjuntos` | Add attachments (file list + email + patente) |
| POST | `/sapServiceCall/{callId}/notificacion` | Send notification email |
| GET | `/sapServiceCall/listaAgendamiento` | List scheduled service calls by date range |
| GET | `/sapServiceCall/listaTecnico` | List technicians by branch |

**Note**: v2 endpoints for Service Calls are MINIMAL — use v1 for this domain (per official docs).

### AppTallerNuxt Environment

`.env.example` already defines:
```
SAP_API_URL=https://sbo9dataapi.autovidrios.cl/api/v2
SAP_INTERNAL_SECRET=  # shared secret for Nuxt ↔ sbo9dataapi
REDIS_URL=redis://redis:6379
```

Internal (Docker): `http://172.18.0.15/`  
Public HTTPS: `https://sbo9dataapi.autovidrios.cl/`

---

## Affected Areas

- `server/api/sbo9/ingreso/submit.post.ts` — replace stub with real sbo9dataapi call
- `server/api/sbo9/ingreso/draft.post.ts` — replace stub with real persistence
- `server/api/sbo9/control/submit.post.ts` — same pattern
- `server/api/sbo9/control/draft.post.ts` — same pattern
- `server/api/sbo9/entrega/submit.post.ts` — same pattern + PDF generation
- `server/api/sbo9/entrega/draft.post.ts` — same pattern
- `server/api/sbo9/cierre/submit.post.ts` — same + PDF generation (closure doc)
- `server/api/sbo9/cierre/draft.post.ts` — same pattern
- `server/api/sbo9/_middleware.ts` — add real JWT/cookie validation + X-Internal-Secret injection
- `server/api/sbo9/documents/[objType]/[docEntry].get.ts` — replace stub with real proxy
- `server/utils/sbo9client.ts` — NEW: shared HTTP client for sbo9dataapi calls
- `server/utils/pdfGenerator.ts` — NEW: PDF generation utility

---

## Q&A: All 8 Investigation Questions

### 1. SAP B1 Connection

**Answer**: INDIRECT via sbo9dataapi (existing PHP middleware).

AppTallerNuxt does NOT connect to B1 directly. Flow:

```
Nuxt server/api/ → HTTP fetch → sbo9dataapi (PHP/SQLSRV) → SQL Server (SBO-AUX) → SAP B1 data
```

- No SAP SDK needed in Nuxt
- No OData/Service Layer
- Auth: `X-Internal-Secret` header (shared secret, backend-only)
- Protocol: REST/JSON via HTTPS

**Implication**: Phase 3 is a proxy replacement, not a B1 SDK integration.

### 2. Form Data Mapping to B1 Objects

Based on field analysis and legacy controller code:

| Form | Primary B1 Object | sbo9dataapi Endpoint | Key Identifiers |
|------|------------------|---------------------|-----------------|
| INGRESO | ServiceCall (Header + Attachments) | `POST /sapServiceCall/{callId}/adjuntos` | `callID`, `patente`, `emailDestinatario` |
| CONTROL | ServiceCall (Attachments only) | `POST /sapServiceCall/{callId}/adjuntos` | `callId` (photos upload) |
| ENTREGA | ServiceCall (Attachments + Notification) | `POST /sapServiceCall/{callId}/adjuntos` + `notificacion` | `callId` |
| CIERRE | ServiceCall (Status update — TBD) | No existing endpoint confirmed | `callID`, `confirmacionCierre` |

**INGRESO fields** (step 1 = read-only from B1 via `GET /sapServiceCall?callId=`):
- `docEntry`, `docStatus`, `docDate`, `cardCode`, `cardName`, `itemCode`, `itemName`, `serialNumber`, `km`, `color`, `year`, `placa`, `vin`

**INGRESO captured fields** (steps 2-5 = user input → stored as PDF attachment in B1):
- Tablero conditions, photos, signature, ObsIngreso, etc.

**Critical insight**: B1 fields are READ at form load (via GET) and WRITTEN as PDF attachments + stored procedure calls (not as direct B1 document updates).

### 3. Draft Persistence

**Current**: localStorage only (in store, no server persistence)

**Options**:

| Strategy | Pros | Cons | Recommendation |
|----------|------|------|----------------|
| A) localStorage only | Zero backend complexity | Lost on browser clear; no cross-device | ❌ Insufficient for production |
| B) Redis (server-side) | Fast, TTL-managed, no DB schema | Volatile, no long-term retention | ✅ For session drafts (24-48h TTL) |
| C) SQLite/PostgreSQL | Persistent, queryable | Adds DB dependency to Nuxt | ⚠️ Over-engineered for this use case |
| D) sbo9dataapi custom endpoint | B1-integrated | Requires new SP + PHP endpoint | ❌ Out of scope, modifies external service |

**Recommendation**: **Option B — Redis** with TTL of 24h. Already planned in `.env.example`. Key: `draft:{form}:{callId}:{userId}`. Fallback: if Redis down, accept without saving.

### 4. PDF Generation

**Legacy approach**: dompdf (PHP) — renders HTML template to PDF server-side.

**Nuxt options**:

| Library | Type | Server-side | Quality | Size | Recommendation |
|---------|------|-------------|---------|------|----------------|
| `@pdf-lib/pdf-lib` | Low-level JS | Yes (Node) | High | 300KB | ✅ Best for structured PDFs |
| `pdfkit` | Stream-based JS | Yes (Node) | High | 500KB | ✅ Good, similar to dompdf style |
| `jsPDF` | Client-side JS | No (browser) | Medium | Large | ❌ Client-side only |
| `puppeteer` (wkhtmltopdf) | Headless browser | Yes (heavy) | Very High | 300MB+ | ❌ Too heavy for container |
| `html-pdf-node` | puppeteer wrapper | Yes | Very High | heavy | ❌ Same issue |

**Recommendation**: **`@pdf-lib/pdf-lib`** for structured PDFs (tables, images, signatures). Pure Node.js, no chromium dependency, testable.

Alternative if pixel-perfect HTML templates needed: **`jsPDF` + `html2canvas`** (client-side generation + upload). But server-side is preferred.

### 5. Document Content: CIERRE PDF

Based on legacy patterns and workflow analysis, CIERRE PDF should contain:

```
┌─────────────────────────────────────────────┐
│ LOGO | Datos empresa | Fecha generación      │
├─────────────────────────────────────────────┤
│ ORDEN DE CIERRE — Servicio ID: {callID}     │
├─────────────────────────────────────────────┤
│ DATOS DEL SERVICIO (from B1 ServiceCall)    │
│ Cliente | Patente | Artículo | Técnico      │
├─────────────────────────────────────────────┤
│ RESUMEN DE TRABAJO                          │
│ ObsIngreso | ObsControl | TrabajosRealizados│
├─────────────────────────────────────────────┤
│ CONFIRMACIÓN                                │
│ ✅ Trabajo confirmado por técnico           │
│ Notas adicionales (obsAdicional)            │
├─────────────────────────────────────────────┤
│ Firma técnico (canvas image if captured)   │
│ Firma cliente (from ENTREGA if available)  │
├─────────────────────────────────────────────┤
│ Fecha cierre | Hora | Generado por sistema  │
└─────────────────────────────────────────────┘
```

Required cross-form data: `callID`, `cardName`, `placa`, `itemName`, `ObsIngreso`, `trabajosRealizados`, `firmaTecnico`, `confirmacionCierre`.

### 6. Cross-Form Data Flow in B1

```
INGRESO → submits: { callId, photos[], pdf }
   → sbo9dataapi stores attachments in B1 ServiceCall
   → sends email with formIngreso PDF

CONTROL → submits: { callId, photos[] }
   → sbo9dataapi adds more attachments to same ServiceCall

ENTREGA → submits: { callId, firmaTecnico, photos[], pdf }
   → sbo9dataapi stores attachments + sends formEntrega email to client

CIERRE → submits: { callId, confirmacion, pdf }
   → sbo9dataapi stores cierre PDF + (future) updates ServiceCall status?
```

**Key**: `callId` is the central linking key across ALL 4 forms. It's the SAP B1 ServiceCall identifier.

Data dependencies:
- CONTROL depends on INGRESO data (same callId must exist in B1)
- ENTREGA depends on INGRESO + CONTROL (uses service call header data)
- CIERRE depends on all previous (summarizes full workflow)

Cross-form data in Nuxt is passed via URL param `?callId=XXX` and prefilled from GET ServiceCall.

### 7. Error Handling Strategy

| Scenario | Response | UX Impact |
|----------|----------|-----------|
| sbo9dataapi unreachable | 502 Gateway Error | Show retry banner; keep form data in localStorage |
| sbo9dataapi 500 (DB/SAP failure) | 502 with retry hint | Same as above |
| sbo9dataapi 404 (callId not found) | 404 propagated | Block form submit; show error |
| File upload too large | 413 | Inform user; reduce photo quality |
| Auth token expired | 401 | Redirect to login |
| Redis unavailable | Accept draft without saving | Silent degradation; log warning |

**Retry logic**: 2 automatic retries with 1s delay for 502/503. No retry for 400/404.

**localStorage fallback**: Always keep a copy in localStorage. On B1 failure, user can re-submit manually.

### 8. Testing Strategy

**Challenge**: sbo9dataapi runs on Docker at `172.18.0.15` — unavailable in CI/test env.

**Strategy** (TDD-first):

```
Layer 1 — Unit tests (current, stay green):
  - Vitest mocks for $fetch (no real HTTP)
  - Test business logic isolated from transport

Layer 2 — Integration tests (NEW for Phase 3):
  - Mock sbo9dataapi with MSW (Mock Service Worker) or Vitest http mock
  - Test Nuxt API routes with mocked sbo9dataapi responses
  - Test error scenarios (502, 404, timeout)

Layer 3 — Contract tests (future):
  - Pact or similar for sbo9dataapi contract verification
  - Run only with VPN/network access to real sbo9dataapi

Layer 4 — E2E (Playwright — Phase 5):
  - Full workflow with real sbo9dataapi (integration environment)
```

**Mock structure** recommended:
```
server/utils/__mocks__/sbo9client.ts  — Vitest auto-mock
__tests__/fixtures/sbo9dataapi/       — JSON response fixtures per endpoint
```

---

## Approaches

### Approach A: Gradual Stub Replacement (Recommended)

Replace stubs one form at a time. Keep stub response interface; just add real HTTP call inside.

- **Pros**: Low risk; existing 284 tests stay green; each form is independently deployable
- **Cons**: Requires careful mock layer setup first
- **Effort**: Medium (3-4 sprints, one per form)

### Approach B: Big Bang — All 4 Forms at Once

Replace all 8 endpoints simultaneously.

- **Pros**: Consistent state at merge
- **Cons**: High risk; massive PR; hard to debug if issues
- **Effort**: High

### Approach C: BFF Pattern — Dedicated sbo9 Client Module

Create `server/utils/sbo9Client.ts` as a fully typed client for sbo9dataapi, then wire all forms to it.

- **Pros**: Clean separation; single place to mock; reusable
- **Cons**: Slightly more upfront architecture
- **Effort**: Medium (worth it — recommended as part of Approach A)

**Recommendation**: **Approach A + C** — Gradual replacement, building the shared `sbo9Client.ts` first (Phase 3.0), then wiring each form (Phase 3.A → 3.D).

---

## Recommendation

**Phase 3 should be structured as 5 sub-phases**:

| Sub-Phase | Scope | Risk |
|-----------|-------|------|
| **3.0 — Foundation** | sbo9Client.ts + Redis draft client + PDF base utility + mock fixtures | LOW |
| **3.A — INGRESO** | Replace ingreso stubs + load ServiceCall data from B1 | MEDIUM |
| **3.B — CONTROL** | Replace control stubs (photos upload) | LOW |
| **3.C — ENTREGA** | Replace entrega stubs + PDF generation (formEntrega) | MEDIUM |
| **3.D — CIERRE** | Replace cierre stubs + cierre PDF generation | MEDIUM |

**B1 connection**: Via sbo9dataapi REST API (already exists, no new SAP integration needed).

**PDF library**: `@pdf-lib/pdf-lib` — server-side, no chromium, pure Node.

**Draft storage**: Redis with 24h TTL (already in `.env.example`).

**Auth**: Add real JWT validation in `_middleware.ts` (cookie-based, Phase 3 comment already in code).

---

## Risks

1. **sbo9dataapi ServiceCall write endpoints don't exist yet for all cases** — CIERRE has no confirmed endpoint to update status in B1. Need to confirm with sbo9dataapi whether `actualizaEstadoLlamadaServicio` SP exists.
2. **File upload in Nuxt** — multipart form data handling in H3/Nitro is different from PHP. Must test edge cases with large images.
3. **Redis dependency** — adds container to docker-compose. If Redis is unavailable, draft save silently fails (acceptable, but must be designed explicitly).
4. **Cross-form data assembly for CIERRE PDF** — CIERRE needs ObsIngreso + firmaTecnico from earlier forms. These must be stored in Redis draft or re-fetched from B1.
5. **sbo9dataapi v1 Service Calls are underdocumented** — only `adjuntos` and `notificacion` confirmed. Other endpoints (status update, cierre) may need to be added to sbo9dataapi.

---

## Ready for Proposal

**YES** — with one open question to resolve first:

> Does sbo9dataapi have a `cierre`/status-update endpoint for ServiceCall? Or does CIERRE in AppTallerNuxt simply generate a PDF and send it as an attachment (same pattern as formEntrega)?

If the answer is "same pattern — just an attachment + email", Phase 3 can proceed immediately.
If a new sbo9dataapi endpoint is needed, that becomes a separate dependency/risk.
