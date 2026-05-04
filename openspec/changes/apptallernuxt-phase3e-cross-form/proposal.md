# Proposal: Phase 3.E — Cross-Form Integration

## Intent

Los formularios INGRESO, CONTROL, ENTREGA y CIERRE operan como islas aisladas: no hay secuenciación, no hay aislamiento por usuario, y cada form re-solicita datos que ya existen en forms previos. Esta fase resuelve los tres problemas en una sola entrega coherente.

## Scope

### In Scope
- Multi-user draft isolation vía `userId` extraído del request (query/body/header)
- Form sequencing: validación de orden antes de cada submit (INGRESO → CONTROL → ENTREGA → CIERRE)
- Cross-form prefill: INGRESO publica datos; CONTROL/ENTREGA los consumen desde Redis
- Dashboard endpoint Redis-only: GET `/api/sbo9/dashboard?userId=` con pipeline de lecturas
- Helper `extractUserId(event)` con fallback `'default-user'` (backward compat)
- Actualización mecánica de los 12 endpoints existentes (GET + POST × 4 forms + dashboard)
- 35+ tests nuevos cubriendo todas las rutas y edge cases

### Out of Scope
- Autenticación real (JWT, session) — `userId` sigue siendo parámetro de cliente
- Endpoint `listServiceCalls` en sbo9dataapi — no existe, no se agrega
- UI dashboard (solo el endpoint backend)
- Notificaciones push / webhooks entre forms

## Capabilities

### New Capabilities
- `user-context`: Extracción de `userId` desde request (query, body, header, fallback)
- `form-sequencer`: Validación de orden de submit por form + usuario + callId
- `cross-form-prefill`: Guardar y leer datos entre forms vía Redis (customer, vehicle, address)
- `phase3e-dashboard`: Endpoint Redis-only que agrega estado de todos los forms por usuario

### Modified Capabilities
- `phase-2a-ingreso`: userId extraction + sequencing + prefill save on submit
- `phase-2b-control`: userId extraction + sequencing + prefill load on GET
- `phase-2c-entrega`: userId extraction + sequencing + prefill load on GET
- `phase-2d-cierre`: userId extraction + sequencing only

## Approach

Tres capas de utilidades nuevas en `server/utils/`, más un helper en `server/utils/helpers/`. Los 12 endpoints se actualizan mecánicamente (3-5 líneas por archivo). Redis es la única fuente de verdad para estado de formularios: drafts ya existen, se agregan flags `submitted:` y prefill `prefill:`.

El dashboard usa `redis.pipeline()` para obtener todos los estados en un solo round-trip, evitando N+1 de llamadas.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `server/utils/helpers/userContext.ts` | New | `extractUserId(event)` — 4 extraction paths |
| `server/utils/formSequencer.ts` | New | `canSubmitForm()` + Redis flags `submitted:` TTL 30d |
| `server/utils/crossFormPrefill.ts` | New | `savePrefillData()` + `loadPrefillData()` TTL 7d |
| `server/api/sbo9/dashboard.get.ts` | New | Aggregated view con Redis pipeline |
| `server/api/sbo9/{form}/draft.get.ts` × 4 | Modified | userId extraction → dynamic Redis key |
| `server/api/sbo9/{form}/submit.post.ts` × 4 | Modified | userId + sequencing + flags + prefill |
| `tests/server/utils/` × 3 | New | 20 tests (userContext: 4, sequencer: 10, prefill: 6) |
| `tests/server/api/sbo9/dashboard.test.ts` | New | 10 tests (single/multi call, edge cases) |
| `tests/server/api/sbo9/{form}/` × 4 | Modified | ~5 tests nuevos por form (userId + sequence) |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Redis key scan (`SCAN draft:*:userId:*`) lento con muchos registros | Low | Limitar a 200 resultados; documentar en spec |
| Break en endpoints existentes si userId no se pasa | Low | Fallback `'default-user'` garantiza backward compat |
| TTL mismatch (draft 7d vs submitted 30d vs prefill 7d) | Low | Definir constantes centralizadas en `formSequencer.ts` |
| Tests de CONTROL/ENTREGA/CIERRE desde 0 (0 tests actuales) | Med | Crear fixtures reutilizables; INGRESO ya sirve de modelo |

## Rollback Plan

1. Revertir los 12 endpoints a sus versiones anteriores (git revert del PR)
2. Los keys Redis nuevos (`submitted:`, `prefill:`) no afectan los `draft:` existentes
3. El endpoint `/dashboard` es nuevo — su remoción no rompe ningún cliente existente
4. Los 4 archivos de utilidades son independientes — pueden eliminarse sin afectar el resto

## Dependencies

- Phase 3 completada (redisClient operativo, 4 endpoints draft/submit funcionando)
- `sbo9Client` sin cambios necesarios (confirmado en exploración)

## Success Criteria

- [ ] Draft isolation: usuario A no ve drafts de usuario B
- [ ] Sequencing: submit de CONTROL sin INGRESO previo retorna 422 `form_sequence_violation`
- [ ] Prefill: GET de CONTROL incluye `customer`/`vehicle` de INGRESO cuando existe
- [ ] Dashboard: respuesta correcta con estados `submitted`/`draft`/`pending` por callId
- [ ] 35+ tests nuevos pasando (sin regressions en los 113 existentes)
- [ ] Backward compat: requests sin `userId` usan `'default-user'` y funcionan igual
