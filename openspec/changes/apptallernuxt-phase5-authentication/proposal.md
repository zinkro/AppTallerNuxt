# Proposal: Phase 5 Authentication & User Management — JWT + RBAC + User Provisioning

## Intent

Add an authentication layer to AppTallerNuxt, enabling a real multi-user system with role-based access control. Currently all form submissions fall back to `'default-user'` because no identity layer exists. Phase 5 replaces that fallback with JWT-authenticated user context, enforces role permissions on form endpoints and frontend routes, and provisions users with typed roles (technician, supervisor, admin).

## Scope

### In Scope
- Auth endpoints: `/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`, `/api/auth/logout`
- User endpoints: `/api/users/{id}`, `/api/users/{id}/profile`, `/api/users/{id}/roles`
- JWT strategy: short-lived access token (15m) + long-lived refresh token (7d), httpOnly cookies, refresh rotation
- RBAC middleware: enforce role checks on form endpoints and Nuxt server routes
- User store: SQL table (SBO-AUX or dedicated SQLite/Postgres) for user persistence
- `useAuth` composable: login/logout/refresh token state in Pinia
- Login page (`/login`) + route guard middleware for authenticated pages
- Role-based form visibility: technician sees own forms, admin sees all
- Phase 4 integration: replace `'default-user'` fallback with JWT userId across all 4 form workflows
- Tests: ~100 new tests (auth unit, RBAC middleware, session, E2E login→form→logout)
- Feature flag: `NUXT_PUBLIC_ENABLE_AUTH` (false → fallback to `'default-user'` for backward compat)

### Out of Scope
- MFA / 2FA (deferred to Phase 5.B)
- OAuth / SSO / social login
- Audit trail / activity log
- Password reset via email
- Fine-grained per-form permission overrides (flat RBAC is sufficient now)

## Capabilities

### New Capabilities
- `jwt-auth`: JWT token generation, validation, refresh rotation, logout revocation
- `user-provisioning`: user create/read/update, role assignment, profile management
- `rbac`: role enforcement middleware on backend endpoints and frontend routes
- `session-management`: httpOnly cookie storage, refresh token rotation, secure logout
- `auth-integration`: replace `'default-user'` with real JWT userId in all Phase 4 form workflows

### Modified Capabilities
- `multi-user-support`: existing Phase 4 spec (userId in forms) — now backed by real JWT identity instead of fallback string

## Approach

1. **Backend first** — auth endpoints + JWT middleware + RBAC middleware + user repository (SQL)
2. **Frontend second** — `useAuth` Pinia store, `useAuth` composable, login page, route guard middleware
3. **Integration** — update Phase 4 form composables to read userId from JWT context (not fallback)
4. **Tests** — auth flow unit tests, RBAC middleware tests, E2E: login → submit form → logout
5. **Feature flag** — wrap all auth enforcement behind `NUXT_PUBLIC_ENABLE_AUTH` for zero-regression rollout

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `server/api/auth/` | New | login, register, refresh, logout handlers |
| `server/api/users/` | New | user CRUD + role assignment endpoints |
| `server/middleware/auth.ts` | New | JWT validation middleware for protected routes |
| `server/middleware/rbac.ts` | New | Role enforcement middleware |
| `server/utils/jwt.ts` | New | Token sign/verify/rotate helpers |
| `server/utils/userRepository.ts` | New | User persistence (SQL) |
| `stores/auth.ts` | New | Pinia auth store (token state, user, role) |
| `composables/useAuth.ts` | New | Login/logout/refresh composable |
| `middleware/auth.global.ts` | New | Nuxt route guard (redirect to /login if unauthenticated) |
| `pages/login.vue` | New | Login page |
| `pages/users/` | New | User profile + role management pages |
| `composables/useIngreso.ts` | Modified | Replace `'default-user'` with `useAuth().userId` |
| `composables/useControl.ts` | Modified | Same |
| `composables/useEntrega.ts` | Modified | Same |
| `composables/useCierre.ts` | Modified | Same |
| `package.json` | Modified | Add `jsonwebtoken`, `bcryptjs` deps |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| JWT secret management in dev vs prod | Medium | `NUXT_JWT_SECRET` env var; fail-fast if missing in prod |
| Cookie SameSite/Secure flags break local HTTP dev | Medium | `secure: false` in dev mode, `secure: true` in prod |
| Refresh token rotation race condition | Low | Atomic DB update + one-time-use token check |
| 933 test regressions from userId fallback removal | Medium | Feature flag keeps fallback active; tests updated incrementally |
| SQL schema migration in Docker compose | Low | Isolated `sbo-aux` service; migration script in container entrypoint |

## Rollback Plan

- **Feature flag**: set `NUXT_PUBLIC_ENABLE_AUTH=false` → all form endpoints use `'default-user'` fallback, auth routes return 501
- All Phase 4 composables guard: `const userId = useAuth().userId ?? 'default-user'`
- No database schema changes to existing SBO-AUX tables (users table is additive)
- Revert: remove `server/api/auth/`, `server/api/users/`, and auth middleware; re-enable fallback

## Dependencies

- Phase 4 frontend ✅ Complete (933 tests, 0 regressions, userId context ready)
- Phase 3 backend ✅ Complete (form endpoints, rate limiting, B1 integration)
- Nuxt 4.4 ✅ Available
- `jsonwebtoken` — add to deps
- `bcryptjs` — add to deps
- Custom auth middleware (no `@nuxt/auth` — too heavy, wrong abstraction level)

## Success Criteria

- [ ] 933 + ~100 tests passing (0 regressions on existing suite)
- [ ] 0 TypeScript errors, 0 lint errors
- [ ] JWT login → access token → refresh → logout cycle working end-to-end
- [ ] Users can register, login, and be assigned roles (technician / supervisor / admin)
- [ ] RBAC enforced: technician sees only own forms; supervisor sees team; admin sees all
- [ ] Phase 4 form submissions use real JWT userId (not `'default-user'`)
- [ ] Token stored in httpOnly cookie (not localStorage)
- [ ] Refresh token rotation prevents token reuse
- [ ] `NUXT_PUBLIC_ENABLE_AUTH=false` preserves full Phase 4 backward compatibility
- [ ] E2E workflow: login → form submission → logout passes Playwright test
