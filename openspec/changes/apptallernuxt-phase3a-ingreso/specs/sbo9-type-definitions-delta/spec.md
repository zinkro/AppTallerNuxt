# Spec Delta: sbo9-type-definitions (Phase 3.A)

## Parent Spec
`openspec/changes/apptallernuxt-phase3-b1-integration/specs/sbo9-type-definitions/spec.md`

## Delta: Extend ServiceCall (REQ-001 update)

### Problem
`ServiceCall` has 8 fields. INGRESO Step 1 requires 13 fields.  
5 fields are missing and cannot be mapped from the B1 response.

### Change

Add 5 optional fields to `ServiceCall` interface:

```typescript
interface ServiceCall {
  // --- existing fields (unchanged) ---
  callId: string
  status: 'open' | 'closed' | 'in-progress'
  clientName: string
  vehiclePlate: string
  vehicleModel: string
  technicianName: string
  openDate: string       // ISO 8601
  description: string

  // --- NEW fields (Phase 3.A) ---
  itemCode?: string       // B1 item code for the vehicle
  serialNumber?: string   // Vehicle chassis/serial number
  color?: string          // Vehicle color
  year?: string           // Vehicle year (as string, e.g. "2021")
  vin?: string            // Vehicle identification number
  clientRut?: string      // Client RUT — maps to cardCode in INGRESO store
  mileage?: string        // Vehicle mileage — maps to km in INGRESO store
}
```

### Rules
- All new fields MUST be optional (`?`) — backward compatible with Phase 3.0 fixtures
- `clientRut` and `mileage` added here as optional to complete the full Step 1 mapping
- No runtime code — type-only change
- Existing Phase 3.0 fixtures MUST remain valid (optional fields missing = OK)

### Field Name Verification
Before implementing, verify these field names against actual sbo9dataapi response fixture at:  
`server/__tests__/fixtures/sbo9dataapi/`

If sbo9dataapi uses different property names, update the mapping in `draft.get.ts` (not the interface).  
The interface uses the app-domain names; mapping happens at the API layer.

---

## Scenarios

```
SCENARIO: Extended ServiceCall compiles
  GIVEN import { ServiceCall } from '~/server/utils/types/sbo9'
  WHEN using optional field serviceCall.itemCode
  THEN TypeScript resolves without error

SCENARIO: Old ServiceCall fixtures still valid
  GIVEN a fixture object with only original 8 fields
  WHEN assigned to ServiceCall type
  THEN TypeScript accepts it (optional fields are absent, not errors)

SCENARIO: Full 13-field Step 1 mapping
  GIVEN ServiceCall with all new fields populated
  WHEN draft.get.ts maps to INGRESO Step 1 shape
  THEN all 13 form fields are populated without runtime error
```
