# Floating Island Atelier Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild CodeAsthram's shell layout and iconography into the approved "Floating Island Atelier" — detached glass islands over a full-bleed geometric studio canvas, a bottom-center action dock, a dual-tab Code+Console inspector, and a bespoke Vivid Duotone Filled SVG icon system replacing every monochrome black/white outline icon.

**Architecture:** Replace all Feather/Lucide 1px wireframe icons in chrome (`StudioIcons.jsx`) and toolbox categories (`toolboxIconInjector.js` inline multi-tone SVG registry) with rich two-tone vector badges. Float the top header islands (`Toolbar.jsx`), left toolbox rail (`toolbox.css`, `224px` detached inset card), bottom command dock (`StudioDock.jsx`), and right Code+Console inspector (`CodePanel.jsx`) above the full-bleed `StudioBackdrop` canvas inside `.blockly-container`.

**Tech Stack:** React 19, Blockly 13, PrismJS, modern CSS (`oklab`, `backdrop-filter`, `aria-selected`/`aria-pressed`, `prefers-reduced-motion`, `forced-colors`), Node test runner (`node --test tests/*.test.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-22-floating-island-atelier-design.md`

## Global Constraints
- Zero 1px monochrome black/white outline icons in toolbars, docks, category pods, or inspector controls.
- Maintain `>= 4.5:1` text contrast and `>= 3:1` UI boundary contrast across Light, Dark, and Reading Comfort (`data-comfort="true"`) modes.
- Keep Blockly XML serialization, Python/JS/Java code generation, offline execution, and global keyboard shortcuts (`Ctrl/Cmd+Enter`, `Ctrl/Cmd+K`, `Ctrl/Cmd+B`) working identically.
- Maintain `npm test` passing, `npm run build` succeeding, `npm audit` at `0` vulnerabilities, and `modern-web-guidance legacy-scan src --json` at `0` findings.
- Support `@media (prefers-reduced-motion: reduce)` and `@media (forced-colors: active)` (`border` / `outline` cues on selected tabs & active toggles, never `background`/`box-shadow` alone).

## Review Focus
- **Narrow viewports (`649x586` and `<= 560px`):** Floating bottom `StudioDock`, `WorkspaceOnboarding` card, and detached toolbox must not collide or clip off-screen.
- **RTL & Keyboard navigation:** Top language pills, `StudioDock` roving tabindex, and `Code | Console` `tablist` must handle `ArrowLeft`/`ArrowRight`/`Home`/`End` and never drop focus.
- **Flyout alignment:** Detached toolbox (`left: 16px`, `top: 12px`, `width: 224px`) must keep Blockly's `.blocklyFlyout` smoothly aligned without horizontal seam gaps or cut-off blocks.
- **Modal fallback & media outputs:** Inline `Console` tab in `CodePanel` must display plain errors/text output safely via `escapeHtml`/React, while `CodeExecutionModal` remains usable for plots/media and `InputPromptModal` still pauses/resumes offline `input()`.
- **Toolbox icon re-injection:** Switching languages (`Python`/`JavaScript`/`Java`) or themes must re-inject duotone inline SVGs cleanly with zero duplicate icons or stray search-row pods.

---

### Task 1: Bespoke Vivid Duotone Icon Kit & Toolbox Category SVGs

**Files:**
- Create: `src/components/icons/StudioIcons.jsx`
- Modify: `src/utils/toolboxIconInjector.js:1-134`
- Modify: `src/toolbox/suites.js:202-217` (rename duplicate `"Variables"` to `"Scope & Types"`)
- Modify: `src/styles/toolbox.css:190-240` (remove monochrome `invert` filter on `.category-icon`, polish duotone pod styling)
- Test: `tests/studio.test.mjs`

**Interfaces:**
- Produces: Named React SVG icon components in `src/components/icons/StudioIcons.jsx` (`BrandCrestIcon`, `RunIcon`, `TemplatesIcon`, `TutorialsIcon`, `CodeIcon`, `ConsoleIcon`, `NewFileIcon`, `SaveIcon`, `LoadIcon`, `CameraIcon`, `ShortcutsIcon`, `ComfortIcon`, `ThemeSunIcon`, `ThemeMoonIcon`, `CopyIcon`, `CheckIcon`, `DownloadIcon`, `HidePanelIcon`, `ShowPanelIcon`, `SearchBlocksIcon`, `LangBadgeIcon`, `CloseIcon`, `ExpandModalIcon`).
- Produces: `getDuotoneCategoryIconSvg(categoryText, slug)` and updated `injectCategoryIcons(iconMap, rootEl)` in `src/utils/toolboxIconInjector.js`.

- [ ] **Step 1: Add unit test verifying all category slugs return multi-tone `<svg` markup without monochrome `currentColor` stroke-only paths, and that `UNIVERSAL_MODULES` has no duplicate `"Variables"` module collision.**
- [ ] **Step 2: Run `npm test` to observe failure before adding `getDuotoneCategoryIconSvg`.**
- [ ] **Step 3: Implement `src/components/icons/StudioIcons.jsx` with two-tone filled SVG geometry (`aria-hidden="true"`), rename duplicate universal module in `suites.js` to `"Scope & Types"`, replace `<img src=...>` injection in `toolboxIconInjector.js` with `getDuotoneCategoryIconSvg` inline duotone `<svg>`, and remove monochrome CSS filters from `toolbox.css`.**
- [ ] **Step 4: Run `npm test` and confirm PASS.**

### Task 2: Detached Floating Top Islands & Language Pill Switcher

**Files:**
- Modify: `src/components/Toolbar.jsx`
- Modify: `src/components/Toolbar.css`
- Modify: `src/styles.css` (header/main-layout height adjustment so canvas spans full `100dvh` cleanly behind floating top islands)

**Interfaces:**
- Consumes: `StudioIcons` (`BrandCrestIcon`, `TemplatesIcon`, `TutorialsIcon`, `CodeIcon`, `HidePanelIcon`, `RunIcon`, `LangBadgeIcon`).
- Consumes/Preserves `Toolbar` props: `{ onNew, onSave, onLoad, onCapture, onRun, onOpenShortcuts, onToggleCollapse, isCollapsed, onToggleTutorials, onToggleTemplates, currentLanguage, onLanguageChange }`.
- Produces: Top floating bar rendered as 3 detached glass pill islands (`toolbar-brand-island`, `toolbar-lang-island` segmented `Python | JavaScript | Java` pills with arrow/Home/End keyboard handling, and `toolbar-hero-island` labeled **Templates**, **Tutorials**, **Code/Hide**, and emerald **Run** pill).

- [ ] **Step 1: Refactor `Toolbar.jsx` to replace the full-width bar and monochrome Feather button strip with 3 floating glass pill islands using `StudioIcons`.**
- [ ] **Step 2: Update `Toolbar.css` with `pointer-events: none` outer rail + `pointer-events: auto` frosted capsules, responsive wrapping at `<= 1080px` & `<= 820px`, and `forced-colors` outlines.**
- [ ] **Step 3: Run `npm run build` to verify clean compilation.**

### Task 3: Bottom-Center Floating Studio Command Dock & Workspace Layout Integration

**Files:**
- Create: `src/components/StudioDock.jsx`
- Create: `src/components/StudioDock.css`
- Modify: `src/App.jsx`
- Modify: `src/styles.css` (full-bleed `.main-layout { height: 100dvh; }`, detached toolbox/flyout/dock spacing, updated Blockly trashcan & zoom placement above dock, responsive `WorkspaceOnboarding` bounds)
- Modify: `src/styles/toolbox.css` (detached `top: 84px`, `left: 16px`, `bottom: 18px`, `width: 224px`, `border-radius: 20px` frosted toolbox card & aligned `.blocklyFlyout`)

**Interfaces:**
- Consumes: `StudioIcons` (`NewFileIcon`, `SaveIcon`, `LoadIcon`, `CameraIcon`, `ShortcutsIcon`, `ComfortIcon`, `ThemeSunIcon`, `ThemeMoonIcon`), `useThemeSync` (`toggleTheme`, `getComfortMode`, `toggleComfortMode`), `Tooltip`.
- Produces: `StudioDock` accepting `{ onNew, onSave, onLoad, onCapture, onOpenShortcuts }` with `role="toolbar"`, `focusgroup="toolbar wrap"`, roving tabindex fallback, labeled **New / Save / Open** pills, and crisp duotone icons for **Snapshot**, **Shortcuts**, **Reading Comfort**, and **Light/Dark Theme**.

- [ ] **Step 1: Implement `src/components/StudioDock.jsx` and `src/components/StudioDock.css` following MWG toolbar roving-tabindex, `aria-pressed` state, and `@media (forced-colors: active)` rules.**
- [ ] **Step 2: Update `App.jsx` to mount `StudioDock` inside `.blockly-container` (passing file/appearance props & excluding `.studio-dock` from `captureWorkspaceScreenshot`).**
- [ ] **Step 3: Update `styles.css` and `toolbox.css` so `.main-layout` fills `100dvh`, the detached left toolbox floats inset below the top brand island (`top: 82px`, `left: 16px`, `bottom: 16px`, `width: 224px`, `border-radius: 20px`), Blockly zoom/trash sit cleanly on the bottom-right without colliding with `StudioDock`, and `WorkspaceOnboarding` clears both toolbox (`left: 256px+`) and dock (`bottom: 92px+`).**
- [ ] **Step 4: Run `npm run build` and verify zero legacy-scan warnings.**

### Task 4: Dual-Tab Floating Code & Console Inspector + Duotone Modal/Onboarding Polish

**Files:**
- Modify: `src/components/CodePanel.jsx`
- Modify: `src/CodePanel.css`
- Modify: `src/components/common/WorkspaceOnboarding.jsx`
- Modify: `src/components/modals/ConfirmDialog.jsx`, `ShortcutsModal.jsx`, `CodeExecutionModal.jsx` (replace remaining Feather outline icons with `StudioIcons`)

**Interfaces:**
- Consumes: `StudioIcons` (`CodeIcon`, `ConsoleIcon`, `RunIcon`, `CopyIcon`, `CheckIcon`, `DownloadIcon`, `HidePanelIcon`, `ExpandModalIcon`, `LangBadgeIcon`, `TemplatesIcon`, `TutorialsIcon`, `CloseIcon`).
- Preserves: `CodePanel` `forwardRef` `runCode()` imperative API, offline Python Worker fallback, `InputPromptModal` interactive `await_input`, and `CodeExecutionModal` media/expanded view.
- Produces: Accessible `role="tablist"` (`Code` | `Console`) inside `.code-panel-header`, using `[aria-selected="true"]` shape+color indicator, `hidden` non-active panel semantics, inline Console tab showing live execution status/output/errors cleanly, and an **Expand** button opening `CodeExecutionModal` on demand.

- [ ] **Step 1: Upgrade `CodePanel.jsx` and `CodePanel.css` with accessible `Code | Console` tabs (switching to `Console` automatically on Run when `CodePanel` is visible, while keeping `CodeExecutionModal` available via Expand or for rich image/chart output), plus duotone icons and floating drawer geometry (`top: 82px; right: 16px; max-height: calc(100dvh - 168px)`).**
- [ ] **Step 2: Replace remaining Feather outline icons in `WorkspaceOnboarding.jsx` and dialog headers with `StudioIcons`.**
- [ ] **Step 3: Add unit test in `tests/studio.test.mjs` verifying `StudioIcons` and `StudioDock`/`CodePanel` structural exports compile and execute cleanly.**

### Task 5: Full End-to-End Automated & Live Chromium Verification

**Files:**
- Modify/Verify: `tests/studio.test.mjs`

- [ ] **Step 1: Run `npm test`, `npm run build`, `npm audit`, `npx.cmd -y modern-web-guidance@latest legacy-scan src --json`, and all `scratch/` + `py_compile` checks.**
- [ ] **Step 2: Restart production preview (`npm run preview -- --port 4173 --strictPort`) and verify in live Chromium across Light Mode, Dark Mode, narrow (`649x586`) viewport, Onboarding Card, Toolbox Flyout, `Code | Console` live execution (`Rocket Launch Height` & `River Journey Simulator`), and Templates Hub with zero console/CORS errors.**
- [ ] **Step 3: Inspect captured Light Mode & Dark Mode screenshots directly via `read_file` to confirm zero icon/layout overlap and crisp visual quality.**
