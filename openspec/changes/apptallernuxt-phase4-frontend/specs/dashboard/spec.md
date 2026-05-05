# Dashboard — Specification (New)

## Purpose

Defines requirements for `/dashboard` page: shows authenticated user's service orders, current workflow position, progress, and resume/view/retry actions.

## Requirements

### Requirement: DB1 — Service Order List

The page MUST display all service orders for the authenticated user fetched from `GET /api/sbo9/dashboard`.

#### Scenario: Orders listed

- GIVEN the user has 3 service orders
- WHEN they visit `/dashboard`
- THEN all 3 orders are shown with callId + status badge (INGRESO/CONTROL/ENTREGA/CIERRE/COMPLETE)

#### Scenario: Empty state

- GIVEN the user has no service orders
- WHEN they visit `/dashboard`
- THEN an empty state message "No orders yet" and a "Start new order" CTA button are shown

### Requirement: DB2 — Progress Indicator

Each order MUST show current workflow progress as a fraction and percentage (e.g., "2 of 4 forms — 50%").

#### Scenario: Progress shown per order

- GIVEN User A has submitted INGRESO + CONTROL
- WHEN the dashboard renders that order
- THEN it shows "2 of 4 forms complete — 50%"

### Requirement: DB3 — Resume Action

If an order is in-progress (not all forms submitted), a "Resume" button MUST be shown that navigates to the current pending form with draft loaded.

#### Scenario: Resume navigates to pending form

- GIVEN User A's order is at ENTREGA (INGRESO + CONTROL done)
- WHEN they click "Resume"
- THEN they are navigated to `/entrega` AND the existing draft is loaded

### Requirement: DB4 — View PDF Action

If a form is fully submitted, a "View PDF" button SHOULD be shown that triggers download of the generated PDF.

#### Scenario: PDF download

- GIVEN INGRESO is submitted and PDF exists
- WHEN the user clicks "View PDF"
- THEN the browser downloads or opens the PDF

### Requirement: DB5 — Retry Action

If a submission failed (status `error`), a "Retry" button MUST be shown that re-opens the form at the failed step.

#### Scenario: Retry failed submission

- GIVEN an order has status `error` on CONTROL
- WHEN the user clicks "Retry"
- THEN they are navigated to `/control` at the failed step with last draft data

### Requirement: DB6 — Authentication Required

The `/dashboard` route MUST be protected. Unauthenticated users MUST be redirected to the login page.

#### Scenario: Unauthenticated access blocked

- GIVEN an unauthenticated user
- WHEN they navigate to `/dashboard`
- THEN they are redirected to `/login`
