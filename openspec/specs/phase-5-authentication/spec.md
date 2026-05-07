# Phase 5 — Authentication

Authentication system with JWT, role-based access control, and login/logout flows.

## Metadata

- **Status**: implemented
- **Priority**: P0
- **Owner**: Developer
- **Created**: 2026-05-07
- **Dependencies**: phase-1-setup

---

### Requirement: R1 — Login Page

The login page MUST display email and password fields, a "Login" button, and a link to `/register`.

`pages/auth/login.vue` MUST use Vuetify components (`v-card`, `v-text-field`, `v-btn`).  
The form MUST validate: email (required, valid format), password (required).  
On valid submit, the form MUST POST to `/api/auth/login`.  
On success, the user MUST be redirected to `/ingreso` (first step of workflow).  
On failure, an inline error message MUST be displayed.

#### Scenario: Successful login redirects to workflow

- GIVEN the login form with valid credentials
- WHEN the user clicks "Login"
- THEN the client POSTs to `/api/auth/login`, receives auth cookies, and redirects to `/ingreso`

#### Scenario: Invalid login shows error

- GIVEN the login form with wrong credentials
- WHEN the user clicks "Login"
- THEN an inline error message "Invalid email or password" is displayed
- AND no redirect occurs

---

### Requirement: R2 — Authentication Middleware

All non-public pages MUST require a valid auth token. Unauthenticated access MUST redirect to `/login`.

The Nuxt middleware `middleware/auth.ts` MUST exist.  
Public routes: `/login`, `/register`.  
Protected routes: all other routes under `/` (except static assets).  
When no valid token exists, middleware MUST redirect to `/login` with `redirectTo` query param.

#### Scenario: Unauthenticated user redirected

- GIVEN no valid access token cookie
- WHEN the user navigates to `/ingreso`
- THEN the middleware redirects to `/login`

#### Scenario: Authenticated user accesses protected route

- GIVEN a valid, non-expired access token
- WHEN the user navigates to `/ingreso`
- THEN the page loads normally

---

### Requirement: R3 — Logout

Every authenticated page MUST display a visible logout mechanism.

The navbar or layout MUST include a logout button/link.  
Clicking logout MUST POST to `/api/auth/logout`.  
Cookies MUST be cleared.  
User MUST be redirected to `/login`.

#### Scenario: Logout clears state

- GIVEN a logged-in user on any page
- WHEN they click "Logout"
- THEN the client POSTs `/api/auth/logout`, clears cookies, and redirects to `/login`

---

### Requirement: R4 — Register Page

The registration page MUST collect email, password, name, and role.

`pages/auth/register.vue` MUST exist.  
Fields: email, password, name, role (default: "technician").  
On success, redirect to `/login` with success message.  
Role selection SHOULD be restricted to technician by default; admin can create other roles via admin panel.

#### Scenario: Self-registration creates account

- GIVEN register form with valid, unique email and strong password
- WHEN the user submits
- THEN a new user record is created with `role: "technician"`
- AND the user is redirected to `/login`

---

### Requirement: R5 — Auth Store

The auth state MUST be managed by a Pinia store.

`composables/useAuthStore` MUST exist and manage:
- `user`: current user object
- `isAuthenticated`: boolean
- `isLoading`: boolean
- `error`: last error message

Actions:
- `login(email, password)`: perform login
- `logout()`: perform logout
- `clearError()`: clear error state

#### Scenario: Auth store manages state

- GIVEN login is successful
- WHEN `authStore.user` is set
- THEN `authStore.isAuthenticated` is true
- AND the user object is available globally

---

### Requirement: R6 — JWT Token Handling

The authentication MUST use JWT tokens stored in HTTP-only cookies.

On login success, the server MUST set:
- `access_token`: JWT token (expires in 24h)
- `refresh_token`: Refresh token (expires in 7d)

All protected API calls MUST include the `access_token` cookie.  
The backend middleware MUST validate tokens on each request.

#### Scenario: Token is sent with API request

- GIVEN the user is authenticated
- WHEN `/api/sbo9/ingreso/submit` is called
- THEN the `access_token` cookie is automatically sent
- AND the backend validates the token

---

### Requirement: RBAC — Role-Based Access Control

Users MUST have roles that determine their access.

Roles:
- `admin`: Full access, can manage users
- `technician`: Can access workflow pages (ingreso, control, entrega, cierre)
- `client`: Read-only access to their vehicles

The `useAuthStore` MUST expose `user.role`.  
Middleware MUST check role before allowing access.

#### Scenario: Technician accesses workflow

- GIVEN a user with role "technician"
- WHEN they navigate to `/ingreso`
- THEN the page loads normally

#### Scenario: Client cannot access admin panel

- GIVEN a user with role "client"
- WHEN they navigate to `/admin/users`
- THEN the middleware redirects to `/dashboard` with 403

---

## Components Required

| Component | Purpose |
|------------|---------|
| login.vue | Login form with email/password |
| register.vue | Registration form |
| middleware/auth.ts | Route protection |

## Composables Required

| Composable | Purpose |
|------------|---------|
| useAuthStore | Auth state management |

## API Endpoints Required

| Endpoint | Method | Purpose |
|----------|--------|---------|
| /api/auth/login | POST | Authenticate user |
| /api/auth/logout | POST | Clear auth |
| /api/auth/refresh | POST | Refresh token |
| /api/auth/me | GET | Get current user |

## Acceptance Criteria

- [ ] Login page displays with Vuetify components
- [ ] Invalid credentials show error message
- [ ] Valid login redirects to /ingreso
- [ ] Logout button visible in layout
- [ ] Unauthenticated access redirects to /login
- [ ] JWT tokens stored in HTTP-only cookies
- [ ] Role-based access enforced
- [ ] Register page creates technician user