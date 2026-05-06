# Auth Integration Specification

## Purpose

Define how Phase 4 form workflows are updated to use real JWT userId instead of the `'default-user'` fallback.

## Requirements

### Requirement: Feature Flag Backward Compatibility

The system MUST support `NUXT_PUBLIC_ENABLE_AUTH` flag. When `false`, all form composables MUST fall back to `'default-user'`. When `true`, they MUST read `userId` from the authenticated JWT.

#### Scenario: Auth disabled (backward compat)

- GIVEN `NUXT_PUBLIC_ENABLE_AUTH=false`
- WHEN any Phase 4 form is submitted
- THEN `userId` is `'default-user'` and no auth validation occurs

#### Scenario: Auth enabled

- GIVEN `NUXT_PUBLIC_ENABLE_AUTH=true` and a logged-in user with `userId: "U1"`
- WHEN they submit a Phase 4 form
- THEN the form payload includes `userId: "U1"` from the JWT context

---

### Requirement: UserId Propagation to Form Composables

All four Phase 4 composables (`useIngreso`, `useControl`, `useEntrega`, `useCierre`) MUST read `userId` from `useAuth().userId` when auth is enabled. The fallback MUST be `'default-user'`.

#### Scenario: useIngreso draft with real userId

- GIVEN auth is enabled and user `U1` is logged in
- WHEN `useIngreso` calls `draft.post`
- THEN the request body includes `userId: "U1"`

#### Scenario: Unauthenticated request blocked

- GIVEN auth is enabled and no valid cookie is present
- WHEN a form composable attempts to POST
- THEN the server middleware responds 401 before the handler runs

---

### Requirement: Dashboard Role Filtering via useMultiUser

The `useMultiUser` composable MUST check `NUXT_PUBLIC_ENABLE_AUTH`. When enabled, it MUST derive the current userId from JWT and apply role-based filtering. When disabled, it MUST return all forms as before.

#### Scenario: Auth enabled — technician filter

- GIVEN auth enabled and technician `U1` logged in
- WHEN the dashboard calls `useMultiUser`
- THEN it returns only forms owned by `U1`

#### Scenario: Auth disabled — no filter

- GIVEN `NUXT_PUBLIC_ENABLE_AUTH=false`
- WHEN the dashboard calls `useMultiUser`
- THEN it returns all forms without user filtering (Phase 4 behavior preserved)
