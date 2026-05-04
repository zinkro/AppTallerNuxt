# DiagramPad Component — Specification

## Purpose

Defines requirements for `<DiagramPad>`, a canvas-based drawing component used in Inspección Exterior (Carrocería & Parabrisas). Supports background diagram images, freehand drawing, undo, clear, and PNG export.

---

## Requirements

### Requirement: R2 — DiagramPad Drawing & Export

The component MUST render a `<canvas>` overlaid on an optional background image, support freehand drawing via mouse and touch, and export content as a PNG blob.

#### Props Contract

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `backgroundImage` | `string` (URL) | No | Image drawn behind strokes |
| `strokeColor` | `string` | No (default `#e53935`) | Drawing color |
| `strokeWidth` | `number` | No (default `3`) | Stroke thickness in px |
| `modelValue` | `string \| null` | No | Base64 PNG (v-model) |
| `required` | `boolean` | No | Triggers validation if canvas empty |
| `readonly` | `boolean` | No | Disables drawing |

#### Emits Contract

| Event | Payload | When |
|-------|---------|------|
| `update:modelValue` | `string` (base64 PNG) | After each "Save to Form" |
| `change` | `boolean` (hasStrokes) | After any stroke or clear |

---

#### Scenario: Background image loads

- GIVEN `backgroundImage` prop is provided
- WHEN the component mounts
- THEN the image is drawn centered on the canvas before any user strokes

#### Scenario: Freehand drawing — mouse

- GIVEN the canvas is mounted and not readonly
- WHEN the user clicks and drags on the canvas
- THEN strokes are rendered in real-time using `strokeColor` and `strokeWidth`

#### Scenario: Freehand drawing — touch

- GIVEN the component is used on a touch device
- WHEN the user draws with a finger or stylus
- THEN touch events are handled and strokes render smoothly (no page scroll during draw)

#### Scenario: Undo last stroke

- GIVEN the user has drawn one or more strokes
- WHEN the user clicks the "Undo" button or presses Ctrl+Z
- THEN the last stroke is removed AND the canvas redraws the remaining strokes + background

#### Scenario: Clear canvas

- GIVEN strokes exist on the canvas
- WHEN the user clicks "Clear"
- THEN all strokes are removed AND the background image (if any) is re-rendered

#### Scenario: Save to form

- GIVEN the user has drawn at least one stroke
- WHEN the user clicks "Save to Form"
- THEN the canvas is exported as a PNG base64 string AND `update:modelValue` is emitted

#### Scenario: Canvas resize

- GIVEN the browser window resizes or the component's container changes size
- WHEN a ResizeObserver fires
- THEN the canvas dimensions are updated AND all existing strokes + background are redrawn to scale

#### Scenario: No background image (fallback)

- GIVEN `backgroundImage` prop is not provided
- WHEN the component mounts
- THEN an empty white canvas is rendered and drawing still works

#### Scenario: Required validation — empty canvas

- GIVEN `required` is `true` AND no strokes have been drawn
- WHEN the parent triggers validation (e.g., step change or submit)
- THEN the component emits an error state AND shows "Diagram required" error message

#### Scenario: Readonly mode

- GIVEN `readonly` is `true`
- WHEN the user attempts to draw
- THEN mouse/touch events are ignored and no strokes are added
