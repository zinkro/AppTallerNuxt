# Cross-Form Prefill — Specification (New)

## Purpose

Defines requirements for `useCrossFormPrefill` composable: auto-populates downstream forms with non-sensitive data from previously submitted forms.

## Requirements

### Requirement: PF1 — Prefill on Form Load

The composable MUST load prefill data from the backend on mount of any downstream form (CONTROL, ENTREGA, CIERRE).

#### Scenario: Customer name prefilled in CONTROL

- GIVEN User A submitted INGRESO with customer name "Juan Pérez"
- WHEN User A navigates to `/control`
- THEN the customer name field is pre-populated with "Juan Pérez"

#### Scenario: Vehicle data prefilled

- GIVEN User A submitted INGRESO with vehicle "Toyota Corolla" + plate "AB1234"
- WHEN User A navigates to `/control` or any downstream form
- THEN vehicle model and plate fields are pre-populated

#### Scenario: Prefill survives page refresh

- GIVEN prefill data was loaded from backend
- WHEN the user refreshes the downstream form page
- THEN prefill data is re-fetched from backend and re-applied (Redis-backed)

### Requirement: PF2 — User Overrides Allowed

Prefilled fields MUST remain editable. User changes MUST override the prefilled value and be saved as draft.

#### Scenario: User overrides prefilled name

- GIVEN customer name is prefilled as "Juan Pérez"
- WHEN the user clears it and types "Juan Carlos Pérez"
- THEN the field shows "Juan Carlos Pérez" AND the override is saved with the next auto-save

### Requirement: PF3 — Exclusions (No Sensitive Prefill)

Signatures, photos, and diagram captures MUST NOT be prefilled across forms. Each form MUST capture these fresh.

#### Scenario: Signature not prefilled

- GIVEN User A provided a signature in INGRESO
- WHEN User A opens CONTROL
- THEN the signature pad is empty (no prefill)

#### Scenario: Photo not prefilled

- GIVEN User A uploaded photos in INGRESO
- WHEN User A opens CONTROL
- THEN photo upload fields are empty (no prefill)

### Requirement: PF4 — Prefill Source Mapping

The composable MUST define which fields from INGRESO map to which fields in CONTROL, ENTREGA, and CIERRE. This mapping MUST be declared as a static config (not derived at runtime).

#### Scenario: Only mapped fields prefilled

- GIVEN the prefill mapping includes `customerName` but not `observations`
- WHEN CONTROL loads
- THEN `customerName` is prefilled AND `observations` is empty
