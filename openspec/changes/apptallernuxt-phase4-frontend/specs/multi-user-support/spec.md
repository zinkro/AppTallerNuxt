# Multi-User Support — Specification (New)

## Purpose

Defines requirements for userId extraction and injection across all API calls, ensuring per-user draft and state isolation.

## Requirements

### Requirement: MU1 — userId Extraction

The system MUST extract `userId` from the active session/Pinia auth store on every form page mount. When `NUXT_PUBLIC_MULTI_USER=true`, this is required; when `false`, a fallback value MUST be used.

#### Scenario: userId from session

- GIVEN the user is authenticated with userId "user-123"
- WHEN any form page mounts
- THEN `userId="user-123"` is available to all API calls on that page

#### Scenario: Fallback userId when flag off

- GIVEN `NUXT_PUBLIC_MULTI_USER=false` OR no userId in session
- WHEN a form page mounts
- THEN `userId` defaults to `"default-user"` (backward compatible)

### Requirement: MU2 — userId Passed to All Backend Calls

Every `draft.get`, `draft.post`, and `submit.post` call MUST include the `userId` (as header `X-User-Id` or query param, per backend API contract).

#### Scenario: Draft save includes userId

- GIVEN User A is authenticated
- WHEN auto-save fires
- THEN the POST to `/api/sbo9/ingreso/draft` includes `userId="user-A-id"`

#### Scenario: Submit includes userId

- GIVEN User A submits INGRESO
- WHEN the POST fires
- THEN the request includes `userId="user-A-id"`

### Requirement: MU3 — Draft Isolation Between Users

User A's draft MUST NOT be visible or modifiable by User B.

#### Scenario: User isolation — different drafts

- GIVEN User A and User B are both on `/ingreso`
- WHEN each saves their own draft
- THEN `GET /api/sbo9/ingreso/draft` for User A returns only User A's data, and vice versa

#### Scenario: Concurrent submits — no conflict

- GIVEN User A and User B submit INGRESO simultaneously for the same `callId`
- WHEN both POSTs land on the backend
- THEN each submission is processed independently under their respective userId keys
