# Documentación - AppTallerNuxt

Documentación del proyecto de migración de appTallerV2 a Nuxt 4.4 + Vuetify 4 + Docker.

## Estructura

### `/planning/`
Documentos de planificación y arquitectura (creados antes de implementación):
- `PLAN_MIGRACION_APPTALLER_NUXT4.md` - Plan de 6 fases de migración
- `ARQUITECTURA.md` - Decisiones arquitectónicas (Nuxt 4.4, Vuetify 4, proxy middleware, Docker)

### `/specs/`
Especificaciones por fase (generadas por `sdd-spec`):
- Fase 1: SETUP (Docker, Nginx, Nuxt scaffolding, proxy middleware)
- Fase 2: FORMULARIOS (Ingreso, Control, Entrega)
- Fase 3: API PROXY (Caching, rate limiting, audit logging)
- Fase 4: PDF (Exportación a PDF con logo/firma)
- Fase 5: TESTING (E2E, unit, integration, Lighthouse)
- Fase 6: DEPLOY (Blue-green deployment, cutover)

### `/design/`
Diseño técnico y arquitectura (generado por `sdd-design`):
- Diagramas arquitectónicos
- Data flow
- Container layout
- Docker multi-stage strategy
- Nginx reverse proxy configuration

### `/tasks/`
Desglose de tareas por fase (generado por `sdd-tasks`):
- Task checklists
- Implementation order
- Risk mitigations
- Rollback procedures

---

**Estado**: 📋 PLANIFICACIÓN  
**Próximo paso**: Ejecutar `sdd-init` → `sdd-propose` → `sdd-spec` (Fase 1)
