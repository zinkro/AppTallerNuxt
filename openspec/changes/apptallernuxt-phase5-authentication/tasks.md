# Tasks: Phase 5 Authentication & User Management

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 800–1000 |
| 400-line budget risk | **High** |
| Chained PRs recommended | **Yes** |
| Suggested split | 3 chained PRs (Foundation → Middleware → Pages + Integration) |
| Delivery strategy | auto-chain |

**Decision needed before apply**: No  
**Chained PRs recommended**: Yes  
**400-line budget risk**: High

---

## Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | JWT utilities + database schema + password hashing | PR1 Foundation & JWT | ~150 LOC; utilities testable in isolation |
| 2 | Auth middleware + RBAC + Pinia store + composables | PR2 Middleware & RBAC | ~280 LOC; depends on PR1 merged |
| 3 | Login/register pages + form integration + E2E | PR3 Pages & Integration | ~400 LOC; depends on PR2 merged |

Each PR is autonomous in scope, testable independently, and rollback-safe.

---

## Phase 1: Foundation & JWT (PR1)

### 1.1 Create Auth Type Definitions
- [ ] Create `/server/utils/auth/types.ts` — JWTPayload, User, Role enum, Permission enum, Session, RefreshTokenRecord
  - Types: JWTPayload (sub, email, role, iat, exp), User, Role ('technician' | 'supervisor' | 'admin'), RefreshTokenRecord
  - Tests: Type safety compilation (should have 0 TS errors)

### 1.2 Create JWT Token Manager
- [ ] Create `/server/utils/auth/jwtManager.ts` — signAccess(user), verifyAccessToken(token), verifyRefreshToken(token), rotateRefreshToken(user, oldToken)
  - Algorithms: HS256, 5-min access token TTL, 7-day refresh TTL
  - Tests: Token generation, expiry validation (token after exp fails verify), signature verification (wrong secret fails), refresh rotation (old token consumed)

### 1.3 Create Session & Token Revocation Manager
- [ ] Create `/server/utils/auth/sessionManager.ts` — revokeToken(token), isTokenRevoked(token), revokeUserSessions(userId)
  - Storage: in-memory Map for dev, SQLite `refresh_tokens` table for persistence
  - Tests: Token revocation tracked, isTokenRevoked returns true after revoke, concurrent requests don't race

### 1.4 Create Password Manager
- [ ] Create `/server/utils/auth/passwordManager.ts` — hashPassword(password), verifyPassword(password, hash)
  - Uses bcryptjs with 10 rounds
  - Tests: Hash non-deterministic (different salt each time), verify returns true for correct password, verify returns false for wrong password

### 1.5 Create User Repository
- [ ] Create `/server/utils/repositories/userRepository.ts` — findByEmail(email), createUser(email, passwordHash, name, role), getUserById(id), updateUserRole(id, role)
  - Interacts with SQLite `users` table
  - Tests: Create user stores in DB, findByEmail returns null for missing, createUser unique email constraint, updateUserRole changes persisted

### 1.6 Create Refresh Token Repository
- [ ] Create `/server/utils/repositories/tokenRepository.ts` — saveRefreshToken(userId, tokenHash, expiresAt), findRefreshToken(tokenHash), markTokenUsed(tokenHash), revokeAllForUser(userId)
  - Interacts with SQLite `refresh_tokens` table
  - Tests: Save/find work, markTokenUsed prevents reuse, revokeAllForUser clears all tokens for user

### 1.7 Create Database Migration SQL
- [ ] Create `/docker/migrations/001_create_users.sql` — users table (id, email, password_hash, name, role, created_at, updated_at) + indexes
- [ ] Create `/docker/migrations/002_create_refresh_tokens.sql` — refresh_tokens table (id, user_id, token_hash, expires_at, token_used_at, created_at) + indexes
  - Constraints: users(email) UNIQUE, users(role) CHECK, refresh_tokens(user_id) FK → users(id) ON DELETE CASCADE
  - Tests: Schema introspection verify tables exist, columns match expected types, indexes present

### 1.8 Update Database Init Script
- [ ] Update `/server/db/init.ts` — load and execute migration SQL files on startup
  - Tests: Startup runs migrations successfully, tables queryable after init

### 1.9 Unit Tests for PR1 Utilities
- [ ] Write `/server/utils/auth/__tests__/jwtManager.test.ts` — 20+ tests (token generation, expiry, signature, refresh rotation)
- [ ] Write `/server/utils/auth/__tests__/passwordManager.test.ts` — 10+ tests (hash/verify, bcrypt rounds)
- [ ] Write `/server/utils/repositories/__tests__/userRepository.test.ts` — 12+ tests (create, find, update)
- [ ] Write `/server/utils/repositories/__tests__/tokenRepository.test.ts` — 12+ tests (save, find, mark used, revoke all)
- [ ] Total: 54+ tests passing, 0 regressions from Phase 4's 933 tests

