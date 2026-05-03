# Plan de Migración: appTallerV2 → Nuxt 4 + Vuetify 4 + Docker

**Proyecto**: AppTallerNuxt  
**Versión del Plan**: 1.0  
**Fecha de Creación**: 2026-05-03  
**Autor**: Zinkro  
**Estado**: 📋 PLANIFICACIÓN  

---

## 📋 Índice

1. [Visión General](#visión-general)
2. [Repositorio de Referencias](#repositorio-de-referencias)
3. [Stack Tecnológico Final](#stack-tecnológico-final)
4. [Fases de Migración](#fases-de-migración)
5. [Arquitectura Nuxt 4 + Proxy](#arquitectura-nuxt-4--proxy)
6. [Estructura del Proyecto](#estructura-del-proyecto)
7. [Guía SDD por Fase](#guía-sdd-por-fase)
8. [Riesgos y Mitigaciones](#riesgos-y-mitigaciones)
9. [Criterios de Éxito](#criterios-de-éxito)
10. [Próximos Pasos](#próximos-pasos)

---

## Visión General

### Objetivo
Migrar **appTallerV2** (PHP/CodeIgniter 3 + jQuery + Bootstrap 4) a una arquitectura **moderna, escalable y mantenible** basada en:
- **Nuxt 4.4** (meta-framework Vue 3 + SSR + Nitro)
- **Vuetify 4** (componentes Material Design 3 + responsividad mobile-first)
- **Docker** (containerización para dev + prod)
- **Proxy middleware** en Nuxt para integración segura con sbo9dataapi

### Por qué
- ✅ **appTallerV2 está basado en CI3 (2015)**, tecnología obsoleta y difícil de mantener
- ✅ **3 workflows complejos** (Ingreso, Control Visual, Entrega) necesitan modernización
- ✅ **Mobile-first es crítico** → usuarios en smartphones grandes + tablets
- ✅ **40+ campos de formularios** requieren arquitectura robusta + validación
- ✅ **Integración SAP (sbo9dataapi) requiere proxy seguro** → Nuxt server/api/ lo proporciona
- ✅ **Docker** → mismo entorno dev/prod, fácil deploy y escalabilidad

### Resultado Esperado
Una aplicación **Nuxt 4 + Vuetify 4 dockerizada** que:
- Soporte workflows operacionales sin cambios funcionales
- Tenga responsividad superior en mobile/tablet
- Implemente seguridad (auth, proxy middleware, rate limiting)
- Sea fácil de mantener y escalar
- Pueda reemplazar appTallerV2 en producción sin disrupciones

---

## Repositorio de Referencias

### Documentos Requeridos
Todos los siguientes documentos están referenciados y deben consultarse durante la migración:

| Documento | Ubicación | Propósito |
|-----------|-----------|----------|
| **Arquitectura Actual** | `/home/zinkro/Coding/appTallerV2/Docu/funcionamiento-detallado.md` | Entender workflows, riesgos, anti-patterns actuales |
| **API Consumer Guide** | `/home/zinkro/Coding/sbo9dataapi/docs/API_CONSUMER_GUIDE.md` | Specs de sbo9dataapi v1 + v2 REST API |
| **API Endpoints Reference** | `/home/zinkro/Coding/sbo9dataapi/docs/ENDPOINT_REFERENCE.md` | Todos los endpoints disponibles (Documents, Items, Partners, Dispatches, Service Calls) |
| **Migration Guide API** | `/home/zinkro/Coding/sbo9dataapi/docs/MIGRATION_GUIDE.md` | Cómo migrar de v1 (legacy) a v2 (moderno) |
| **Base Nuxt 4 + Docker** | `/home/zinkro/Coding/sbo9v2/BASE_CONOCIMIENTO_NUXT4_DOCKER.md` | Arquitectura, Dockerfile multi-stage, SSL/TLS, Nginx proxy |
| **Código appTallerV2** | `/home/zinkro/Coding/appTallerV2/application/controllers/` | Lógica de Ingreso, Control, Entrega controllers |
| **JavaScript appTallerV2** | `/home/zinkro/Coding/appTallerV2/application/views/*/js/` | Signature pads, AJAX, validación cliente |

---

## Stack Tecnológico Final

```json
{
  "Framework": {
    "nuxt": "^4.4.0",
    "vue": "^3.5.12",
    "nitro": "(embebido en Nuxt)"
  },
  "UI & Componentes": {
    "vuetify": "^4.0.0",
    "vuetify-nuxt-module": "^0.18.0",
    "tailwind": "^3.4.0 (custom styling)"
  },
  "Validación & Formularios": {
    "formkit": "^1.2.0",
    "vee-validate": "^4.13.0"
  },
  "Signatures": {
    "vue-signature-pad": "^2.2.0"
  },
  "State Management": {
    "pinia": "@pinia/nuxt ^0.5.4"
  },
  "API & Caching": {
    "@tanstack/vue-query": "^5.32.0",
    "axios": "^1.7.0"
  },
  "Testing": {
    "vitest": "^4.1.2",
    "@nuxt/test-utils": "^4.0.0",
    "@playwright/test": "^1.42.0"
  },
  "Desarrollo": {
    "typescript": "^5.2.2",
    "vite": "^5.4.11 (incluido en Nuxt)",
    "node": "^24.6.0",
    "yarn": "1.22.22+"
  },
  "Containerización": {
    "docker": "Multi-stage Dockerfile",
    "docker-compose": "dev + prod profiles",
    "nginx": "1.24+ (reverse proxy + SSL)"
  }
}
```

---

## Fases de Migración

### Fase 1: SETUP (1-2 semanas)
**Objetivo**: Preparar infraestructura, scaffolding, documentación

**Tareas**:
1. Crear estructura Nuxt 4 base con Vuetify 4
2. Configurar Docker (Dockerfile multi-stage + docker-compose.yml)
3. Configurar SSL/TLS (Let's Encrypt)
4. Implementar Nginx reverse proxy
5. Crear `server/api/*` proxy middleware a sbo9dataapi
6. Configurar Pinia (state management)
7. Setup testing (Vitest + Playwright)

**Entregables**:
- Estructura Nuxt 4 lista
- Docker dev + prod funcionando
- Certificados SSL
- Proxy middleware funcionando
- README.md con instrucciones setup

**Documentación SDD**:
- sdd/apptaller-nuxt4/proposal
- sdd/apptaller-nuxt4/spec (requisitos de setup)
- sdd/apptaller-nuxt4/design (arquitectura Docker + proxy)
- sdd/apptaller-nuxt4/tasks (31 tareas fase 1)

---

### Fase 2: FORMULARIOS & COMPONENTES (3-4 semanas)
**Objetivo**: Migrar UI de Bootstrap 4 → Vuetify 4

**Tareas por Workflow**:

#### 2a. Ingreso a Taller (Intake)
1. Crear `pages/ingreso/index.vue` con Vuetify 4 layout
2. Traducir 40+ campos de formulario a v-text-field, v-select, v-checkbox
3. Migrar signature pads (signature_pad → vue-signature-pad)
4. Implementar validación FormKit/VeeValidate
5. Crear composable `useIngreso.ts` (lógica de negocio)
6. Conectar a proxy API `/api/ingreso`
7. Testear en mobile (smartphone grande + tablet)

#### 2b. Control Visual (Inspection)
1. Crear `pages/control/index.vue`
2. Traducir fields, implementar inspection checklist
3. Migrar photo capture UI
4. Implementar signature para inspection
5. Crear composable `useControl.ts`
6. Testing responsividad

#### 2c. Entrega a Cliente (Delivery)
1. Crear `pages/entrega/index.vue`
2. Traducir fields de conformidad
3. Implementar customer signature capture
4. Crear composable `useEntrega.ts`
5. Testing responsividad

**Documentación SDD**:
- sdd/apptaller-nuxt4/tasks (50+ tareas fase 2)
- UI mockups (Figma o Excalidraw referenciando Vuetify)
- Testing checklist (mobile breakpoints: 360px, 512px, 768px, 1024px)

---

### Fase 3: API PROXY & INTEGRACIÓN (2-3 semanas)
**Objetivo**: Implementar middleware proxy seguro a sbo9dataapi

**Tareas**:
1. Crear `server/api/sbo9/documents/[...].get.ts` (GET endpoint)
2. Crear `server/api/sbo9/documents/[...].post.ts` (POST para crear/actualizar)
3. Crear `server/api/sbo9/items/[code].get.ts` (búsqueda de items)
4. Crear `server/api/sbo9/partners/[id].get.ts` (datos de cliente)
5. Implementar auth validation middleware
6. Implementar caching con Redis/memory (TanStack Query)
7. Implementar rate limiting por usuario
8. Agregar logging de auditoría
9. Testing de proxy (unit + integration)

**Detalles técnicos**:
- Cada endpoint proxy valida JWT/cookie
- Inyecta header `X-Internal-Secret` (backend-only secret)
- Cachea respuestas 5 min
- Loguea: user, timestamp, endpoint, response status
- Transforma respuesta sbo9dataapi v2 si es necesario

**Documentación SDD**:
- sdd/apptaller-nuxt4/design (proxy architecture)
- sdd/apptaller-nuxt4/tasks (proxy implementation tasks)
- API proxy spec (endpoints, auth, caching strategy)

---

### Fase 4: PDF & EXPORTACIÓN (1-2 semanas)
**Objetivo**: Reemplazar generación de PDFs del CI3

**Tareas**:
1. Analizar PDFs actuales (formularioIngreso_pdf.php, etc.)
2. Implementar generación PDFs con pdfkit o html-pdf
3. Crear `server/api/export/ingreso.post.ts` (genera PDF + adjuntos)
4. Crear `server/api/export/control.post.ts`
5. Crear `server/api/export/entrega.post.ts`
6. Testing: comparar PDFs nuevos vs antiguos
7. Implementar descarga automática en cliente

**Documentación SDD**:
- sdd/apptaller-nuxt4/tasks (PDF generation tasks)

---

### Fase 5: TESTING & QA (2-3 semanas)
**Objetivo**: Validar funcionalidad completa, performance, mobile

**Tareas**:
1. Unit tests (composables, utilidades, cálculos)
2. Integration tests (API proxy + sbo9dataapi mock)
3. E2E tests (Playwright): workflows completos
4. Performance testing (Lighthouse, bundle size analysis)
5. Mobile testing (BrowserStack o real devices)
6. Accessibility testing (a11y, WCAG 2.1)
7. Security testing (OWASP Top 10, SSL validation)
8. Load testing (simular 50+ usuarios simultáneos)

**Criterios de Aceptación**:
- Todos los workflows funcionan sin cambios para el usuario
- Mobile performance: Lighthouse 85+
- Bundle size: < 600KB (gzip)
- E2E tests: 100% workflows coverage
- Load test: 50 usuarios → 95th percentile < 2s

**Documentación SDD**:
- sdd/apptaller-nuxt4/verify-report (validación completa)

---

### Fase 6: DEPLOY & CUTOVER (1-2 semanas)
**Objetivo**: Deploy a producción + cutover desde CI3

**Tareas**:
1. Setup servidor prod (Docker + Nginx + Let's Encrypt)
2. Configurar CI/CD (GitHub Actions)
3. Blue-green deployment plan
4. Training equipo técnico + usuarios
5. Pruebas UAT (User Acceptance Testing)
6. Runbook de rollback
7. Monitoreo en vivo (logs, health checks, alertas)
8. Desmantelar appTallerV2 (después de 2-4 semanas de validación)

**Documentación SDD**:
- Deployment guide
- Runbook (manual y automatizado)
- Monitoring checklist

---

## Arquitectura Nuxt 4 + Proxy

### Diagrama: Data Flow

```
┌────────────────────────────────────────────────────────────┐
│ BROWSER (appTallerNuxt Frontend)                            │
│                                                              │
│  User llena formulario (40+ campos)                         │
│  ↓                                                           │
│  Vuetify 4 + FormKit (validación cliente)                   │
│  ↓                                                           │
│  $fetch('/api/ingreso', { method: 'POST', body: ... })     │
└────────────────────────────────────────────────────────────┘
                          ↓ (same-origin, no CORS)
┌────────────────────────────────────────────────────────────┐
│ NUXT 4 SERVER (Nitro Middleware)                            │
│                                                              │
│ server/api/ingreso.post.ts:                                 │
│ 1. Validar JWT/cookie (auth)                               │
│ 2. Verificar permisos (documento accesible?)               │
│ 3. Validar payload (schema check)                          │
│ 4. Cachear si existe en Redis/memory                       │
│ 5. Inyectar header X-Internal-Secret                       │
│ 6. Log de auditoría: user + timestamp + payload             │
│ 7. Rate limit: 10 req/min por usuario                       │
└────────────────────────────────────────────────────────────┘
                          ↓ (backend-to-backend, secure)
┌────────────────────────────────────────────────────────────┐
│ SBO9DATAAPI (PHP Backend - sbo9dataapi)                    │
│                                                              │
│ POST https://sbo9dataapi.autovidrios.cl/api/v2/...         │
│ Recibe: payload + X-Internal-Secret header                 │
│ Valida con SAP B1 (SQL Server)                             │
│ Retorna: { data: {...}, timestamp, message }               │
└────────────────────────────────────────────────────────────┘
                          ↓
┌────────────────────────────────────────────────────────────┐
│ SAP BUSINESS ONE (SQL Server)                               │
│                                                              │
│ Data persistence (documentos, items, partners)             │
└────────────────────────────────────────────────────────────┘
```

### Ventajas de esta arquitectura

| Aspecto | Beneficio |
|---------|-----------|
| **Seguridad** | URL interna de sbo9dataapi oculta tras `/api/*` local |
| **Auth** | Validación en proxy antes de acceder a sbo9dataapi |
| **Caching** | Respuestas cacheadas en Nuxt server (Redis) |
| **Rate Limiting** | Protección DDoS por usuario |
| **Auditoría** | Todos los accesos loguados en servidor |
| **Transformación** | Adaptar respuesta sbo9dataapi si es necesario |
| **Testing** | Mock de sbo9dataapi en tests sin necesidad de servidor real |

---

## Estructura del Proyecto

```
AppTallerNuxt/
├── app/                           # Raíz Nuxt 4
│   ├── package.json
│   ├── nuxt.config.ts
│   ├── .nuxtrc
│   │
│   ├── pages/                     # Routes (file-based)
│   │   ├── index.vue              # Dashboard
│   │   ├── ingreso/
│   │   │   └── index.vue          # Workflow 1: Intake
│   │   ├── control/
│   │   │   └── index.vue          # Workflow 2: Inspection
│   │   └── entrega/
│   │       └── index.vue          # Workflow 3: Delivery
│   │
│   ├── components/                # Componentes Vuetify 4
│   │   ├── FormField.vue          # Campo reutilizable
│   │   ├── SignaturePad.vue       # Wrapper vue-signature-pad
│   │   ├── IngresForm.vue         # Formulario Ingreso
│   │   ├── ControlForm.vue        # Formulario Control
│   │   ├── EntregaForm.vue        # Formulario Entrega
│   │   ├── StatusBadge.vue
│   │   └── Navbar.vue
│   │
│   ├── layouts/                   # Layouts reutilizables
│   │   ├── default.vue            # Con sidebar
│   │   └── blank.vue              # Para PDF export
│   │
│   ├── composables/               # Lógica de negocio
│   │   ├── useIngreso.ts          # Workflow Ingreso
│   │   ├── useControl.ts          # Workflow Control
│   │   ├── useEntrega.ts          # Workflow Entrega
│   │   ├── useSbo9Api.ts          # Wrapper de API calls
│   │   └── useAuth.ts             # Auth state
│   │
│   ├── server/                    # Nitro API routes + middleware
│   │   ├── api/
│   │   │   ├── health.get.ts      # Health check
│   │   │   ├── auth/
│   │   │   │   └── login.post.ts
│   │   │   └── sbo9/              # Proxy a sbo9dataapi
│   │   │       ├── documents/
│   │   │       │   ├── [...].get.ts
│   │   │       │   └── [...].post.ts
│   │   │       ├── items/
│   │   │       │   └── [code].get.ts
│   │   │       ├── partners/
│   │   │       │   └── [id].get.ts
│   │   │       └── dispatches/
│   │   │           └── index.get.ts
│   │   │
│   │   └── middleware/            # Express-like middleware
│   │       ├── auth.ts            # Valida JWT/cookie
│   │       ├── cors.ts            # CORS (si es necesario)
│   │       ├── logger.ts          # Log de auditoría
│   │       └── rateLimit.ts       # Rate limiting
│   │
│   ├── stores/                    # Pinia state
│   │   ├── ingreso.ts             # Estado Ingreso
│   │   ├── control.ts             # Estado Control
│   │   ├── entrega.ts             # Estado Entrega
│   │   └── auth.ts                # Auth state
│   │
│   ├── types/                     # TypeScript types
│   │   ├── api.ts                 # sbo9dataapi response shapes
│   │   ├── workflows.ts           # Domain types (Ingreso, Control, Entrega)
│   │   └── common.ts              # Common types
│   │
│   ├── utils/                     # Utilidades
│   │   ├── validation.ts          # Validadores personalizados
│   │   ├── formatters.ts          # Formateadores (date, currency, etc)
│   │   └── api-client.ts          # Wrapper axios/fetch
│   │
│   ├── app.vue                    # Root component
│   ├── .gitignore
│   └── node_modules/
│
├── docker/                        # Configuración Docker
│   ├── Dockerfile                 # Multi-stage build
│   ├── docker-entrypoint.sh       # SSL validation + startup
│   ├── nginx.conf                 # Reverse proxy + SSL
│   └── .dockerignore
│
├── docker-compose.yml             # Dev + Prod services
├── .env.dev                       # Variables desarrollo
├── .env.prod                      # Variables producción
├── .env.local (git-ignored)       # Secrets locales
│
├── tests/                         # Test suites
│   ├── unit/                      # Composables, utils
│   ├── integration/               # API proxy, sbo9 mock
│   └── e2e/                       # Workflows completos (Playwright)
│
├── docs/                          # Documentación
│   ├── PLAN_MIGRACION.md          # Este archivo
│   ├── ARQUITECTURA.md            # Decisiones arquitectónicas
│   ├── API_PROXY_SPEC.md          # Spec de proxy middleware
│   ├── DEPLOYMENT.md              # Guía deployment + runbook
│   └── TROUBLESHOOTING.md         # Resolución de problemas
│
├── .git/
├── README.md                      # Setup + quick start
├── CONTRIBUTING.md                # Guía para contribuidores
└── LICENSE
```

---

## Guía SDD por Fase

### Fase 1: SETUP

**SDD Documents to Create**:

#### 1. `sdd/apptaller-nuxt4/proposal.md`
- **Objetivo**: Modernizar appTallerV2 a Nuxt 4 + Docker
- **Scope**: Infraestructura + scaffolding
- **Approach**: Usar BASE_CONOCIMIENTO_NUXT4_DOCKER como template
- **Rollback**: Si falla, volver a appTallerV2 (sin cambios en prod)

#### 2. `sdd/apptaller-nuxt4/spec.md`
**Requirements**:
- Nuxt 4.4 + Vue 3.5 + Vuetify 4 setup completo
- Docker dev + prod profiles
- Nginx reverse proxy + SSL/TLS
- Proxy middleware a sbo9dataapi v2 API
- Auth middleware (JWT/cookie validation)
- Health check endpoint
- Testing framework (Vitest + Playwright)

**Scenarios**:
- Dev: `docker compose --profile dev up` → app en https://localhost:64443 con HMR
- Prod: `docker compose --profile prod up -d` → app con health checks + resource limits
- Proxy: GET /api/sbo9/documents/13/100 → valida auth → cachea → llama sbo9dataapi → responde
- SSL: Certificados validados en startup, falla si no existen

#### 3. `sdd/apptaller-nuxt4/design.md`
- Decisiones arquitectónicas (Nuxt vs Vue 3.5 raw, Docker multi-stage, Nginx, proxy)
- Diagramas (container, data flow, deployment)
- Tecnologías elegidas + tradeoffs

#### 4. `sdd/apptaller-nuxt4/tasks.md` (Phase 1)
**31 tasks breakdown**:
- Docker Dockerfile (base, dev, prod stages)
- docker-compose.yml setup
- Nginx reverse proxy config
- SSL/TLS validation in entrypoint.sh
- Nuxt scaffolding + package.json
- TypeScript config
- Pinia setup
- Vitest + Playwright setup
- Mock sbo9dataapi
- Health check endpoint
- README + troubleshooting
- Git setup + pre-commit hooks

---

### Fase 2: FORMULARIOS & COMPONENTES

**SDD Documents**:
- `sdd/apptaller-nuxt4/tasks.md` (Phase 2 - 50+ tareas)
- UI mockups/wireframes (referenciando Vuetify 4 breakpoints)
- Validación schema (Zod o Yup)
- Testing strategy (mobile breakpoints)

---

### Fase 3: API PROXY & INTEGRACIÓN

**SDD Documents**:
- `sdd/apptaller-nuxt4/design.md` (API Proxy Architecture)
- `sdd/apptaller-nuxt4/tasks.md` (Phase 3 - 15 proxy tasks)
- `API_PROXY_SPEC.md` (auth, caching, rate limiting, logging)

---

### Fase 4: PDF & EXPORTACIÓN

**SDD Documents**:
- `sdd/apptaller-nuxt4/tasks.md` (Phase 4 - PDF generation)

---

### Fase 5: TESTING & QA

**SDD Documents**:
- `sdd/apptaller-nuxt4/verify-report.md` (validación contra spec)
- Testing checklist (unit, integration, E2E, performance, mobile, a11y, security)

---

### Fase 6: DEPLOY & CUTOVER

**SDD Documents**:
- `DEPLOYMENT.md` (setup servidor, CI/CD, blue-green, rollback)
- Runbook (manual + ansible/bash scripts)

---

## Riesgos y Mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|------------|--------|-----------|
| **Signature pads no migran bien** | Media | Alto | Testear `vue-signature-pad` early en Fase 2, tener alternativa (canvas custom) |
| **sbo9dataapi v2 API changes** | Baja | Alto | Usar MIGRATION_GUIDE.md, mock en tests, testing contract-based |
| **Mobile responsividad problemática** | Media | Medio | Testing en real devices (Fase 2), Vuetify 4 ya soporta breakpoints |
| **Performance issues (bundle size)** | Baja | Medio | Tree-shake Vuetify, lazy load routes, lighthouse testing (Fase 5) |
| **SSL certificados expiran/fallan** | Baja | Crítico | Auto-renew con Certbot, hard-fail en entrypoint (fuerza setup correcto) |
| **Rate limiting bloquea usuarios legítimos** | Baja | Medio | Ajustar límites en base a UAT (Fase 5) |
| **Usuarios no adoptan UI nueva** | Media | Medio | Training, UAT temprano (Fase 5), soporte durante cutover |
| **Datos perdidos en cutover** | Muy Baja | Crítico | Blue-green deployment, rollback plan, backup pre-cutover |

---

## Criterios de Éxito

### Criterios Técnicos
- ✅ Todos los 3 workflows funcionan idénticamente a appTallerV2 (sin cambios funcionales)
- ✅ Responsividad: Lighthouse mobile 85+, desktop 90+
- ✅ Bundle size: < 600KB (gzip)
- ✅ Performance: 95th percentile response time < 2s
- ✅ E2E test coverage: 100% workflows
- ✅ Zero security vulnerabilities (OWASP Top 10)
- ✅ Docker: build deterministic, dev + prod profiles funcionan
- ✅ Load test: 50 usuarios simultáneos sin errors

### Criterios de Negocio
- ✅ Usuarios entrenados en UI nueva (Vuetify 4 vs Bootstrap)
- ✅ Zero downtime en cutover (blue-green deployment)
- ✅ Rollback plan testeado y documentado
- ✅ Soporte 24/7 durante primeras 2 semanas post-deploy
- ✅ Usuarios satisfechos (NPS > 7/10)

### Criterios de Operación
- ✅ Monitoreo en vivo (logs, health checks, alertas)
- ✅ Runbook actualizado (manual + automatizado)
- ✅ Equipo técnico trained en Nuxt 4 + Docker
- ✅ CI/CD pipeline automatizado (GitHub Actions)
- ✅ Backups automáticos (pre-deploy + daily)

---

## Próximos Pasos

### Inmediato (esta semana)
1. ✅ Crear carpeta `/home/zinkro/Coding/AppTallerNuxt`
2. ✅ Crear PLAN_MIGRACION.md (este documento)
3. ⏳ Ejecutar `sdd-init` para appTallerNuxt (next phase)
4. ⏳ Crear `sdd-explore` para Fase 1 (deeper dive)
5. ⏳ Crear `sdd-propose` (proposal formal)

### Esta semana (SDD Cycle Fase 1)
1. `sdd-spec`: Escribir spec detallada de Fase 1
2. `sdd-design`: Decisiones arquitectónicas con diagramas
3. `sdd-tasks`: 31 tareas de Fase 1
4. `sdd-apply`: Comenzar implementación Fase 1

### Siguiente (Fase 1 Implementation - 1-2 semanas)
- Setup Docker (Dockerfile + docker-compose)
- Nginx reverse proxy + SSL
- Proxy middleware base
- Nuxt scaffolding
- Health check endpoint
- Deployment a dev server

### Luego (Fase 2 - 3-4 semanas)
- Migración de formularios (Ingreso, Control, Entrega)
- Componentes Vuetify 4
- Signature pads
- Mobile testing

---

## Referencias

### Fuentes Documentación
- **appTallerV2 Architecture**: `/home/zinkro/Coding/appTallerV2/Docu/funcionamiento-detallado.md`
- **sbo9dataapi API**: `/home/zinkro/Coding/sbo9dataapi/docs/API_CONSUMER_GUIDE.md`
- **Nuxt 4 + Docker Template**: `/home/zinkro/Coding/sbo9v2/BASE_CONOCIMIENTO_NUXT4_DOCKER.md`

### Tecnologías
- Nuxt 4: https://nuxt.com/docs
- Vuetify 4: https://vuetifyjs.com/
- Docker: https://docs.docker.com/
- Nginx: https://nginx.org/
- Let's Encrypt: https://letsencrypt.org/

### Team
- **Arquitectura + Decisions**: Zinkro
- **Frontend Migration**: (TBD)
- **Backend/Proxy Integration**: (TBD)
- **DevOps/Docker**: (TBD)
- **QA/Testing**: (TBD)

---

**Documento creado**: 2026-05-03  
**Última actualización**: 2026-05-03  
**Estado**: 📋 Listo para SDD Cycle Fase 1

---

## Anexo: Quick Command Reference

```bash
# Setup (one-time)
mkdir -p AppTallerNuxt/app
cd AppTallerNuxt
npx nuxi@latest init app
cd app
yarn install
cd ..

# Pre-crear network Docker
docker network create --driver bridge container-net

# Crear certificados SSL
sudo certbot certonly --standalone -d apptaller.local

# Development
docker compose --profile dev up --build

# Producción
docker compose --profile prod up -d
docker compose --profile prod logs -f

# Testing
docker compose exec apptaller_dev yarn test
docker compose exec apptaller_dev yarn test:coverage

# Troubleshooting
docker compose ps
docker compose logs
docker stats
```

