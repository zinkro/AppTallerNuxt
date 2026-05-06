# Phase 5 Authentication & User Management — Specifications

**Change ID**: apptallernuxt-phase5-authentication  
**Date**: 2026-05-05  
**Status**: Ready for Design

## Overview

This document is the master spec index for Phase 5. Detailed per-capability specs live in `specs/{domain}/spec.md`.

## Capability Specs

| Domain | Type | File | Requirements | Scenarios |
|--------|------|------|-------------|-----------|
| `jwt-auth` | New | [specs/jwt-auth/spec.md](specs/jwt-auth/spec.md) | 4 | 11 |
| `user-provisioning` | New | [specs/user-provisioning/spec.md](specs/user-provisioning/spec.md) | 3 | 7 |
| `rbac` | New | [specs/rbac/spec.md](specs/rbac/spec.md) | 4 | 10 |
| `session-management` | New | [specs/session-management/spec.md](specs/session-management/spec.md) | 4 | 9 |
| `auth-integration` | New | [specs/auth-integration/spec.md](specs/auth-integration/spec.md) | 3 | 7 |
| `login-ux` | New | [specs/login-ux/spec.md](specs/login-ux/spec.md) | 4 | 7 |
| `multi-user-support` | Delta (Modified) | [specs/multi-user-support/spec.md](specs/multi-user-support/spec.md) | 1 Modified | 3 |

**Total: 23 requirements, 54 scenarios**

---

## End-to-End Test Workflows

### Workflow 1: Happy Path Login → Form → Logout

1. GIVEN unauthenticated user visits `/ingreso`
2. WHEN route guard triggers
3. THEN redirect to `/login`
4. WHEN user submits valid credentials
5. THEN receives `access_token` + `refresh_token` httpOnly cookies
6. WHEN user navigates to `/ingreso`
7. THEN route guard allows access (valid JWT)
8. WHEN user submits the ingreso form
9. THEN `userId` from JWT is included in the payload
10. THEN RBAC middleware allows (technician submitting own form)
11. WHEN user clicks "Logout"
12. THEN cookies cleared, redirect to `/login`

**Pass criteria**: Full round-trip with real JWT userId stored in DB, no `'default-user'` fallback.

---

### Workflow 2: Expired Access Token + Automatic Refresh

1. GIVEN user logs in successfully
2. AND access token has 5-minute TTL
3. WHEN 5+ minutes pass and user makes request to `/api/sbo9/dashboard`
4. THEN auth middleware returns 401 `{ code: "TOKEN_EXPIRED" }`
5. WHEN client sends valid refresh token to `/api/auth/refresh`
6. THEN server issues new `access_token` + `refresh_token` and invalidates old refresh
7. WHEN client retries original request with new access token
8. THEN request succeeds (200)

**Pass criteria**: Zero user-visible interruption; old refresh token is consumed and cannot be reused.

---

### Workflow 3: RBAC Enforcement

1. GIVEN technician User A is logged in
2. WHEN they navigate to `/admin/users`
3. THEN frontend route guard renders 403 view
4. WHEN they POST `/api/sbo9/ingreso/submit` with `userId: "UserB"`
5. THEN RBAC middleware responds 403 `{ error: "Cannot submit form as another user" }`
6. WHEN they POST with their own `userId`
7. THEN submission is accepted

**Pass criteria**: No cross-user form submission; admin-only routes inaccessible to technicians.

---

### Workflow 4: Multi-User Dashboard Isolation

1. GIVEN technician User A and supervisor User B are both logged in (separate sessions)
2. WHEN User A visits `/dashboard`
3. THEN `useMultiUser` returns ONLY forms with `userId === A`
4. WHEN User B visits `/dashboard`
5. THEN `useMultiUser` returns all technician forms + User B's own forms
6. GIVEN admin User C visits `/dashboard`
7. THEN all forms across all users are visible

**Pass criteria**: Role-based visibility enforced at query level, not just UI filtering.

---

## Dependencies

| Dependency | Status | Note |
|------------|--------|------|
| Phase 4 frontend (933 tests) | ✅ Complete | userId context hooks exist; fallback active |
| Phase 3 backend (form endpoints) | ✅ Complete | `/api/sbo9/*` routes ready for RBAC middleware |
| Nuxt 4.4 | ✅ Available | Route middleware + server middleware supported |
| `jsonwebtoken` npm package | 🔲 To add | JWT sign/verify |
| `bcryptjs` npm package | 🔲 To add | Password hashing |
| SQL user table (sbo-aux) | 🔲 To design | Schema to be defined in design phase |

---

## Non-Goals (Phase 5)

- WebAuthn / Passkeys — deferred to Phase 5.B
- OAuth2 / SAML / SSO / social login — out of scope
- MFA / 2FA — deferred to Phase 5.B
- Audit trail / activity log — out of scope
- Password reset via email — out of scope
- Fine-grained per-form permission overrides — flat RBAC is sufficient
- Per-session device tracking — out of scope

---

## Acceptance Criteria Summary

- [ ] 933 + ~100 new tests passing, 0 regressions
- [ ] JWT login → refresh rotation → logout cycle works end-to-end
- [ ] Tokens stored ONLY in httpOnly cookies (never localStorage)
- [ ] RBAC enforced on all protected API routes and Nuxt routes
- [ ] `NUXT_PUBLIC_ENABLE_AUTH=false` preserves Phase 4 backward compatibility
- [ ] Refresh token reuse attack triggers full session invalidation
- [ ] Admin can create users and assign roles; changes take effect immediately
- [ ] Dashboard filters forms by role (technician: own, supervisor: team, admin: all)
