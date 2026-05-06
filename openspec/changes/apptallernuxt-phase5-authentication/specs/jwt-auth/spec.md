# JWT Authentication Specification

## Purpose

Define token generation, validation, refresh rotation, and logout revocation for the AppTallerNuxt authentication system.

## Requirements

### Requirement: Token Issuance on Login

The system MUST issue a short-lived access token (5 minutes) and a long-lived refresh token (7 days) upon successful credential validation. Both tokens MUST be stored in httpOnly cookies. The access token MUST be signed with `NUXT_JWT_SECRET`.

#### Scenario: Valid credentials

- GIVEN a registered user exists with email `user@example.com`
- WHEN they POST `/api/auth/login` with correct email and password
- THEN the server responds 200 with httpOnly cookies `access_token` and `refresh_token`
- AND the response body includes `userId` and `role`

#### Scenario: Invalid credentials

- GIVEN a login attempt with wrong password or unknown email
- WHEN they POST `/api/auth/login`
- THEN the server responds 401 with `{ error: "Invalid email or password" }`
- AND no cookies are set

#### Scenario: Missing `NUXT_JWT_SECRET` in production

- GIVEN `NODE_ENV=production` and `NUXT_JWT_SECRET` is not set
- WHEN the server starts
- THEN it MUST throw a fatal error and refuse to start

---

### Requirement: Access Token Validation

The auth middleware MUST validate the access token on every protected request. The system MUST reject expired or tampered tokens with 401.

#### Scenario: Valid access token

- GIVEN a request with a valid non-expired access token cookie
- WHEN the request hits a protected endpoint
- THEN the middleware extracts `userId` and `role` and passes to the handler

#### Scenario: Expired access token

- GIVEN a request with an expired access token and a valid refresh token
- WHEN the request hits a protected endpoint
- THEN the middleware responds 401 with `{ code: "TOKEN_EXPIRED" }` so the client can trigger refresh

#### Scenario: Tampered access token

- GIVEN a request with a modified access token cookie
- WHEN the request hits a protected endpoint
- THEN the server responds 401 with `{ error: "Invalid token" }`

---

### Requirement: Refresh Token Rotation

The system MUST support refresh token rotation: each `/api/auth/refresh` call MUST invalidate the used refresh token and issue a new pair (access + refresh). Refresh tokens MUST be one-time-use.

#### Scenario: Successful token refresh

- GIVEN a user holds a valid refresh token cookie
- WHEN they POST `/api/auth/refresh`
- THEN the server issues new `access_token` and `refresh_token` cookies
- AND the old refresh token is invalidated in the DB

#### Scenario: Reuse of already-used refresh token

- GIVEN a refresh token that was already rotated
- WHEN a request arrives using the old refresh token
- THEN the server responds 401 and MUST invalidate the entire session (all tokens for that user)

#### Scenario: Expired refresh token

- GIVEN a refresh token older than 7 days
- WHEN the client POSTs `/api/auth/refresh`
- THEN the server responds 401 with `{ code: "SESSION_EXPIRED" }`
- AND the client MUST redirect the user to `/login`

---

### Requirement: Logout and Token Revocation

The system MUST invalidate the refresh token on logout. The access token's short lifetime (5 min) acts as natural expiry.

#### Scenario: Successful logout

- GIVEN a logged-in user
- WHEN they POST `/api/auth/logout`
- THEN the server deletes the refresh token from DB and clears both cookies
- AND any subsequent request with the old access token succeeds until natural expiry (max 5 min)

#### Scenario: Re-authentication after logout

- GIVEN a user who has logged out
- WHEN they try to POST `/api/auth/refresh` with the invalidated refresh token
- THEN the server responds 401 and does NOT issue new tokens
