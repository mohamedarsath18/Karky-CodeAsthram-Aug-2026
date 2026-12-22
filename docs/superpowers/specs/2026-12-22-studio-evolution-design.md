# Studio Evolution Specification (Phases 1–4)

## Goal
Elevate the approved **Floating Island Atelier (Alabaster `#F5F4F0` / Obsidian `#0C0D11`)** workspace into a cohesive, studio-grade interactive coding IDE for students—eliminating legacy 2015 Blockly widgets, incomplete monochrome icons, blocking overlays, static inspector sizing, and modal-only I/O while preserving strict AAA/AA readability, zero-clutter calm, and `prefers-reduced-motion` / `forced-colors` compliance.

## Architectural Principles
1. **Unified Visual Language:** Every UI element (canvas controls, modals, tutorials, debugger, toolbox) uses the Alabaster/Obsidian glass & surface tokens (`--bg-elevated`, `--surface-glass`, `--border-subtle`, `--accent-primary`, `--accent-secondary`) and bespoke filled/duotone SVG icons from `src/components/icons/StudioIcons.jsx`. Zero `react-icons` 1px wireframes in primary UI surfaces.
2. **Progressive Disclosure & Non-Blocking Flow:** Language transitions use subtle inline progress/shimmer rather than a full-viewport blocking loader. Secondary capabilities (Command Palette, Step Debugger, Project Library, Split View) stay lightweight and out of the way until invoked.
3. **Platform-Native Web Standards:**
   - **Same-Document View Transitions** (`document.startViewTransition` wrapped cleanly with progressive fallback) for Light/Dark theme switching and panel state shifts.
   - **CSS `@starting-style` + `transition-behavior: allow-discrete`** for native dialog, flyout, toast, and command-palette entry animations.
   - **CSS Container Queries** (`container-type: inline-size`) for `CodePanel` and `TemplatesList` grids so resizable panels adapt cleanly.
   - **Scrollability Affordance Hints** (`@container scroll-state` with scroll-driven `@supports` fallback) on scrollers (`CodePanel`, modal grids, toolbox/library lists).
   - **Compositor-Only Motion & Reduced-Motion Parity:** Animate `transform`/`opacity` only, gated by `@media (prefers-reduced-motion: no-preference)`.

---

## Phase 1: Tactile Canvas Controls, Transitions & Icon Parity

