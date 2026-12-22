# Studio Evolution Implementation Plan (Phases 1–4)

> Execute incrementally phase by phase with strict TDD (`tests/studio.test.mjs`), Vite production builds, `legacy-scan`, and live Chromium visual verification after each milestone.

## Milestones & Tasks

### Milestone 1: Phase 1 — Tactile Canvas Controls, Transitions & Icon Parity
- [ ] **1.1** Extend `tests/studio.test.mjs` with unit tests for canvas zoom/undo state helpers, view-transition helper (`runWithViewTransition`), and SVG duotone exports.
- [ ] **1.2** Expand `src/components/icons/StudioIcons.jsx` with the full enterprise duotone icon suite (`BookOpenDuotone`, `PlayDuotone`, `LayersDuotone`, `SearchDuotone`, `ClockDuotone`, `AwardDuotone`, `CheckCircleDuotone`, `TerminalDuotone`, `UndoDuotone`, `RedoDuotone`, `ZoomInDuotone`, `ZoomOutDuotone`, `FitCanvasDuotone`, `CleanCanvasDuotone`, `SplitViewDuotone`, `SidebarToggleDuotone`, `StepOverDuotone`, `FolderDuotone`, `ShareDuotone`, `SparklesDuotone`, `PythonBadgeIcon`, `JavaScriptBadgeIcon`, `JavaBadgeIcon`, `CloseDuotone`, `ChevronDuotone`, `CopyDuotone`).
- [ ] **1.3** Replace all remaining `react-icons` imports in `TemplatesList.jsx`, `TutorialsList.jsx`, `TutorialController.jsx`, `TutorialStep.jsx`, `TutorialControls.jsx`, `ToastNotification.jsx`, `InputPromptModal.jsx`, and `WorkspaceTransitionLoader.jsx`.
- [ ] **1.4** Convert `WorkspaceTransitionLoader.jsx` into a non-blocking top-center studio indicator pill so language switches never freeze the workspace.
- [ ] **1.5** Implement `src/components/CanvasControlPill.jsx` + disable legacy `zoom.controls` & `ZoomToFitControl` in `BlocklyEditor.jsx` (keeping wheel/pinch zoom + clean Trash + Backpack alignment), wired to Undo, Redo, Clean Up, Zoom Out, 100% Reset, Zoom In, and Fit Canvas.
- [ ] **1.6** Add `runWithViewTransition` in `src/utils/theme.js` (`toggleTheme`, `setStudioMood`, `toggleComfortMode`), sliding active thumb on `Toolbar.css` and `CodePanel.css`, `@starting-style` entry transitions (`toolbox.css`, `styles.css`), drag elevation shadows on `.blocklyDragging`/`.blocklySelected`, and clamped CSS-var `StudioBackdrop` parallax tied to `VIEWPORT_CHANGE`.
- [ ] **1.7** Run `npm test` + `npm run build` + `legacy-scan` + live Chromium verification of Light, Dark, Flyout, and Canvas controls.

### Milestone 2: Phase 2 — IDE Ergonomics, Command Palette & Bidirectional Sync
- [ ] **2.1** Extend `tests/studio.test.mjs` with TDD specs for:
  - `findCodeLineForBlock(block, codeText)` in `src/utils/blockCodeMapper.js` (bidirectional matching)
  - `buildCommandPaletteItems()` and `filterCommandPaletteItems()` in `src/utils/commandPaletteIndex.js`
- [ ] **2.2** Implement `findCodeLineForBlock` in `src/utils/blockCodeMapper.js`.
- [ ] **2.3** Create `src/utils/commandPaletteIndex.js` and `src/components/modals/CommandPaletteModal.jsx` (native `<dialog>`, `Cmd/Ctrl+K`, inserts toolbox blocks via `Blockly.Xml`/`serialization`, switches language, loads templates, triggers studio actions/tutorials).
- [ ] **2.4** Add collapsible toolbox (`Cmd/Ctrl+\`, mobile overlay drawer `<= 768px`) in `App.jsx`, `BlocklyEditor.jsx`, and `toolbox.css`.
- [ ] **2.5** Upgrade `CodePanel.jsx` & `CodePanel.css` with:
  - Left-edge drag resize handle (`localStorage` persisted, dblclick reset)
  - Line numbers gutter toggle & clickable code lines (syncs + centers matching Blockly block)
  - Stacked Split View (`Code` + `Console` visible together)
  - Block -> Code line highlight (`activeBlockLine`) synced cleanly from `BlocklyEditor` selection events.
- [ ] **2.6** Run `npm test` + `npm run build` + live Chromium verification (`1280x800` + `649x586`).

### Milestone 3: Phase 3 — Inline Terminal, Step Debugger, Smart Tutorials & Project Library
- [ ] **3.1** Extend `tests/studio.test.mjs` with TDD specs for:
  - `executePythonTrace` (`pythonFallbackRunner.js`) & `executeJsTrace` (`jsRunner.js`) emitting `{ stepIndex, line, codeLine, variables, logs }` trace frames
  - `workspaceStorage.js` multi-project CRUD (`saveNamedProject`, `listSavedProjects`, `deleteSavedProject`, `encodeProjectShareHash`, `decodeProjectShareHash`)
  - `tutorialValidator.js` helper mapping tutorial stage block types to toolbox categories and verifying workspace blocks.
- [ ] **3.2** Implement `executePythonTrace` and `executeJsTrace` (preserving zero overhead on normal `Run`).
- [ ] **3.3** Upgrade `CodePanel.jsx` with inline `>_` stdin terminal input bar on `await_input` + Debug toolbar (`Debug`, `Step`, `Play Slow`, `Reset`, live **Variables Watch** bar, active line + block pulse highlight).
- [ ] **3.4** Upgrade `TutorialController.jsx` + `src/utils/tutorialValidator.js` for live toolbox category spotlight (`.tutorial-target-category`) and live workspace readiness badge + hint accordion.
- [ ] **3.5** Upgrade `src/utils/workspaceStorage.js` + create `src/components/modals/ProjectLibraryModal.jsx` (saved projects grid, rename/duplicate/delete, `.xml` import/export, Share URL copy) + startup `#project=` hash hydration in `App.jsx`.
- [ ] **3.6** Run `npm test` + `npm run build` + live Chromium interactive test (`Rocket Launch Height` step-debugger, `input()` terminal prompt, Command Palette block insertion, `#project=` restore).

### Milestone 4: Phase 4 — Container Queries, Scroll Hints & Final Verification
- [ ] **4.1** Add CSS `@container` adaptive rules (`container-type: inline-size`) in `CodePanel.css`, `templates.css`, and `tutorials.css`.
- [ ] **4.2** Add Scrollability Affordance Hints (`@container scroll-state` with `@supports` scroll-driven fallback) on code/console/modal scrollers (`CodePanel.css`, `templates.css`, `tutorials.css`).
- [ ] **4.3** Audit reduced-motion guards (`@media (prefers-reduced-motion: no-preference)`) across modified CSS modules and run `npx.cmd -y modern-web-guidance@latest legacy-scan src --json`.
- [ ] **4.4** Run full verification suite (`npm test`, `npm run build`, `npm audit`, live Chromium Light/Dark screenshots inspected via `read_file`) and deliver final report.
