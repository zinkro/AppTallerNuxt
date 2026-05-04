# Photo Upload — Specification

## Purpose

Defines requirements for photo upload fields used in Tablero (1 mandatory) and Inspección Exterior (multiple). Covers file validation, thumbnail preview, and inclusion in form submission.

---

## Requirements

### Requirement: R7 — Photo Upload Fields

The system MUST provide a `<PhotoUpload>` component that accepts image files, validates type and size, shows a preview thumbnail, and makes the file available for form submission as `FormData` multipart.

#### Props Contract

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `modelValue` | `File \| null` | No | Bound file (v-model) |
| `label` | `string` | Yes | Field label |
| `required` | `boolean` | No | Marks field as mandatory |
| `maxSizeMb` | `number` | No (default `5`) | Max allowed file size |
| `accept` | `string` | No (default `image/jpeg,image/png`) | Accepted MIME types |

#### Emits Contract

| Event | Payload | When |
|-------|---------|------|
| `update:modelValue` | `File \| null` | On selection or clear |
| `error` | `string` | On validation failure |

---

#### Scenario: File picker opens

- GIVEN the component is rendered
- WHEN the user clicks the upload area or button
- THEN the OS file picker opens filtered to `accept` MIME types

#### Scenario: Valid image selected

- GIVEN the user selects a JPEG or PNG file ≤ 5 MB
- WHEN the file is chosen
- THEN a thumbnail preview is displayed AND `update:modelValue` emits the `File`

#### Scenario: Invalid file type

- GIVEN the user selects a `.pdf` or other non-image file
- WHEN the file is chosen
- THEN the file is rejected AND error "Only JPG/PNG allowed" is displayed

#### Scenario: File too large

- GIVEN the user selects an image > 5 MB
- WHEN the file is chosen
- THEN the file is rejected AND error "Max file size 5MB" is displayed

#### Scenario: Remove selected photo

- GIVEN a file has been selected and thumbnail is shown
- WHEN the user clicks the "×" / remove button on the thumbnail
- THEN the thumbnail is removed AND `update:modelValue` emits `null`

#### Scenario: Multiple independent uploads (Inspección Exterior)

- GIVEN multiple `<PhotoUpload>` instances are rendered in the Inspección Exterior step
- WHEN the user uploads files to different fields
- THEN each field manages its own state independently

#### Scenario: Photos included in form submission

- GIVEN one or more `<PhotoUpload>` fields have files
- WHEN the form is submitted
- THEN files are included as `FormData` entries (multipart) in the `POST /api/sbo9/ingreso/submit` request

#### Scenario: Required photo not uploaded

- GIVEN `required` is `true` AND no file has been selected
- WHEN parent triggers validation
- THEN the component shows "Photo required" error and emits the error state to the parent
