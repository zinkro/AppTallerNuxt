# Design: Phase 5 Authentication & User Management

## Technical Approach

Custom JWT middleware layer (no `@nuxt/auth`) with HS256 access tokens (5 min) + one-time-use refresh tokens (7 days) stored in httpOnly cookies. RBAC enforced via server middleware per-route. `useAuth()` composable wraps Pinia auth store with auto-refresh 30s before expiry. Feature flag `NUXT_PUBLIC_ENABLE_AUTH` keeps full Phase 4 backward compatibility.

---

## Auth Flows

### Login Flow

```mermaid
sequenceDiagram
    Client->>POST /api/auth/login: { email, password }
    Server->>DB: SELECT user WHERE email
    Server->>Server: bcrypt.compare(password, hash)
    Server->>Server: sign accessToken (5min) + refreshToken (7d)
    Server->>DB: INSERT refresh_tokens(user_id, token_hash, expires_at)
    Server-->>Client: 200 + Set-Cookie: access_token, refresh_token (httpOnly)
```

### Request Flow (Protected Endpoint)

```mermaid
sequenceDiagram
    Client->>Server: GET /api/sbo9/* + access_token cookie
    Server->>auth.ts middleware: verify JWT
    alt valid
        auth.ts->>rbac.ts middleware: check role vs route
        alt allowed
            rbac.ts->>Handler: { userId, role } in event.context.auth
            Handler-->>Client: 200 response
        else denied
            rbac.ts-->>Client: 403 Forbidden
        end
    else expired
        auth.ts-->>Client: 401 { code: "TOKEN_EXPIRED" }
    else invalid
        auth.ts-->>Client: 401 { error: "Invalid token" }
    end
```

### Refresh Flow

```mermaid
sequenceDiagram
    Client->>POST /api/auth/refresh: refresh_token cookie
    Server->>DB: SELECT refresh_tokens WHERE token_hash = hash(cookie)
    alt valid & unused
        Server->>DB: UPDATE token_used_at = NOW()
        Server->>Server: sign new accessToken + refreshToken
        Server->>DB: INSERT new refresh token row
        Server-->>Client: 200 + Set-Cookie (new pair)
    else already used
        Server->>DB: DELETE all tokens for user_id (replay attack)
        Server-->>Client: 401 { code: "SESSION_EXPIRED" }
    else expired
        Server-->>Client: 401 { code: "SESSION_EXPIRED" }
    end
```

### Logout Flow

```mermaid
sequenceDiagram
    Client->>POST /api/auth/logout: refresh_token cookie
    Server->>DB: DELETE refresh_tokens WHERE token_hash = hash(cookie)
    Server-->>Client: 200 + Set-Cookie: access_token=""; refresh_token="" (maxAge=0)
```

---

## Database Schema

```sql
-- Migration: 001_create_users.sql
CREATE TABLE users (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  email       TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name        TEXT NOT NULL,
  role        TEXT NOT NULL CHECK(role IN ('technician', 'supervisor', 'admin')),
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);

-- Migration: 002_create_refresh_tokens.sql
CREATE TABLE refresh_tokens (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  DATETIME NOT NULL,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  token_used_at DATETIME NULL   -- non-null = already rotated (replay detection)
);

CREATE INDEX idx_refresh_tokens_user_expires ON refresh_tokens(user_id, expires_at);
```

---

## JWT Structure

```typescript
// Payload
interface JWTPayload {
  sub: string   // userId
  email: string
  role: 'technician' | 'supervisor' | 'admin'
  iat: number
  exp: number
}

// Signing (server/utils/jwt.ts)
import jwt from 'jsonwebtoken'
const secret = process.env.NUXT_JWT_SECRET!

export const signAccess = (payload: Omit<JWTPayload, 'iat' | 'exp'>) =>
  jwt.sign(payload, secret, { algorithm: 'HS256', expiresIn: 300 })   // 5 min

export const signRefresh = (sub: string) =>
  jwt.sign({ sub }, secret, { algorithm: 'HS256', expiresIn: 604800 }) // 7 days

export const verifyToken = (token: string) =>
  jwt.verify(token, secret) as JWTPayload
```

