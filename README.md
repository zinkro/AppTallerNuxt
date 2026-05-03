# AppTallerNuxt

**Status**: 🟢 Phase 1 SETUP ✅ COMPLETE

Migration: appTallerV2 (PHP/CodeIgniter 3) → Nuxt 4.4 + Vuetify 4 + Docker

---

## 📊 Project Status

| Phase | Status | What | Timeline |
|-------|--------|------|----------|
| 1: SETUP | ✅ COMPLETE | Docker, Nginx, proxy stubs, health checks | 1 week |
| 2: FORMULARIOS | ⏳ UPCOMING | Ingreso, Control, Entrega forms | 3-4 weeks |
| 3: API PROXY | ⏳ UPCOMING | sbo9dataapi integration, caching | 2-3 weeks |
| 4: PDF | ⏳ UPCOMING | PDF generation, export | 1-2 weeks |
| 5: TESTING | ⏳ UPCOMING | E2E, Lighthouse, coverage | 2-3 weeks |
| 6: DEPLOY | ⏳ UPCOMING | Blue-green, cutover, monitoring | 1-2 weeks |

---

## 🚀 Quick Start

### Development
```bash
npm install
npm run dev
# http://localhost:3000
```

### Docker (Prod-like)
```bash
docker-compose up -d
# https://localhost/
```

### Tests
```bash
npm run test          # All tests
npm run test:coverage # Coverage report
npm run lint          # Linting
npm run type-check    # Type checking
```

---

## 📁 Structure

```
AppTallerNuxt/
├── docs/planning/          ← Migration plan + architecture
├── openspec/               ← SDD artifacts (specs, design, tasks)
├── docker/                 ← Dockerfile, Nginx, certs
├── server/api/             ← Nitro endpoints (health, ready, sbo9 stubs)
├── pages/                  ← Nuxt pages (ingreso, control, entrega)
├── components/             ← Vue components (to be built in Phase 2)
├── stores/                 ← Pinia stores (to be built in Phase 2+)
└── __tests__/              ← Test files
```

---

## 📚 Documentation

- **[Quick Start](PHASE_1_SETUP.md)** ← Dev + Docker setup, troubleshooting
- **[Migration Plan](docs/planning/PLAN_MIGRACION_APPTALLER_NUXT4.md)** ← 6-phase roadmap
- **[Architecture](docs/planning/ARQUITECTURA.md)** ← Tech stack decisions
- **[Phase 1 Specs](openspec/changes/apptallernuxt-migration/specs/)** ← Requirements
- **[Phase 1 Design](openspec/changes/apptallernuxt-migration/design-phase-1-setup.md)** ← Technical design
- **[Phase 1 Tasks](openspec/changes/apptallernuxt-migration/tasks/phase-1-setup.md)** ← Task breakdown

---

## ✅ Phase 1 Deliverables

- ✅ Nuxt 4.4 + Vue 3.5 + TypeScript scaffolding
- ✅ Docker multi-stage Dockerfile (prod < 800MB, dev with HMR)
- ✅ Nginx reverse proxy + SSL/TLS termination
- ✅ Health checks (`/api/health`, `/api/ready`)
- ✅ sbo9 proxy middleware skeleton (auth + logging stubs)
- ✅ Page stubs (ingreso, control, entrega, index)
- ✅ Environment configuration (.env)
- ✅ ESLint + Prettier + TypeScript strict mode
- ✅ Test suite: 91 tests passing
- ✅ Documentation + quick-start guide

---

## 🔐 Security (Phase 1)

- ✅ SSL/TLS termination at Nginx
- ✅ Security headers: HSTS, X-Frame-Options, X-Content-Type-Options
- ✅ HTTP → HTTPS redirect
- ✅ sbo9 URLs hidden behind proxy middleware
- ⏳ JWT auth validation (Phase 3)
- ⏳ Rate limiting (Phase 3)
- ⏳ Audit logging (Phase 3)

---

## 📈 Performance Targets (Lighthouse)

- ✅ Bundle size: < 600KB gzip (Nuxt + Vuetify + deps)
- ⏳ Mobile: 85+ (Phase 5 testing)
- ⏳ Desktop: 90+ (Phase 5 testing)

---

## 🛠️ Tech Stack

**Frontend**: Nuxt 4.4, Vue 3.5, TypeScript, Vuetify 4 (Phase 2+)  
**Forms**: FormKit, vee-validate, vue-signature-pad (Phase 2)  
**State**: Pinia, TanStack Query (Phase 3)  
**Testing**: Vitest, Playwright, @nuxt/test-utils  
**Deployment**: Docker, Nginx, Let's Encrypt (Prod)  
**Monitoring**: Health checks, readiness probes  

---

## 🔄 Workflows (to be implemented)

| Workflow | Fields | Signature Pads | Status |
|----------|--------|----------------|--------|
| **Ingreso** (Intake) | 39 | 3 (carrocería, parabrisas, firma) | Phase 2 |
| **Control** (Inspection) | 25-30 | — | Phase 2 |
| **Entrega** (Delivery) | 28 | 1 (conformidad) | Phase 2 |

---

## 📞 Next Steps

1. **Phase 2**: Implement form workflows (Ingreso, Control, Entrega)
2. **Phase 3**: Real sbo9dataapi integration + caching
3. **Phase 4**: PDF generation + export
4. **Phase 5**: E2E testing + Lighthouse optimization
5. **Phase 6**: Blue-green deployment + cutover

---

**Created**: 2026-05-03  
**Version**: 1.0.0-phase-1  
**Persistence**: Hybrid (openspec + engram)
