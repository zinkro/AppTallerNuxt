# Session Management Specification

## Purpose

Define secure cookie storage, token lifetimes, and session termination for AppTallerNuxt.

## Requirements

### Requirement: HttpOnly Cookie Storage

Tokens MUST be stored in httpOnly cookies. The system MUST NOT expose tokens in response bodies or JavaScript-accessible storage.

#### Scenario: Token set as httpOnly

- GIVEN a successful login
- WHEN the server sets `access_token` and `refresh_token` cookies
- THEN both cookies have `httpOnly: true`
- AND they are NOT accessible via `document.cookie` in the browser

#### Scenario: Cookie security flags in production

- GIVEN `NODE_ENV=production`
- WHEN cookies are issued
- THEN `Secure: true` and `SameSite: Strict` flags are set

#### Scenario: Cookie security flags in development

- GIVEN `NODE_ENV=development`
- WHEN cookies are issued
- THEN `Secure: false` (allows local HTTP) and `SameSite: Strict`

---

### Requirement: Token Lifetime Configuration

Access tokens MUST expire after 5 minutes. Refresh tokens MUST expire after 7 days. These values MUST be configurable via environment variables.

#### Scenario: Access token expires

- GIVEN a user logged in 5+ minutes ago with no refresh
- WHEN they make a protected request with only the access token
- THEN the server responds 401 `{ code: "TOKEN_EXPIRED" }`

#### Scenario: Refresh token expires

- GIVEN a refresh token older than 7 days
- WHEN the client attempts to refresh
- THEN the server responds 401 `{ code: "SESSION_EXPIRED" }`
- AND the client clears auth state and redirects to `/login`

---

### Requirement: Refresh Token One-Time Use

Each refresh token MUST be single-use. The system MUST rotate both tokens on every refresh call.

#### Scenario: Token rotated on refresh

- GIVEN a valid refresh token `R1`
- WHEN the client POSTs `/api/auth/refresh`
- THEN a new access token `A2` and refresh token `R2` are issued
- AND `R1` is marked as consumed in the DB

#### Scenario: Consumed token reuse detected

- GIVEN refresh token `R1` has already been consumed
- WHEN a request arrives using `R1`
- THEN the server invalidates all sessions for that user and responds 401

---

### Requirement: Logout Clears Session

Logout MUST clear both cookies and invalidate the refresh token in the DB.

#### Scenario: Logout terminates session

- GIVEN a logged-in user
- WHEN they POST `/api/auth/logout`
- THEN `access_token` and `refresh_token` cookies are cleared (Max-Age: 0)
- AND the refresh token record is deleted from the DB
