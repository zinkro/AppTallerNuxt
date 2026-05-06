# Delta for multi-user-support

## MODIFIED Requirements

### Requirement: UserId Resolution

The system MUST resolve the current user's identifier for all form operations. When `NUXT_PUBLIC_ENABLE_AUTH=true`, the userId MUST be extracted from the validated JWT payload. When `NUXT_PUBLIC_ENABLE_AUTH=false`, the system MUST fall back to `'default-user'`.

(Previously: userId always resolved to `'default-user'` as a hardcoded fallback — no identity layer existed)

#### Scenario: Auth enabled — userId from JWT

- GIVEN `NUXT_PUBLIC_ENABLE_AUTH=true` and user `U1` authenticated
- WHEN any Phase 4 form composable resolves userId
- THEN it returns `U1` from `useAuth().userId`

#### Scenario: Auth disabled — fallback userId

- GIVEN `NUXT_PUBLIC_ENABLE_AUTH=false`
- WHEN any Phase 4 form composable resolves userId
- THEN it returns `'default-user'`
- AND form submission succeeds as before (0 regressions)

#### Scenario: Auth enabled but user not authenticated

- GIVEN `NUXT_PUBLIC_ENABLE_AUTH=true` and no valid JWT present
- WHEN a form composable attempts to resolve userId
- THEN the route guard redirects to `/login` before the composable runs
