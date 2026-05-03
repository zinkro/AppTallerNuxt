# Proposal: AppTallerNuxt Migration

## Intent

Migrate appTallerV2 (PHP/CI3 + jQuery + Bootstrap 4) to a modern, scalable stack: **Nuxt 4.4 + Vue 3.5 + Vuetify 4 + Docker + sbo9dataapi proxy**.

**Why now**: CI3 is EOL (2015), codebase is unmaintainable, mobile-first is required by ops team, and Docker enables horizontal scaling and blue-green deploys.

## Scope

### In Scope
- Full frontend rewrite: 3 workflows (Ingreso 39 fields, Control 25-30 fields, Entrega 28 fields)
- API proxy middleware (`/api/sbo9/*`) wrapping sbo9dataapi v1/v2
- Form engine: FormKit + vee-validate + custom `<DiagramPad>` (signature/canvas)
- PDF export via Puppeteer in Nitro server
- Docker multi-stage build + Nginx reverse proxy
- Blue-green deployment with canary cutover

### Out of Scope
- New business logic beyond appTallerV2 parity
- sbo9dataapi source changes
- Backend auth server (proxy uses existing JWT from sbo9dataapi)
- Mobile native apps

## Capabilities

> Contract for sdd-spec phase.

### New Capabilities
- `workflow-ingreso`: Ingreso form (39 fields) — SSR, validation, submit to sbo9dataapi
- `workflow-control`: Control form (25-30 fields) — SSR, validation, submit to sbo9dataapi
- `workflow-entrega`: Entrega form (28 fields) — SSR, validation, submit to sbo9dataapi
- `diagram-pad`: Custom canvas component replacing `signature_pad` v3 private `_bgImage` API
- `api-proxy`: Nitro middleware proxying `/api/sbo9/*` to sbo9dataapi with auth, caching, rate-limiting
- `pdf-export`: Puppeteer-based high-fidelity PDF generation in Nitro server
- `docker-deploy`: Multi-stage Docker build + Nginx + blue-green cutover scripts

### Modified Capabilities
- None (greenfield project)

## Approach

1. **SETUP** (1-2w): Docker scaffold, Nuxt 4 project init, Vuetify 4 plugin, base proxy shell
2. **FORMULARIOS** (3-4w): All 3 workflows + `<DiagramPad>` + tri-state accesorio toggles
3. **API PROXY** (2-3w): Nitro middleware, sbo9dataapi v1/v2 routing, JWT passthrough, rate-limiting
4. **PDF** (1-2w): Puppeteer in Nitro, visual regression baseline from appTallerV2
5. **TESTING** (2-3w): Vitest unit, Playwright E2E (all 3 workflows), Lighthouse CI
6. **DEPLOY** (1-2w): Blue-green switch, canary traffic (10%), monitoring, rollback drill

Reference architecture from `sbo9v2/` Docker setup as scaffold template.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/components/DiagramPad.vue` | New | Replaces `signature_pad` private API |
| `server/middleware/sbo9proxy.ts` | New | Nitro proxy to sbo9dataapi |
| `server/routes/pdf.ts` | New | Puppeteer PDF generation |
| `src/pages/ingreso/`, `control/`, `entrega/` | New | 3 workflow pages |
| `docker/` | New | Multi-stage Dockerfile + Nginx config |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| `signature_pad` `_bgImage` private API removed | High | Custom `<DiagramPad>` with raw canvas API |
| sbo9dataapi v1 endpoints (adjuntos, notificacion) deprecated | Med | Verify in source before Fase 3; fallback to v1 |
| Mobile UX regression at 360px | Med | Vuetify v-stepper + real device tests at 360/512/768/1024px |
| Performance degradation vs appTallerV2 | Low | Lighthouse enforces 85+/90+ as merge gate |
| User adoption friction | Low | Ops team runbook + parallel operation period |

## Rollback Plan

1. Keep appTallerV2 running in parallel (blue-green, never torn down until post-cutover week)
2. Nginx canary: 90% → appTallerV2, 10% → AppTallerNuxt during validation
3. Monitor: error rate, p95 latency, user feedback for 1 week
4. If critical issue: flip Nginx to 100% → appTallerV2 (< 5 min, single config change)
5. AppTallerNuxt stays in standby for 1 week post-cutover; only decommission after sign-off

## Dependencies

- ✅ appTallerV2 architecture understood (3 workflows, field counts, signature pad)
- ✅ sbo9dataapi endpoints mapped (v1 legacy, v2 modern)
- ✅ Nuxt 4 + Docker base pattern available (`/home/zinkro/Coding/sbo9v2/`)
- ⚠️ **BLOCKER for Fase 3**: Verify v1 endpoints (`adjuntos`, `notificacion`) in sbo9dataapi source — must confirm if v2 equivalent exists before proxy implementation

## Success Criteria

- [ ] 100% workflow parity: Ingreso, Control, Entrega behavior identical to appTallerV2
- [ ] Lighthouse mobile ≥ 85, desktop ≥ 90 (enforced as CI merge gate)
- [ ] Bundle ≤ 600KB gzip (Nuxt + Vuetify + all deps)
- [ ] E2E test coverage 100% across all 3 workflows (Playwright)
- [ ] Zero OWASP Top-10 vulnerabilities (auth, injection, CSRF, XSS)
- [ ] PDF export visual diff ≤ 2% vs appTallerV2 baseline (automated regression)
- [ ] Real device tested: iPhone SE (375px), Samsung Galaxy (360px), iPad (768px)

## Effort Estimate

**Total**: 12-16 weeks (1 developer)
**Critical path**: SETUP (1w) → FORMULARIOS (4w) → PROXY (3w) → TESTING (3w) → DEPLOY (1w)
**Parallel opportunity**: DiagramPad component can be spiked during SETUP week