---

## Phase 2: Middleware & RBAC (PR2)

### 2.1 Create Auth Validation Middleware
- [ ] Create `/server/middleware/auth.ts` — validate JWT from httpOnly cookie, attach user context to event
  - Extracts token from `event.context.cookies['access_token']`
  - Calls `jwtManager.verifyAccessToken(token)` → sets `event.context.auth = { userId, email, role }`
  - Returns 401 `{ code: "TOKEN_EXPIRED" }` if expired, 401 `{ error: "Invalid token" }` if invalid signature
  - Tests: Valid token → context set, expired token → 401, missing token → 401, invalid signature → 401

### 2.2 Create RBAC Enforcement Middleware
- [ ] Create `/server/middleware/rbac.ts` — check user role against route requirements
  - Route matrix: technician (submit own forms only), supervisor (own + team), admin (all)
  - Returns 403 Forbidden for insufficient permissions
  - Skips auth routes (`/api/auth/*`, `/login`, `/register`)
  - Tests: Admin allowed all routes, supervisor allowed team routes, technician blocked from control/cierre, 403 returned for mismatched roles

### 2.3 Create RBAC Permission Logic
- [ ] Create `/server/utils/auth/rbacManager.ts` — canSubmitForm(user, formType), canViewDashboard(user), canAccessAdmin(user), canAccessUserManagement(user)
  - RBAC matrix enforced: technician (only own userId), supervisor (own + team), admin (all)
  - Tests: Each role permission checked, edge cases (deleted user, role change visible immediately)

### 2.4 Create Pinia Auth Store
- [ ] Create `/stores/auth.ts` — state (user, tokens, isLoading), actions (login, register, refresh, logout), computed (isAuthenticated, currentRole, isAdmin, isSupervisor, isTechnician)
  - State: user (ref to { id, email, role }), accessToken (ref), refreshToken (ref), isLoading (ref)
  - Actions: login(email, password) calls `/api/auth/login`, register(...) calls `/api/auth/register`, refresh() calls `/api/auth/refresh`, logout() calls `/api/auth/logout`
  - Computed: isAuthenticated (user !== null), currentRole (user.role), isAdmin/isSupervisor/isTechnician (boolean checks)
  - Auto-refresh: watcher triggers refresh 1 minute before token expiry
  - Tests: Login sets user, register auto-logs in, refresh updates tokens, logout clears user, auto-refresh timing correct

### 2.5 Create useAuth Composable
- [ ] Create `/composables/useAuth.ts` — wrapper around auth store with convenience methods
  - Methods: login(email, password), logout(), isAuthenticated(), currentRole(), isAdmin(), isSupervisor(), isTechnician(), canAccessForm(formType)
  - Tests: All role checks return correct booleans, login/logout transitions state, canAccessForm enforces RBAC

### 2.6 Create useAuthGuard Composable
- [ ] Create `/composables/useAuthGuard.ts` — route protection helpers (requireAuth, requireRole, requirePermission)
  - Methods: requireAuth() (throw 401 if not authenticated), requireRole(role) (throw 403 if role mismatch), requirePermission(permission) (throw 403 if denied)
  - Usage: in page setup or server middleware
  - Tests: Guards allow authenticated users, block unauthenticated, enforce roles

### 2.7 Unit Tests for PR2 Middleware & Store
- [ ] Write `/server/middleware/__tests__/auth.test.ts` — 12+ tests (token validation, context set, 401 responses)
- [ ] Write `/server/middleware/__tests__/rbac.test.ts` — 14+ tests (role enforcement, 403 responses, matrix checks)
- [ ] Write `/stores/__tests__/auth.test.ts` — 24+ tests (login flow, refresh, logout, role checks, auto-refresh)
- [ ] Write `/composables/__tests__/useAuth.test.ts` — 15+ tests (method calls, state transitions, role helpers)
- [ ] Write `/composables/__tests__/useAuthGuard.test.ts` — 10+ tests (guard conditions, throw vs pass)
- [ ] Total: 75+ new tests, 933 + 75 = 1008 cumulative

---

## Phase 3: Pages, Endpoints & Integration (PR3)

