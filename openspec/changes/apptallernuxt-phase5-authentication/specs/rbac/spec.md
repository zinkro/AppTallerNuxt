# Role-Based Access Control (RBAC) Specification

## Purpose

Define role enforcement on backend endpoints and frontend routes for AppTallerNuxt.

## Roles Reference

| Role | Permissions |
|------|-------------|
| `technician` | Submit and view own forms only |
| `supervisor` | View all technician forms + own forms; cannot manage users |
| `admin` | All access: forms, users, system settings |

## Requirements

### Requirement: Backend Route Protection

The RBAC middleware MUST enforce role checks on all protected API routes. Requests from users without the required role MUST receive 403 Forbidden.

#### Scenario: Technician blocked from admin endpoints

- GIVEN a user with `role: "technician"`
- WHEN they GET `/api/users` (admin-only endpoint)
- THEN the server responds 403 `{ error: "Forbidden" }`

#### Scenario: Admin can access all endpoints

- GIVEN a user with `role: "admin"`
- WHEN they GET `/api/users`
- THEN the server responds 200 with the user list

---

### Requirement: Form Submission Ownership Check

The system MUST prevent a user from submitting a form on behalf of another user. Form endpoints MUST verify that the `userId` in the request matches the authenticated user's JWT `userId` (unless the requester is admin).

#### Scenario: Technician submits own form

- GIVEN a technician with `userId: "U1"`
- WHEN they POST `/api/sbo9/ingreso/submit` with `userId: "U1"`
- THEN the server accepts the submission

#### Scenario: Technician cannot submit as another user

- GIVEN a technician with `userId: "U1"`
- WHEN they POST `/api/sbo9/ingreso/submit` with `userId: "U2"`
- THEN the server responds 403 `{ error: "Cannot submit form as another user" }`

#### Scenario: Admin can submit on behalf of any user

- GIVEN a user with `role: "admin"`
- WHEN they POST `/api/sbo9/ingreso/submit` with any `userId`
- THEN the server accepts the submission

---

### Requirement: Frontend Route Guard

The Nuxt route guard middleware MUST redirect unauthenticated users to `/login`. Role-restricted pages MUST render a 403 view for insufficiently privileged users.

#### Scenario: Unauthenticated user redirected

- GIVEN a user with no valid auth cookie
- WHEN they navigate to `/ingreso`
- THEN the route guard redirects them to `/login`

#### Scenario: Technician blocked from `/admin/users`

- GIVEN a logged-in technician
- WHEN they navigate to `/admin/users`
- THEN the page renders a 403 Forbidden error view

---

### Requirement: Dashboard Visibility by Role

The dashboard MUST filter forms based on the authenticated user's role.

#### Scenario: Technician dashboard

- GIVEN a logged-in technician `U1`
- WHEN they visit `/dashboard`
- THEN they see ONLY forms where `userId === U1`

#### Scenario: Supervisor dashboard

- GIVEN a logged-in supervisor
- WHEN they visit `/dashboard`
- THEN they see all technician forms AND their own forms

#### Scenario: Admin dashboard

- GIVEN a logged-in admin
- WHEN they visit `/dashboard`
- THEN they see all forms across all users