### 1.1 Custom Canvas Control Pill (`src/components/CanvasControlPill.jsx`) & Clean Trash/Backpack
- **Disable Blockly's legacy `zoom.controls` (+/-/center SVGs) and `ZoomToFitControl` sprite (`workspace` uses custom DOM overlay).**
- Render a compact frosted pill docked bottom-left of the active inspector (or bottom-right clear of `CodePanel` / `StudioDock`, around `right: calc(var(--code-panel-offset, 16px) + 16px)`, `bottom: 18px` when panel collapsed/open, sitting cleanly next to the custom Trash & Backpack). Actually dock bottom-right of canvas (`CodePanel` sits `top: 76px; bottom: 84px; right: 16px`? Let's verify in `CodePanel.css` and `BlocklyEditor.jsx`): Blockly canvas controls + trash/backpack already dock clear at bottom-right; placing our crisp **Canvas Control Pill** (`Undo`, `Redo`, `Clean Up`, `Zoom Out`, live `%` readout button -> `Zoom 100%`, `Zoom In`, `Fit Canvas`) cleanly above/beside `.blocklyTrash` & `.blocklyBackpack` (and restyling `.blocklyTrash` with a subtle studio pill backdrop + hover lift) gives 100% studio-grade canvas ergonomics without overlapping `StudioDock` (`bottom: 14px, center`).
- Hook live `scale` & `canUndo`/`canRedo` via Blockly workspace change listeners (`Blockly.Events.VIEWPORT_CHANGE`, `FINISHED_LOADING`, block events).

### 1.2 Full Duotone SVG Icon Parity
- Extend `StudioIcons.jsx` with clean duotone studio icons: `BookOpenDuotone`, `PlayDuotone`, `LayersDuotone`, `SearchDuotone`, `ClockDuotone`, `AwardDuotone`, `CheckCircleDuotone`, `TerminalDuotone`, `UndoDuotone`, `RedoDuotone`, `ZoomInDuotone`, `ZoomOutDuotone`, `FitCanvasDuotone`, `CleanCanvasDuotone`, `SplitViewDuotone`, `SidebarToggleDuotone`, `StepOverDuotone`, `FolderDuotone`, `ShareDuotone`, `SparklesDuotone`, `PythonBadgeIcon`, `JavaScriptBadgeIcon`, `JavaBadgeIcon`, `CloseDuotone`, `ChevronDuotone`, `CopyDuotone`.
- Replace all `react-icons/fi`, `si`, `fa6` imports in:
  - `TemplatesList.jsx`
  - `TutorialsList.jsx`
  - `TutorialController.jsx`
  - `TutorialStep.jsx`
  - `TutorialControls.jsx`
  - `ToastNotification.jsx`
  - `InputPromptModal.jsx`
  - `WorkspaceTransitionLoader.jsx` (converted into subtle non-blocking top telemetry pill)

### 1.3 View Transitions, Sliding Indicators, Entry/Drag Polish & Subtle Backdrop Parallax
- `toggleTheme()` & `setStudioMood()` in `src/utils/theme.js` use `useViewTransition(() => applyDom())` when supported & `prefers-reduced-motion: no-preference`.
- `Toolbar.jsx` / `Toolbar.css` and `CodePanel.jsx` / `CodePanel.css`: smooth animated active pill indicator (`::before` / shared sliding thumb or CSS `anchor-name` / translated pill track) on language selector and `Code | Console` tabs.
- `WorkspaceTransitionLoader.jsx` becomes a **non-blocking inline studio pill** docked under the language switcher (`isSwitchingLanguage` badge with indigo pulse) instead of a full-screen curtain overlay.
- `toolbox.css` & `styles.css`: `@starting-style` + `transition-behavior: allow-discrete` entry fades on `.blocklyFlyout`, `.toast-notification`, and native `<dialog>`; tactile drag elevation (`filter: drop-shadow(...)`) on `.blocklyDragging` and `.blocklySelected`.
- `StudioBackdrop.jsx`: bind tiny clamped (`+/- 14px`) parallax CSS custom properties (`--studio-px`, `--studio-py`) driven from Blockly `VIEWPORT_CHANGE` `metrics.viewLeft`/`viewTop` (respecting `prefers-reduced-motion`).

---

## Phase 2: IDE Ergonomics, Bidirectional Trace & Resizable Inspector

### 2.1 Collapsible Toolbox & Mobile Drawer (`Cmd/Ctrl + \`)
- Add `isToolboxCollapsed` state in `App.jsx` + toggle button pinned to top-left of `BlocklyEditor` (`Cmd/Ctrl+\`).
- On collapse: `.blocklyToolbox` slides smoothly (`transform: translateX(-250px)`, opacity `0`, `pointer-events: none`), Blockly canvas expands full width, and `Blockly.svgResize(workspace)` runs synchronously cleanly after layout update.
- On `<= 768px`, toolbox toggles cleanly as a slide-out overlay drawer with dismiss backdrop.

### 2.2 Studio Command Palette (`Cmd/Ctrl + K`, `src/components/modals/CommandPaletteModal.jsx`)
- Native top-layer `<dialog>` modal triggered by `Cmd/Ctrl + K` or Search button in `Toolbar`.
- Searches 4 categories in a unified ranked list with keyboard ArrowUp/Down/Enter navigation:
  1. **Insert Block** (indexes active toolbox categories & block types from `src/toolbox/suites.js`; selecting drops & selects that block safely near workspace viewport center + registers undo group).
  2. **Switch Language** (`Python`, `JavaScript`, `Java`).
  3. **Load Template** (`PYTHON_TEMPLATES`, `JAVASCRIPT_TEMPLATES`, `JAVA_TEMPLATES`).
  4. **Studio Actions & Tutorials** (`Run`, `Fit Canvas`, `Clean Up Blocks`, `Toggle Theme`, `Toggle Comfort`, `Toggle Toolbox`, `Toggle Split View`, `Open Tutorials`, `Share Project`).
- Add small helper `src/utils/commandPaletteIndex.js` cleanly testable in Node (`tests/studio.test.mjs`).

### 2.3 Drag-Resizable Inspector, Split View & Line Numbers (`CodePanel.jsx`, `CodePanel.css`)
- Drag resize handle along `CodePanel` left edge (`min: 310px`, `max: 640px`, persisted in `localStorage` key `codeasthram-panel-width-v1`, resets to default on double-click).
- Header toggles:
  - **Line Numbers** toggle (clean aligned gutter beside highlighted Prism code + clickable line rows).
  - **Split View** toggle (`Code` top + `Console` bottom simultaneously!).
- Scrollable containers (`Code` view & `Console` view) use Scrollability Affordance Hints.

### 2.4 True Bidirectional Block ↔ Code Synchronization (`src/utils/blockCodeMapper.js`)
- `findCodeLineForBlock(block, codeText)`: extracts block field strings, variable/function names, numeric literals, and block-type keyword hints (`if/elif/for/while/def/print/console.log/System.out.print`) to return `{ lineNumber, lineText, confidence }`!
- Clicking a block in Blockly highlights its matching line in `CodePanel` (`.code-line-highlight` subtle indigo strip + auto-scroll into view).
- Clicking a line in `CodePanel` selects the block, gently pans workspace to center it if off-screen, and triggers a crisp brief `.block-sync-pulse` SVG highlight!

---

## Phase 3: Interactive Runtime, Step Debugger & Guided Learning

### 3.1 Inline Terminal `>_` `input()` Bar inside Console (`CodePanel.jsx`)
- When execution returns `status === 'await_input'` and `CodePanel` is expanded on `Console` or `Split` mode, show an embedded prompt line `> [prompt]` + inline stdin `<input>` + `Send` button directly inside the Console output stream (falling back to `InputPromptModal` only when `CodePanel` is collapsed or triggered from `CodeExecutionModal`).

### 3.2 Visual Step-Through Debugger & Variable Watch (`src/utils/traceRunner.js` + `pythonFallbackRunner.js` + `jsRunner.js`)
- Export `executePythonTrace(code, inputs = [])` (in `pythonFallbackRunner.js`) and `executeJsTrace(code)` (in `jsRunner.js`) that instrument top-level/loop/branch execution snapshots (up to safe `MAX_TRACE_STEPS = 200`): `{ stepIndex, line, codeLine, variables: { name: formattedValue }, logs: [...logsSoFar] }`.
- Wire **Debug / Step** controls directly inside `CodePanel` (`Step`, `Play Slow (550ms)`, `Pause`, `Reset`):
  - Highlights active line in Code view, maps & highlights active block on canvas via `findMatchingBlockForCodeLine`, displays live **Variables Watch** pill strip (`name = value`), and streams incremental stdout logs line by line!

### 3.3 Smart Guided Tutorials (`src/components/tutorials/TutorialController.jsx`)
- When a stage specifies or implies a toolbox block type (`actions` containing `addBlock` with `<block type="...">`), `TutorialController` maps that `blockType` to its active Toolbox category ID and adds a subtle `.tutorial-target-category` highlight ring on the matching category item in `.blocklyToolbox`!
- Checks workspace blocks live (`workspace.addChangeListener`) to compute a **"Workspace check"** status pill (`Detected <blockType> on canvas` / `Stage actions ready`) and includes a collapsible `"Show Block Hint"` preview note if available.

### 3.4 Multi-Project Local Library & URL Hash Sharing (`src/utils/workspaceStorage.js` + `src/components/modals/ProjectLibraryModal.jsx`)
- Upgrade `workspaceStorage.js` with named project CRUD:
  - `listSavedProjects()`, `saveNamedProject({ id, name, language, xml })`, `deleteSavedProject(id)`, `duplicateSavedProject(id)` under `codeasthram-projects-v1`.
  - **URL Share Codec:** `encodeProjectShareHash({ name, language, xml })` / `decodeProjectShareHash(hash)` (UTF-8 safe Base64URL with `#project=` prefix and size guard) + `Share` button copying sharable studio URL to clipboard + automatic safe load on startup when URL has `#project=`.
- Expose `Projects` library modal via `StudioDock` (`Open` / `Library` or `Save As...` flow alongside file `.xml` import/export) cleanly without cluttering `StudioDock` (keep `StudioDock` <= 7 concise pills).

---

## Phase 4: Platform Polish, Container Queries & Verification
- Add CSS `@container (max-width: 390px)` & `@container (min-width: 480px)` rules inside `CodePanel.css` and `templates.css` so resized inspector and modal cards adapt spacing/actions cleanly.
- Add CSS `@container scroll-state` + `@supports` scroll-driven edge masks on scrollable code/console/tutorial/project lists.
- Replace raw CSS `@keyframes` motion rules with `@media (prefers-reduced-motion: no-preference)` where non-essential, and verify zero findings on `npx.cmd -y modern-web-guidance@latest legacy-scan src --json`, zero `npm audit` vulnerabilities, 100% passing unit tests (`tests/studio.test.mjs`), production build, and live Chromium visual & interactive verification across Light and Dark themes.