### 3.1 Create Login API Endpoint
- [ ] Create `/server/api/auth/login.post.ts` — accepts { email, password }, validates credentials, issues tokens
  - Calls userRepository.findByEmail(email), passwordManager.verifyPassword(password, hash)
  - Calls jwtManager.signAccess/signRefresh(user)
  - Sets httpOnly cookies: access_token (5min), refresh_token (7d) with Secure + SameSite=strict flags
  - Returns 200 { userId, role } on success, 401 { error: "Invalid credentials" } on mismatch, 400 on missing fields
  - Tests: Valid credentials → 200 + cookies, invalid password → 401, missing email/password → 400, nonexistent user → 401

### 3.2 Create Register API Endpoint
- [ ] Create `/server/api/auth/register.post.ts` — accepts { email, password, name }, creates user, auto-logs in
  - Validates: email unique (409 if duplicate), password strong (8+ chars, 1 uppercase, 1 number, 400 if weak)
  - Hashes password via passwordManager.hashPassword()
  - Calls userRepository.createUser(email, hash, name, 'technician')
  - Issues tokens (same flow as login), sets cookies, auto-login
  - Returns 200 { userId, role } on success, 409 { error: "Email already exists" }, 400 on validation failure
  - Tests: Valid input → user created + auto-login, duplicate email → 409, weak password → 400, strong password accepted

### 3.3 Create Token Refresh API Endpoint
- [ ] Create `/server/api/auth/refresh.post.ts` — accepts refresh_token from cookie, rotates tokens
  - Extracts refresh token from cookie, hashes it, looks up in tokenRepository
  - Verifies: not expired, not already used (token_used_at NULL)
  - If valid: marks old token used (atomic UPDATE), signs new access/refresh tokens, saves new token record, sets new cookies
  - If already used or expired: DELETE all refresh_tokens for user_id (replay attack detected), return 401 { code: "SESSION_EXPIRED" }
  - Returns 200 { accessToken in cookie } on success, 401 on fail
  - Tests: Valid refresh → new tokens issued, old tokens marked used, used refresh (replay) → 401 + all tokens revoked, expired refresh → 401

### 3.4 Create Logout API Endpoint
- [ ] Create `/server/api/auth/logout.post.ts` — revokes refresh token, clears cookies
  - Extracts refresh token, calls tokenRepository.revokeToken(tokenHash)
  - Clears both cookies (access_token, refresh_token) with maxAge=0
  - Returns 200 { success: true }
  - Tests: Token revoked, cookies cleared, user cannot refresh after logout

### 3.5 Create Get User Profile Endpoint
- [ ] Create `/server/api/users/[id].get.ts` — returns user profile (self or admin only)
  - Checks: event.context.auth.userId == id OR isAdmin; returns 403 if denied
  - Returns 200 { user: { id, email, name, role, created_at } }
  - Tests: User can fetch own profile, non-admin blocked from others' profiles, admin can fetch any

### 3.6 Create List Users Endpoint (Admin Only)
- [ ] Create `/server/api/users/index.get.ts` — list all users (admin only)
  - Checks: isAdmin; returns 403 if denied
  - Returns 200 { users: [ { id, email, name, role, created_at } ] }
  - Tests: Admin can list, non-admin blocked, all users returned

### 3.7 Create Update User Role Endpoint (Admin Only)
- [ ] Create `/server/api/users/[id]/role.put.ts` — update user role (admin only)
  - Input: { role: 'technician' | 'supervisor' | 'admin' }
  - Checks: isAdmin; returns 403 if denied, validates role enum, returns 400 if invalid
  - Calls userRepository.updateUserRole(id, role)
  - Returns 200 { user } on success
  - Tests: Admin can update role, non-admin blocked, invalid role → 400, role change persisted

### 3.8 Create Login Page
- [ ] Create `/pages/login.vue` — login form (email + password inputs, "Login" button, "Register?" link)
  - Form validation: email required, password required
  - Error handling: displays auth errors from API, network errors
  - Redirect: on success → /ingreso (dashboard), on unauthorized → stays on /login, pre-authenticated → redirect to /ingreso
  - Tests: Form submission triggers login, error display works, redirect on success, no loop on revisit

### 3.9 Create Register Page
- [ ] Create `/pages/register.vue` — registration form (email, password, name inputs, password strength indicator)
  - Form validation: email format, password strong (8+ chars, 1 upper, 1 number), name non-empty
  - Auto-login: after successful register, store JWT, redirect to /ingreso
  - Error handling: duplicate email → display "Email already in use", network errors, weak password hint
  - Tests: Valid input → user created + redirect, duplicate email error shown, weak password rejected, strong password accepted

