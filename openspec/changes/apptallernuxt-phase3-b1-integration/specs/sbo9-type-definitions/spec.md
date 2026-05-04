# Spec: sbo9-type-definitions

## Capability
Shared TypeScript interfaces for all B1 integration components.

## Requirements

### REQ-001 — ServiceCall Interface
```typescript
interface ServiceCall {
  callId: string
  status: 'open' | 'closed' | 'in-progress'
  clientName: string
  vehiclePlate: string
  vehicleModel: string
  technicianName: string
  openDate: string // ISO 8601
  description: string
}
```

### REQ-002 — FormSubmissionRequest Interface
```typescript
interface FormSubmissionRequest {
  form: 'ingreso' | 'control' | 'entrega' | 'cierre'
  callId: string
  userId: string
  data: Record<string, unknown>
  attachments?: File[]
}
```

### REQ-003 — SBO9APIError Interface
```typescript
interface SBO9APIError extends Error {
  code: 'NOT_FOUND' | 'RETRY_EXHAUSTED' | 'AUTH_ERROR' | 'UNKNOWN'
  status?: number
  endpoint?: string
}
```

### REQ-004 — File Location
MUST be `types/sbo9.ts`. Exported as named exports (not default).

### REQ-005 — No Runtime Code
This file MUST contain ONLY type/interface declarations. No classes, no constants, no logic.

## Scenarios

```
SCENARIO: ServiceCall is importable from types/sbo9.ts
  GIVEN import { ServiceCall } from '~/types/sbo9'
  WHEN used as a type annotation
  THEN TypeScript resolves without error

SCENARIO: SBO9APIError extends Error
  GIVEN an SBO9APIError is thrown
  WHEN caught as Error
  THEN instanceof Error is true

SCENARIO: FormSubmissionRequest form field is discriminated
  GIVEN form: 'ingreso'
  WHEN TypeScript checks the type
  THEN only valid form values are accepted
```
