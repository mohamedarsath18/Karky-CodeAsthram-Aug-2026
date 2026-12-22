# CodeAsthram Soft Luminous Studio UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task cleanly and verify every deliverable.

**Goal:** Elevate CodeAsthram's workspace, background, toolbar, toolbox (restoring all 39 category icon pods), flyout, buttons, CodePanel, modals, toasts, and transitions with a pleasant, soft, colorful OKLCH-inspired student palette, improved readability + Reading Comfort toggle (`Lexend`), and zero AI clichés—while preserving all existing block module definitions and schemas intact.

**Architecture:** Centralize the Soft Luminous Light/Dark/Reading-Comfort color & typography tokens in CSS (`src/styles/theme_variables.css`) and JS (`src/utils/theme.js`, `src/themes/toolboxTheme.js`, `src/themes/glassHorizonTheme.js`). Fix the Blockly v13 toolbox selector mismatch (`.blocklyToolbox` / `.blocklyToolboxSelected`) in `BlocklyEditor.jsx` and `toolbox.css` so category icon pods render in vibrant coordinated tints and flyout geometry remains anchored (`top: 0`). Upgrade every UI chrome surface (`Toolbar`, `LanguageSelector`, `CodePanel`, `WorkspaceTransitionLoader`, `ToastNotification`, `Tutorials`, `Templates`) for grounded, tactile liveliness.

**Tech Stack:** React 19, Vite 8, Blockly v13, Framer Motion 15, Modern Web Guidance CSS tokens (`color-scheme`, `scrollbar-color`, `<dialog>`, `@starting-style`, `text-scale`).