Cookie config:
```typescript
setCookie(event, 'access_token', token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 300,
  path: '/',
})
```

---

## RBAC Matrix

| Form / Endpoint         | technician       | supervisor           | admin    |
|------------------------|------------------|----------------------|----------|
| POST /api/sbo9/ingreso | Own userId only  | Own userId only      | Any userId |
| POST /api/sbo9/control | ❌ 403           | Own + team           | Any      |
| POST /api/sbo9/entrega | Own userId only  | Own + team           | Any      |
| POST /api/sbo9/cierre  | ❌ 403           | Own + team           | Any      |
| GET /api/sbo9/* (list) | Own forms only   | Team forms           | All forms |
| GET /api/users         | ❌ 403           | ❌ 403               | ✅ 200   |
| POST /api/users        | ❌ 403           | ❌ 403               | ✅ 200   |
| Dashboard              | Own forms        | Team forms           | All forms |
| /admin/* pages         | ❌ redirect 403  | ❌ redirect 403      | ✅       |

---

## Architecture Decisions

| Decision | Choice | Alternatives | Rationale |
|----------|--------|--------------|-----------|
| ADR-1: Token storage | httpOnly cookie | localStorage | Immune to XSS; automatic on every request |
| ADR-2: Auth library | Custom (`jsonwebtoken` + `bcryptjs`) | `@nuxt/auth`, `lucia` | Simpler; exact control over JWT payload + RBAC; no abstraction overhead |
| ADR-3: Token strategy | Access (5min) + Refresh (7d) one-time-use | Session-based, long-lived JWT | Short access = limited exposure; refresh rotation detects leaks |
| ADR-4: Refresh token storage | DB (`token_hash`, `token_used_at`) | Redis, in-memory | Already have SQLite/Postgres; `token_used_at` replay detection without extra infra |
| ADR-5: Feature flag | `NUXT_PUBLIC_ENABLE_AUTH` env var | Runtime toggle | Zero-regression rollout; Phase 4 backward compat guaranteed |

---

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `server/utils/jwt.ts` | Create | signAccess, signRefresh, verifyToken, hashToken |
| `server/utils/userRepository.ts` | Create | findByEmail, createUser, getUserById |
| `server/utils/tokenRepository.ts` | Create | saveRefreshToken, findRefreshToken, revokeToken, revokeAllForUser |
| `server/middleware/auth.ts` | Create | JWT validation; sets `event.context.auth = { userId, role }` |
| `server/middleware/rbac.ts` | Create | Route-to-role matrix; 403 on mismatch |
| `server/api/auth/login.post.ts` | Create | Credential validation → issue tokens |
| `server/api/auth/register.post.ts` | Create | User creation → auto-login |
| `server/api/auth/refresh.post.ts` | Create | Token rotation with replay detection |
| `server/api/auth/logout.post.ts` | Create | Revoke refresh token + clear cookies |
| `server/api/users/index.get.ts` | Create | List users (admin only) |
| `server/api/users/[id].get.ts` | Create | Get user profile |
| `server/api/users/[id]/role.put.ts` | Create | Update role (admin only) |
| `stores/auth.ts` | Create | Pinia store: user, role, isAuthenticated |
| `composables/useAuth.ts` | Create | login, logout, refreshToken, auto-refresh timer, RBAC helpers |
| `middleware/auth.global.ts` | Create | Nuxt route guard → redirect to /login |
| `pages/login.vue` | Create | Login form page |
| `pages/admin/users.vue` | Create | User management page (admin only) |
| `composables/useMultiUser.ts` | Modify | Check `NUXT_PUBLIC_ENABLE_AUTH`; if true, source userId from `useAuth()` |
| `docker/migrations/001_create_users.sql` | Create | DB migration |
| `docker/migrations/002_create_refresh_tokens.sql` | Create | DB migration |
| `package.json` | Modify | Add `jsonwebtoken`, `bcryptjs`, `@types/jsonwebtoken`, `@types/bcryptjs` |

---

## Interfaces / Contracts

```typescript
// event.context.auth (set by server/middleware/auth.ts)
interface AuthContext {
  userId: string
  email: string
  role: 'technician' | 'supervisor' | 'admin'
}

// POST /api/auth/login response
interface LoginResponse {
  userId: string
  role: string
  // tokens in httpOnly cookies
}

// useAuth() composable
interface UseAuth {
  user: Ref<AuthContext | null>
  isAuthenticated: ComputedRef<boolean>
  role: ComputedRef<string | null>
  login(email: string, password: string): Promise<void>
  logout(): Promise<void>
  refreshToken(): Promise<void>
  isAdmin(): boolean
  isSupervisor(): boolean
  isTechnician(): boolean
}
```

---

## useMultiUser Integration (Phase 4)

```typescript
// composables/useMultiUser.ts — updated priority
export function extractUserId(ctx: UserContext): string {
  const authEnabled = import.meta.env.NUXT_PUBLIC_ENABLE_AUTH === 'true'

  // 1. JWT auth context (Phase 5 — highest priority when enabled)
  if (authEnabled && ctx.auth?.userId) return ctx.auth.userId

  // 2. query / header fallbacks (backward compat)
  if (ctx.query?.userId) return ctx.query.userId as string
  if (ctx.headers?.['x-user-id']) return ctx.headers['x-user-id']

  // 3. default-user (backward compat when auth disabled)
  return DEFAULT_USER
}
```

---

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit | `signAccess`, `verifyToken`, `extractUserId`, role helpers, `hashToken` | Vitest, no DB |
| Unit | `useAuth` composable state transitions (login/logout/refresh) | Vitest + mock `$fetch` |
| Integration | `POST /api/auth/login` → cookie set → `GET /api/sbo9/ingreso` (authed) | Vitest + test SQLite |
| Integration | Refresh rotation (valid → new tokens; replay → 401 + revoke all) | Vitest + test SQLite |
| Integration | RBAC: technician blocked from `/api/users`, blocked from control/cierre | Vitest + test SQLite |
| E2E | Browser: login → submit form → logout → redirect to /login | Playwright |
| E2E | RBAC: technician cannot see `/admin/users` | Playwright |

Mock strategy: test DB seeded with 3 users (one per role). JWT secret injected via `process.env.NUXT_JWT_SECRET='test-secret-32chars'`.

---

## Migration / Rollout

1. Set `NUXT_PUBLIC_ENABLE_AUTH=false` in existing deploys — Phase 4 runs unmodified
2. Run DB migrations (`001_create_users.sql`, `002_create_refresh_tokens.sql`) — additive only
3. Provision initial admin user via seed script
4. Set `NUXT_PUBLIC_ENABLE_AUTH=true` in `.env.local` → enable auth layer
5. Cookie `secure` flag automatically conditional on `NODE_ENV`

JWT secret rotation: deploy with `NUXT_JWT_SECRET_PREV` + `NUXT_JWT_SECRET`; middleware verifies against both during rotation window (30m), then drop `_PREV`.

---

## Open Questions

- [ ] Register flow: auto-login immediately, or require admin approval first? (proposal says "or admin approval?" — needs product decision)
- [ ] Supervisor "team" scope: is it role-based (all technicians) or team assignment (explicit team table)? Phase 5 assumes role-based; team assignments deferred.
- [ ] SBO-AUX SQLite vs Postgres: which DB holds users table? Recommend same SBO-AUX SQLite for now (single service, no new infra).
