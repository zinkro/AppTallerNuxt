# FirmaPad Component — Specification

## Purpose

Defines requirements for `<FirmaPad>`, a canvas-based signature capture component used in step 5 (Aceptación). No background image. Signature is mandatory before form submission.

---

## Requirements

### Requirement: R3 — FirmaPad Signature Capture

The component MUST render a blank canvas for freehand signature input, validate that it is non-empty, and export the signature as a PNG.

#### Props Contract

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `modelValue` | `string \| null` | No | Base64 PNG (v-model) |
| `readonly` | `boolean` | No | Disables drawing |

The signature field is ALWAYS required when used in the Ingreso form. No `required` prop is needed — the component MUST treat itself as mandatory.

#### Emits Contract

| Event | Payload | When |
|-------|---------|------|
| `update:modelValue` | `string` (base64 PNG) | After "Save" |
| `change` | `boolean` (hasStrokes) | After any stroke or clear |

---

#### Scenario: Initial render in step 5

- GIVEN step 5 (Aceptación) is active
- WHEN FirmaPad mounts
- THEN an empty white canvas is displayed with "Clear" and "Save" buttons visible

#### Scenario: Drawing a signature — mouse

- GIVEN FirmaPad is active
- WHEN the user clicks and drags
- THEN strokes are rendered in real-time

#### Scenario: Drawing a signature — touch

- GIVEN the user is on a touch device
- WHEN the user draws with a finger
- THEN touch input is captured, strokes render smoothly, page does not scroll during draw

#### Scenario: Save with empty canvas

- GIVEN the user has not drawn anything
- WHEN the user clicks "Save" OR the parent triggers validation
- THEN `update:modelValue` is NOT emitted AND an inline error "Signature required" is displayed

#### Scenario: Clear then attempt save

- GIVEN the user drew, then clicked "Clear"
- WHEN the user clicks "Save"
- THEN the same "Signature required" error is shown (canvas is empty after clear)

#### Scenario: Save with valid signature

- GIVEN the user has drawn a signature
- WHEN the user clicks "Save"
- THEN the canvas is exported as base64 PNG AND `update:modelValue` is emitted with the PNG data

#### Scenario: Mobile touch signature

- GIVEN a mobile device in portrait orientation
- WHEN the user draws a full-width signature
- THEN the canvas is responsive to the container width AND the signature is captured correctly