**Spec:** [docs/superpowers/specs/2026-12-22-student-studio-redesign-design.md](file:///d:/Dec-Dev/Karky-CodeAsthram-Aug-2026/docs/superpowers/specs/2026-12-22-student-studio-redesign-design.md) (focusing execution on workspace, background, toolbar, toolbox, flyout, buttons, CodePanel, modals, transitions, and readability—keeping `src/modules/**` untouched).

## Global Constraints
- Preserve `.blocklyToolbox, .blocklyToolboxDiv` absolute positioning (`position: absolute; top: 0; left: 0; bottom: 0; height: 100%; z-index: 40;`) and `.blocklySvg`/`.blocklyFlyout` `top: 0` per `docs/TOOLBOX_BLOCK_RENDERING_FIX.md`.
- Never override `:root` or `html` `font-size` when using `<meta name="text-scale" content="scale" />`.
- Guard all hover-lift/scale motion inside `@media (prefers-reduced-motion: no-preference)` and respect `@media (forced-colors: active)`.
- Maintain `0` findings from `modern-web-guidance legacy-scan src --json` and `0` vulnerabilities from `npm audit`.
- Zero neon glow box-shadows, spinning gradient orbs, or AI sparkle tropes.

## Review Focus
- Blockly v13 toolbox uses `.blocklyToolbox` and `.blocklyToolboxSelected` instead of `.blocklyToolboxDiv` / `.blocklyToolboxCategorySelected`; both legacy and v13 selectors must be styled and observed without letting stray icon pods leak into `#toolbox-search-input`.
- Toggling `Reading Comfort` (`data-comfort="true"`) or `Dark/Light` (`data-theme`) must re-theme the Blockly workspace, dot-grid color, flyout surface, and `Plus Jakarta Sans`/`Lexend` font live without clipping or losing blocks.
- Adding a Reading Comfort toggle button inside `Toolbar.jsx` must preserve roving `tabIndex` / arrow-key toolbar navigation and right-edge viewport tooltip clamping (`Tooltip.jsx`).
- Light-mode and Dark-mode contrast (`>= 4.5:1` text, `>= 3:1` UI borders/scrollbars) must hold cleanly across toolbar, flyout, CodePanel, and modals.
- Flyout drawer background (`flyoutBackgroundColour`) and scrollbars must harmonize with Soft Luminous Porcelain (`#F3F5FA`) / Calm Midnight (`#131B29`) without shifting block layout (`top: 0`).

---

### Task 1: Typography, Theme/Comfort State & Core Soft Luminous Palette Tokens

**Files:**
- Modify: `index.html`
- Modify: `src/utils/theme.js`
- Modify: `src/styles/theme_variables.css`
- Modify: `src/styles.css`

- [ ] **Step 1: Update `index.html` fonts, text-scale opt-in & initial FOUC script**
  Load `Plus Jakarta Sans` (500/600/700), `Lexend` (500/600/700), and `JetBrains Mono` (400/500/600); add `<meta name="text-scale" content="scale" />`; read `localStorage.getItem('python-pop-comfort') === 'true'` in the inline FOUC script to set `data-comfort="true"` before first paint.
- [ ] **Step 2: Extend `src/utils/theme.js` with `initComfort` / `getComfortMode` / `toggleComfortMode`**
  Manage `'python-pop-comfort'` in `localStorage`, toggle `data-comfort="true"` on `<html>`, dispatch `'python-pop-theme-change'`, and sync across tabs via `storage`. Ensure `initTheme()` initializes both theme and comfort states.
- [ ] **Step 3: Upgrade `src/styles/theme_variables.css` with Soft Luminous Light/Dark & Comfort palettes**
  Define `--font-sans: 'Plus Jakarta Sans', ...`, `--font-comfort: 'Lexend', ...`, warm low-glare Light surfaces (`--bg-0: #F7F8FC`, `--surface-1: #FFFFFF`, `--surface-2: #EEF1F8`, `--toolbox-bg: #F3F5FA`, `--flyout-bg: #F0F4FA`, `--text: #132033`, `--muted-text: #475569`), calm Midnight Dark surfaces (`--bg-0: #111723`, `--surface-1: #182132`, `--surface-2: #1F2A3E`, `--toolbox-bg: #131B29`, `--flyout-bg: #162032`, `--text: #EEF2F7`), and Soft Luminous semantic accent tokens (`--accent-cobalt: #4D7CE8`, `--accent-coral: #E37A56`, `--accent-mint: #249E8E`, `--accent-iris: #8666E3`, `--accent-meadow: #2CA572`, `--accent-sky: #3690D9`, `--accent-berry: #DC5878`, `--accent-amber: #D98C3E`), plus `[data-comfort="true"]` typography/spacing overrides (`line-height: 1.65`, gentle letter-spacing on prose containers).
- [ ] **Step 4: Polish `src/styles.css` canvas dot-grid ambiance & native dialog studio styling**
  Add subtle warm blueprint canvas radial gradient behind `.blockly-container`, ensure Reading Comfort affects body/prose cleanly (never SVG `.blocklyText` letter-spacing), and refine `.code-execution-modal` / `dialog.native-modal-dialog` colors from harsh `#080d19` to calm `#111723` / `#182132` with vibrant soft luminous status pills.
- [ ] **Step 5: Verify build & `modern-web-guidance legacy-scan`**
  Run `npx.cmd -y modern-web-guidance@latest legacy-scan src --json` and `npm run build`.

---

### Task 2: Toolbox Category Icon Pods, Soft Luminous Category Colors & Flyout Elevation

**Files:**
- Modify: `src/themes/toolboxTheme.js`
- Modify: `src/themes/glassHorizonTheme.js`
- Modify: `src/components/BlocklyEditor.jsx`
- Modify: `src/utils/toolboxIconInjector.js`
- Modify: `src/styles/toolbox.css`
- Modify: `src/styles/custom-accordion.css`

- [ ] **Step 1: Upgrade `src/themes/toolboxTheme.js` & `src/themes/glassHorizonTheme.js`**
  Re-key category hue mapping by normalized category slug/name onto our Soft Luminous studio hues (`Variables` Cobalt, `Loops` Apricot Coral, `Logic` Lagoon Mint, `Math` Soft Iris, `Text` Meadow Mint, `Lists` Cerulean Sky, `Functions` Rose Berry, `Dictionaries` Warm Ochre, `Classes`/`Sets` Sea Sage), set `flyoutBackgroundColour` (`--flyout-bg`), `insertionMarkerColour` (`#4D7CE8`), and Blockly SVG `fontStyle` to switch cleanly between `Plus Jakarta Sans` and `Lexend` when `data-comfort="true"` is active.
- [ ] **Step 2: Fix `.blocklyToolbox` v13 selectors in `BlocklyEditor.jsx` & `toolboxIconInjector.js`**
  Query `.blocklyToolbox, .blocklyToolboxDiv` so `MutationObserver` and `injectCategoryIcons` find the Blockly v13 toolbox immediately on mount and restore all 39 SVG category icon pods (suppressing pods strictly from `#toolbox-search-input`). Dynamically refresh Blockly grid dots & workspace theme whenever `'python-pop-theme-change'` fires.
- [ ] **Step 3: Elevate `src/styles/toolbox.css` & `custom-accordion.css`**
  Preserve `.blocklyToolbox, .blocklyToolboxDiv` positioning (`position: absolute; top: 0; left: 0; bottom: 0; height: 100%; z-index: 40;`) and `top: 0` on `.blocklySvg, .blocklyToolboxFlyout, .blocklyFlyout`. Fix active selection styling to target `.blocklyToolboxSelected` alongside `.blocklyTreeSelected`, paint all `.category-pod-<slug>` backgrounds in coordinated Soft Luminous tints (fixing light/dark SVG icon visibility!), style `.blocklyFlyout` with subtle drawer border & soft shadow, add `text-box: trim-both cap alphabetic` alignment on `.blocklyToolboxCategoryLabel`, and modernize `#toolbox-search-input`.
- [ ] **Step 4: Verify `npm run build`**

---

### Task 3: Toolbar, Reading Comfort Toggle, Buttons, Language Selector & Tooltips

**Files:**
- Modify: `src/components/Toolbar.jsx`
- Modify: `src/components/Toolbar.css`
- Modify: `src/components/LanguageSelector.css`
- Modify: `src/components/Tooltip.css`

- [ ] **Step 1: Add Reading Comfort toggle & studio constellation palette in `Toolbar.jsx`**
  Add an accessible `<button type="button" aria-pressed={comfortMode} ...>` (`FiType` or `MdOutlineTextFields`) inside the `Appearance` group next to the Dark/Light toggle, update `comfort` state synchronously on click + via `'python-pop-theme-change'`, and update the subtle header canvas constellation palette to soft Periwinkle (`#4D7CE8`), Coral (`#E37A56`), Mint (`#249E8E`), and Amber (`#D98C3E`).
- [ ] **Step 2: Refine `Toolbar.css`, `LanguageSelector.css`, and `Tooltip.css`**
  Soften header glass surfaces to `#FFFFFF`/`#F3F5FA` porcelain and `#182132` calm slate; refine capsule button contrast, crisp tactile hover lift & `scale: 0.94` press feedback (`@media (prefers-reduced-motion: no-preference)`), colorful pill accents matching Python/JS/Java, and clean dark/light tooltips.

---

### Task 4: Lively CodePanel, Execution Console, Language Loader, Modals & Toasts (Zero AI Clichés)

**Files:**
- Modify: `src/components/common/WorkspaceTransitionLoader.jsx`
- Modify: `src/components/common/WorkspaceTransitionLoader.css`
- Modify: `src/components/CodePanel.jsx`
- Modify: `src/CodePanel.css`
- Modify: `src/components/common/ToastNotification.css`
- Modify: `src/styles/templates.css`
- Modify: `src/styles/tutorials.css`

- [ ] **Step 1: De-AI-ify `WorkspaceTransitionLoader.jsx` & `.css`**
  Replace `.transition-icon-orb` + `.transition-orb-ring` spinning neon ring with a clean rounded studio badge (`transition-lang-badge`), crisp Soft Luminous language colors (`#4D7CE8` Python, `#D98C3E` JS, `#DC5878` Java), and smooth sliding progress bar.
- [ ] **Step 2: Elevate `CodePanel.jsx` & `.css`**
  Add subtle playful copy/empty-state warmth, Soft Luminous language accents (Cobalt Python, Honey-Gold JS, Coral-Berry Java), accessible vibrant Run button pill (`background` + icon tint on hover), crisp Light/Dark editor tokens, and `Lexend` + relaxed line-height adaptation under `[data-comfort="true"]`.
- [ ] **Step 3: Polish `ToastNotification.css`, `templates.css` & `tutorials.css`**
  Align toast surface, modal headers, active filter chips, difficulty badges, and card shadows with the cohesive Soft Luminous palette + Reading Comfort typography spacing across Light and Dark themes.
- [ ] **Step 4: Run full automated checks (`legacy-scan`, `npm audit`, `npm run build`, Node & Python tests)**

---

### Task 5: Live Chromium Visual & Functional Verification

- [ ] **Step 1: Start `npm run preview -- --port 4173 --strictPort` daemon**
- [ ] **Step 2: Verify via `browser` subagent (`Model: "flash"`)**
  Verify 0 console/page/network errors, **visible `.category-icon-pod` badges (> 0)** in the toolbox, crisp flyout drawer rendering (`top: 0` alignment), **Reading Comfort (`data-comfort="true"`)** toggle & live `Lexend` font shift, Soft Luminous Light & Dark modes, clean non-orb language switching loader, Code Panel Web Worker execution, and Templates/Tutorials dialogs. Capture Light & Dark screenshots and inspect them directly.
- [ ] **Step 3: Stop preview daemon and finalize**
