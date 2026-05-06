# Login & Logout UX Specification

## Purpose

Define the user-facing authentication flows: login page, route protection, and logout behavior.

## Requirements

### Requirement: Route Protection

All non-public pages MUST require a valid auth cookie. Unauthenticated access MUST redirect to `/login`. Public routes: `/login`, `/register`.

#### Scenario: Unauthenticated user redirected

- GIVEN no valid `access_token` cookie
- WHEN the user navigates to `/ingreso`
- THEN the Nuxt global middleware redirects them to `/login`

#### Scenario: Authenticated user accesses protected route

- GIVEN a valid, non-expired access token cookie
- WHEN the user navigates to `/ingreso`
- THEN the page loads normally without redirect

---

### Requirement: Login Page

The login page (`/login`) MUST present email and password fields, a "Login" button, and a link to `/register`. On successful login the user MUST be redirected to the page they originally requested (or `/dashboard` as default).

#### Scenario: Successful login redirects

- GIVEN the login form with valid credentials
- WHEN the user clicks "Login"
- THEN the client POSTs to `/api/auth/login`, receives cookies, and redirects to `/dashboard`

#### Scenario: Invalid login shows inline error

- GIVEN the login form with wrong credentials
- WHEN the user clicks "Login"
- THEN an inline error message "Invalid email or password" is displayed
- AND no redirect occurs

---

### Requirement: Logout Button on All Authenticated Pages

Every authenticated page MUST display a "Logout" button in the navbar. Clicking it MUST clear auth state and redirect to `/login`.

#### Scenario: Logout clears state

- GIVEN a logged-in user on any page
- WHEN they click "Logout" in the navbar
- THEN the client POSTs `/api/auth/logout`, cookies are cleared, and the user is redirected to `/login`

#### Scenario: Subsequent navigation after logout

- GIVEN a user who just logged out
- WHEN they navigate to `/dashboard`
- THEN the route guard redirects them to `/login`

---

### Requirement: Register Page

A registration page (`/register`) MAY exist for self-registration when enabled. It MUST collect email, password, name, and role (technician default). Admins can always create users via `/admin/users`.

#### Scenario: Self-registration creates account

- GIVEN the register form with valid, unique email and strong password
- WHEN the user submits
- THEN a new user record is created with `role: "technician"` and the user is redirected to `/login`
