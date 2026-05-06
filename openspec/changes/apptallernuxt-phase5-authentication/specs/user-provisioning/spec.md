# User Provisioning Specification

## Purpose

Define user creation, profile management, and role assignment for AppTallerNuxt.

## Requirements

### Requirement: User Creation by Admin

An admin MUST be able to create new users from `/admin/users`. Created users MUST have a hashed password (bcryptjs) stored in the user repository. The system MUST reject duplicate emails.

#### Scenario: Successful user creation

- GIVEN an admin is logged in and navigates to `/admin/users`
- WHEN they click "Create User" and submit a form with unique email, name, and valid role
- THEN a new user record is created and the admin sees the user in the list

#### Scenario: Duplicate email

- GIVEN a user with email `existing@example.com` already exists
- WHEN an admin POSTs `/api/users` with `email: "existing@example.com"`
- THEN the server responds 409 with `{ error: "Email already registered" }`

#### Scenario: Weak password rejected

- GIVEN a user creation form
- WHEN the password is less than 8 characters, or lacks an uppercase letter, or lacks a number
- THEN the server responds 422 with `{ error: "Password does not meet requirements" }`

---

### Requirement: Role Assignment

Each user MUST have exactly one role: `technician`, `supervisor`, or `admin`. Roles MUST be assignable and updatable by admin. Role changes MUST take effect on the next authenticated request (no cache lag).

#### Scenario: Role assigned at creation

- GIVEN an admin creates a user with `role: "technician"`
- WHEN the user logs in
- THEN their JWT payload includes `role: "technician"`

#### Scenario: Role update takes effect immediately

- GIVEN a user currently holds `role: "technician"` and is logged in
- WHEN an admin PATCHes `/api/users/{id}/roles` to `role: "supervisor"`
- THEN the user's NEXT access token refresh carries `role: "supervisor"`

---

### Requirement: User Profile Management

Users MUST be able to read their own profile (`GET /api/users/{id}/profile`). Users MAY update their own email, name, phone, and department. Only admins MAY update another user's profile.

#### Scenario: User reads own profile

- GIVEN a logged-in user
- WHEN they GET `/api/users/{id}/profile` where `id` matches their JWT `userId`
- THEN they receive `{ email, name, phone, department, role }`

#### Scenario: User updates own profile

- GIVEN a logged-in user
- WHEN they PATCH `/api/users/{id}/profile` with `{ phone: "555-0001" }`
- THEN the record is updated and response returns the updated profile

#### Scenario: User cannot update another user's profile

- GIVEN a non-admin user `A`
- WHEN they PATCH `/api/users/{id}/profile` where `id` belongs to user `B`
- THEN the server responds 403 Forbidden
