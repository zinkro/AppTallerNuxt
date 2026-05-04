# Spec: sbo9-mock-fixtures

## Capability
Static fixture files and MSW/Vitest mock handlers for sbo9dataapi, enabling 100% offline test coverage.

## Requirements

### REQ-001 — Fixture Directory
All fixtures MUST live in `server/__tests__/fixtures/sbo9dataapi/`.

### REQ-002 — Happy Path Fixtures
- `serviceCall.success.json` — GET /sapServiceCall?callId=SC-001 response
- `adjuntos.success.json` — POST /adjuntos success response
- `notificacion.success.json` — POST /notificacion success response

### REQ-003 — Error Fixtures
- `serviceCall.404.json` — not found response
- `serviceCall.502.json` — gateway error response
- `serviceCall.timeout.json` — timeout simulation metadata (for MSW delay config)

### REQ-004 — ServiceCall fixture fields
`serviceCall.success.json` MUST include all fields defined in `ServiceCall` interface:
`callId`, `status`, `clientName`, `vehiclePlate`, `vehicleModel`, `technicianName`, `openDate`, `description`.

### REQ-005 — Mock Handler Registration
A `server/__tests__/mocks/sbo9Handlers.ts` file MUST export MSW/Vitest handlers for all 3 endpoints.

## Scenarios

```
SCENARIO: fixture matches ServiceCall interface
  GIVEN serviceCall.success.json is loaded
  WHEN parsed and typed as ServiceCall
  THEN no TypeScript errors

SCENARIO: all 3 endpoints covered
  GIVEN sbo9Handlers.ts is registered
  WHEN each endpoint is called in tests
  THEN mock responds without network access

SCENARIO: error fixture triggers retry in sbo9Client tests
  GIVEN serviceCall.502.json fixture is used
  WHEN sbo9Client.getServiceCall is called
  THEN retry logic activates
```

## Fixture Schema

### serviceCall.success.json
```json
{
  "callId": "SC-001",
  "status": "open",
  "clientName": "Juan Pérez",
  "vehiclePlate": "ABCD12",
  "vehicleModel": "Toyota Corolla 2020",
  "technicianName": "Carlos Rojas",
  "openDate": "2026-05-04T10:00:00Z",
  "description": "Cambio de parabrisas delantero"
}
```

### adjuntos.success.json
```json
{ "success": true, "adjuntoId": "adj-abc123" }
```

### notificacion.success.json
```json
{ "success": true }
```