### 3.10 Create Global Auth Route Guard Middleware
- [ ] Create `/middleware/auth.global.ts` — Nuxt route guard, redirects unauthenticated users to /login
  - Protected routes: /ingreso, /control, /entrega, /cierre, /dashboard, /admin/*, /profile, /users/*
  - Checks: useAuth().isAuthenticated, redirects if false
  - Tests: Unauthenticated redirected to /login, authenticated allowed, login/register accessible unauthenticated

### 3.11 Update useMultiUser Composable
- [ ] Update `/composables/useMultiUser.ts` — check NUXT_PUBLIC_ENABLE_AUTH flag, extract userId from auth context
  - Priority: 1) useAuth().user.id if NUXT_PUBLIC_ENABLE_AUTH=true, 2) query param fallback, 3) header fallback, 4) 'default-user'
  - Backward compatible: existing Phase 4 tests unchanged, fallback works if auth disabled
  - Tests: Auth enabled → JWT userId used, auth disabled → fallback works, consistent across all form composables

### 3.12 Update Phase 4 Form Composables
- [ ] Update `/composables/useIngreso.ts` — extract userId via useMultiUser, include in form submission payload
- [ ] Update `/composables/useControl.ts` — same
- [ ] Update `/composables/useEntrega.ts` — same
- [ ] Update `/composables/useCierre.ts` — same
  - All form submissions include { ...formData, userId } in request body
  - Tests: userId from JWT included in submission, 933 existing tests still pass

### 3.13 Update Dashboard Page
- [ ] Update `/pages/dashboard.vue` — add auth guard, role-based form filtering, logout button
  - Auth guard: requireAuth() at page setup, redirect to /login if not authenticated
  - Filtering: technician (own forms only), supervisor (own + team forms), admin (all forms)
  - UI: show user role badge, "Logout" button in header
  - Tests: Unauthenticated redirected, role-based filtering correct, logout button clears auth

### 3.14 Update Ingreso Page
- [ ] Update `/pages/ingreso.vue` — add auth guard, JWT authorization on submit
  - Auth guard: requireAuth() at page setup
  - Form submission: include JWT in Authorization header (Bearer token) or rely on cookie
  - Tests: Unauthenticated redirected to /login, authenticated can submit, userId from JWT included

### 3.15 E2E Tests — Full Workflows
- [ ] Write E2E test: "Login → Submit Ingreso Form → Logout"
  - 1. Visit /login unauthenticated → route guard redirects to /login
  - 2. Submit login form with valid credentials → receive tokens, redirect to /ingreso
  - 3. Submit ingreso form → includes userId from JWT, response success
  - 4. Click logout → tokens revoked, redirect to /login
  - 5. Try /ingreso → redirect to /login
- [ ] Write E2E test: "Register → Auto-Login → Submit Form"
  - 1. Visit /register
  - 2. Submit registration form → user created, auto-login, redirect to /ingreso
  - 3. Submit ingreso form → works with new userId
  - 4. Logout
- [ ] Write E2E test: "Token Refresh During Form Submission"
  - 1. Login
  - 2. Wait 4 minutes (access token expires in 5)
  - 3. Submit form → auto-refresh triggered, form succeeds with new token
- [ ] Write E2E test: "RBAC Enforcement — Technician Blocked from Control"
  - 1. Login as technician
  - 2. Try POST /api/sbo9/control → 403 response (or frontend guard)
  - 3. Try POST /api/sbo9/ingreso → 200 (allowed)
  - 4. Try /admin/users → 403 redirect (frontend)
- [ ] Write E2E test: "Supervisor Sees Team Forms"
  - 1. Login as supervisor
  - 2. Create/submit technician form (as admin setup)
  - 3. Supervisor dashboard → sees technician form in list
  - 4. Admin dashboard → sees all forms
- [ ] Total: 5 E2E workflows covering login, register, refresh, RBAC, role filtering

### 3.16 Update package.json
- [ ] Add dependencies: `jsonwebtoken`, `bcryptjs`, `@types/jsonwebtoken`, `@types/bcryptjs`
- [ ] Verify no version conflicts with existing deps

### 3.17 Update .env.example
- [ ] Add `NUXT_JWT_SECRET="your-secret-here"` (32+ chars)
- [ ] Add `NUXT_PUBLIC_ENABLE_AUTH="true"` (feature flag)
- [ ] Add `NUXT_JWT_EXPIRY_ACCESS="300"` (5 min in seconds)
- [ ] Add `NUXT_JWT_EXPIRY_REFRESH="604800"` (7 days in seconds)

### 3.18 Integration Tests for API Endpoints
- [ ] Write `/server/api/auth/__tests__/login.test.ts` — 8+ tests (valid/invalid credentials, missing fields, cookies set)
- [ ] Write `/server/api/auth/__tests__/register.test.ts` — 8+ tests (valid/duplicate/weak password, auto-login)
- [ ] Write `/server/api/auth/__tests__/refresh.test.ts` — 8+ tests (valid refresh, replay detection, all tokens revoked)
- [ ] Write `/server/api/auth/__tests__/logout.test.ts` — 4+ tests (token revoked, cookies cleared)
- [ ] Write `/server/api/users/__tests__/[id].get.test.ts` — 6+ tests (self profile, admin fetch any, non-admin blocked)
- [ ] Write `/server/api/users/__tests__/index.get.test.ts` — 4+ tests (admin sees all, non-admin blocked)
- [ ] Total: 38+ integration tests

### 3.19 Verify All Phase 4 Tests Pass
- [ ] Run full test suite: `npm run test:unit` → 933 + 54 + 75 + 38 + E2E = ~1100 tests passing
- [ ] No regressions on existing Phase 4 tests
- [ ] 0 TypeScript errors, 0 lint errors
- [ ] Coverage: auth layer ≥ 90%, form integration ≥ 85%

---

## Acceptance Criteria Summary

- ✅ All 19 task items completed (utilities, middleware, endpoints, pages, E2E)
- ✅ 933 + 170+ new tests passing (0 regressions)
- ✅ 0 TypeScript errors, 0 lint errors
- ✅ JWT login → access token → refresh rotation → logout cycle works end-to-end
- ✅ Tokens stored ONLY in httpOnly cookies (never localStorage)
- ✅ RBAC enforced on all protected API routes and Nuxt routes
- ✅ `NUXT_PUBLIC_ENABLE_AUTH=false` preserves Phase 4 backward compatibility
- ✅ Refresh token reuse attack triggers full session invalidation (401 + all tokens revoked)
- ✅ Admin can create users and assign roles; changes take effect immediately
- ✅ Dashboard filters forms by role (technician: own, supervisor: team, admin: all)
- ✅ Password hashing with bcryptjs (10 rounds)
- ✅ Token expiry enforced (5min access, 7d refresh)
- ✅ Refresh token one-time-use enforced (cannot reuse old token after rotation)

---

## Testing Strategy

| Layer | What | Tests | Approach |
|-------|------|-------|----------|
| Unit | JWT sign/verify, password hash/verify, role helpers | 54+ | Vitest, no DB |
| Unit | useAuth store, composables, state transitions | 75+ | Vitest + mocked fetch |
| Integration | Auth endpoints (login, register, refresh, logout) | 28+ | Vitest + test SQLite |
| Integration | User endpoints (get profile, list, update role) | 10+ | Vitest + test SQLite |
| Integration | RBAC middleware enforcement | 14+ | Vitest + test SQLite |
| E2E | Login → form → logout, register → auto-login, token refresh, RBAC | 5 workflows | Playwright browser |

**Total**: 54 + 75 + 28 + 10 + 14 + E2E = ~180+ new tests + 5 E2E workflows = ~1100 total

---

## Dependencies Between PRs

```
PR1 (Foundation & JWT)
  ↓ (PR1 merged)
PR2 (Middleware & RBAC)
  ↓ (PR2 merged)
PR3 (Pages & Integration & E2E)
```

Each PR is **independent in scope** but **dependent on previous merge**:
- PR1 is standalone (no external dependencies within Phase 5)
- PR2 requires PR1 merged to use JWT types + utilities
- PR3 requires PR2 merged to use auth middleware + store

No forward dependencies (later PRs don't affect earlier ones), safe for serial rollout.

---

## Implementation Notes

**TDD Approach**: Write RED tests first → implement code → verify GREEN → refactor clean
- Each file: outline test file, write failing tests, implement code to pass tests, verify no regressions

**Feature Flag**: Wrap all auth enforcement in `if (import.meta.env.NUXT_PUBLIC_ENABLE_AUTH === 'true')` blocks for Phase 4 backward compat

**Database**: Migrations are additive (users + refresh_tokens tables new, no existing table changes)

**Secrets**: JWT secret must be 32+ chars, injected via `NUXT_JWT_SECRET` env var; fail-fast if missing in production

**Cookies**: Set `secure: true` only in production, `httpOnly: true` + `sameSite: 'strict'` always

**Rollback**: Set `NUXT_PUBLIC_ENABLE_AUTH=false` → all auth disabled, Phase 4 fallback active, zero-regret

---
