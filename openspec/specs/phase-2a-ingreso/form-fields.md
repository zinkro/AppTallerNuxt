# Form Field Components — Specification

## Purpose

Defines requirements for reusable field primitives: `<FormFieldText>`, `<FormFieldCheckbox>`, `<FormFieldRadio>`. These components integrate with vee-validate + zod for validation and emit errors to parent forms.

---

## Requirements

### Requirement: R4 — Field Validation & Error Display

The system MUST validate each field client-side using vee-validate + zod rules. Errors MUST display inline using Vuetify's `:error-messages` prop.

#### Scenario: Email field format validation

- GIVEN the email field in step 5 (Aceptación)
- WHEN the user blurs the field with an invalid email
- THEN an inline error "Invalid email format" appears in Vuetify error state

#### Scenario: Required radio field

- GIVEN an Accesorios radio group with `required: true`
- WHEN the user attempts to move to the next step without selecting an option
- THEN "This field is required" error is shown beneath the radio group

#### Scenario: Number range validation

- GIVEN a Tablero range field with `max: 10`
- WHEN the user types `15` and blurs
- THEN "Value must be ≤ 10" error appears inline

#### Scenario: Conditional dependency validation

- GIVEN an Accesorios field where selecting "sí" makes a comment field mandatory
- WHEN the user selects "sí" and leaves the comment empty
- THEN "Comment required when option is 'sí'" error is shown on the comment field

#### Scenario: Step change with errors

- GIVEN step 3 has validation errors
- WHEN the user attempts to advance to step 4
- THEN navigation is blocked AND a red error badge appears on step 3's stepper header

#### Scenario: Validation reset

- GIVEN a field had an error
- WHEN the user corrects the value
- THEN the error disappears immediately on next validation pass

---

### Requirement: R8 — Reusable Field Component Architecture

The system MUST provide `<FormFieldText>`, `<FormFieldCheckbox>`, and `<FormFieldRadio>` as standalone reusable components compatible with vee-validate, Vuetify 4, and usable across Ingreso, Control, and Entrega forms without modification.

#### FormFieldText Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `modelValue` | `string` | Yes | v-model value |
| `label` | `string` | Yes | Field label |
| `placeholder` | `string` | No | Placeholder text |
| `rules` | `ZodSchema` | No | Zod validation schema |
| `readonly` | `boolean` | No | Renders as disabled |
| `type` | `string` | No (default `text`) | Input type (text, email, number) |

#### FormFieldCheckbox Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `modelValue` | `boolean` | Yes | v-model value |
| `label` | `string` | Yes | Checkbox label |
| `readonly` | `boolean` | No | Renders disabled if true |

#### FormFieldRadio Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `modelValue` | `string` | Yes | v-model value |
| `label` | `string` | Yes | Group label |
| `options` | `{ label: string; value: string }[]` | Yes | Radio options |
| `rules` | `ZodSchema` | No | Zod validation schema |

#### Shared Emits (all three components)

| Event | Payload | When |
|-------|---------|------|
| `update:modelValue` | updated value | On user change |
| `validation-error` | `string \| null` | On validate; null = valid |

---

#### Scenario: FormFieldText renders with v-model

- GIVEN `<FormFieldText v-model="name" label="Nombre" />`
- WHEN the user types
- THEN `update:modelValue` emits the new string value

#### Scenario: FormFieldCheckbox readonly

- GIVEN `<FormFieldCheckbox :readonly="true" />`
- WHEN the component renders
- THEN the checkbox is visually disabled and click events are ignored

#### Scenario: FormFieldRadio renders options

- GIVEN `:options="[{ label: 'Sí', value: 'si' }, { label: 'No', value: 'no' }]"`
- WHEN the component renders
- THEN two radio buttons with labels "Sí" and "No" are visible

#### Scenario: Validation error propagation

- GIVEN a field has a failing zod rule
- WHEN `validate()` is called (by parent or vee-validate)
- THEN `validation-error` emits the error message string

#### Scenario: Vuetify 4 styling compatibility

- GIVEN any of the three components are used with `density="compact"` or `color="primary"`
- WHEN rendered
- THEN Vuetify props are forwarded correctly and styling applies

#### Scenario: Cross-form reusability

- GIVEN `<FormFieldText>` is used in both the Ingreso and Entrega forms
- WHEN rendered in either context
- THEN component behavior is identical with no modification needed
