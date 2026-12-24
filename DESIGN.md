# CodeAsthram Design System

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Visual Direction
- **Identity:** Architectural Studio for students learning Python, JavaScript, and Java side by side from one visual block canvas. Warm stone-alabaster (`#F5F4F0`) in Light Mode and lifted slate-night (`#171D28`) in Dark Mode frame colorful Blockly blocks without sterile grey boxes or loud neon gradients.
- **Focal Point:** The interactive block workspace and generated code inspector occupy the center of gravity. Persistent chrome stays quiet and compact along top and bottom floating rails.

## Palette Discipline
- **Core Neutrals & Surfaces:** Light (`#F5F4F0` ground, `#FFFFFF` primary surface, `#EEEDE8` muted surface, `#161822` ink, `#4A5162` secondary ink) and Dark (`#171D28` ground, `#202838` primary surface, `#293347` muted surface, `#F4F7FB` ink, `#B4C0D3` secondary ink).
- **Primary Brand Accent:** Studio Cobalt (`#3B5BDB` light / `#7B96FF` dark).
- **Semantic Runtime Colors (Strictly Scoped):**
  - Run CTA: `#0E744F` (`5.79:1` contrast with `#FFFFFF`)
  - Python target: `#3B5BDB` (`5.67:1` contrast with `#FFFFFF`)
  - JavaScript target: `#A15206` (`5.64:1` contrast with `#FFFFFF`)
  - Java target: `#A82448` (`6.97:1` contrast with `#FFFFFF`)

## Typography
- **UI Sans:** `Plus Jakarta Sans` (clear geometric aperture for young learners and dense toolbars).
- **Reading Comfort:** `Lexend` (applied only to prose panels and walkthrough cards under Reading Comfort mode, never inside SVG blocks).
- **Code Monospace:** `JetBrains Mono` (code inspector, compare cards, debugger, and console output).

## Radius, Elevation & Glass Rules
- **Radius Scale:** `6px` inline status tags and keycaps; `8px-10px` action buttons, inputs, and tab triggers; `14px-18px` cards, panels, and modal `<dialog>` surfaces; `999px` reserved only for the primary language switcher and unified bottom HUD rails.
- **Glassmorphism Cap:** `backdrop-filter: blur(...)` is limited to the 2 primary floating canvas rails (`Toolbar` and bottom HUD `StudioDock` / `CanvasControlPill`). Stationary panels (`CodePanel`, toolbox, cards) and modals use solid/high-opacity surfaces with crisp 1px borders.
- **Elevation:** Only floating HUD bars and modal dialogs carry drop shadows; stationary panels rely on 1px structural borders (`--border-subtle`).

## Motion & Accessibility
- Motion respects `prefers-reduced-motion: reduce` globally and pauses decorative backdrop loops while dragging blocks.
- All text pairs meet WCAG AA (`>= 4.5:1` normal, `>= 3.0:1` large) across Light and Dark modes, and all touch controls maintain >= 44x44px hit areas on mobile/touch screens.
