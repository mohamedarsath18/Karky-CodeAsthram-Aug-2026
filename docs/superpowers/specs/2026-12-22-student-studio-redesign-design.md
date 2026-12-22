# CodeAsthram Soft Luminous Studio Redesign — Design Spec

**Date:** 2026-12-22
**Branch / Target Workspace:** `d:\Dec-Dev\Karky-CodeAsthram-Aug-2026`
**Design Direction:** Pleasant, Soft & Colorful Student Studio (`thrasos` lean block geometry + Soft Luminous OKLCH palette + optional Student Reading Comfort preset)

---

## 1. Intent & Why

Students spend long sessions reading block text, debugging logic, and inspecting generated Python, JavaScript, and Java code. The existing interface has three concrete issues:
1. **Hidden category icon pods:** Blockly v13 renders `.blocklyToolbox` and `.blocklyToolboxSelected`, while `BlocklyEditor.jsx` and `toolbox.css` still query legacy `.blocklyToolboxDiv` and `.blocklyToolboxCategorySelected` selectors—leaving all 39 colored SVG category icons invisible.
2. **Dated, washed-out blocks:** `BlocklyEditor.jsx` uses the sharp `geras` renderer, while `toolboxTheme.js` adds `+15` lightness and `glassHorizonTheme.js` blends secondary/tertiary colors toward white (`alpha(..., 0.8)`), washing out block colors and weakening white-text readability.
3. **Cold chrome & generic AI artifacts:** Harsh dark contrast and spinning neon-ring loader (`WorkspaceTransitionLoader.jsx`) feel technical and robotic rather than inviting, soft, colorful, and built for learners.

The goal is a **warm, soft, genuinely colorful, student-centered visual coding studio** that preserves lean crisp puzzle shapes (explicitly **not** oversized Scratch bubbles) and removes all generic neon/glow UI clichés.

---

## 2. Goals, Non-Goals & Constraints

### Goals
- Keep **lean geometric puzzle silhouettes** using Blockly’s **`thrasos`** renderer across workspace and flyout.
- Implement a **Soft Luminous OKLCH-calibrated color system** across all block categories (`Variables`, `Loops`, `Logic`, `Math`, `Text`, `Lists`, `Functions`, and all Python/JS/Java domain suites like Data Science, Web, OOP, Concurrency, Files), with deterministic darker `colourSecondary` and `colourTertiary` edges (never white-washed).
- Guarantee crisp block readability (`Plus Jakarta Sans` + adaptive `#FFFFFF` vs. `#132033` text ink computed from color lightness) and glare-free Light (`#F7F8FC`) / Dark (`#131A28`) canvases.
- Restore and color-coordinate all **39 toolbox SVG icon pods** and active category highlights (`toolbox.css`, `toolboxIconInjector.js`, `BlocklyEditor.jsx`).
- Add an optional toolbar **Reading Comfort** toggle (`data-comfort="true"`, persisted in `localStorage`) that switches UI & blocks to `Lexend`, opens line height (`1.65`) & tracking (`+0.02em`), and softens block fills into **Soft Sorbet Daylight** matte tints with `#132033` dark ink.
- Replace the spinning neon orb in `WorkspaceTransitionLoader` and modernize interactive feedback with crisp, playful, non-gimmicky micro-interactions (`scale` press feedback, clean insertion markers, colorful studio accents, celebratory yet understated execution feedback).

### Non-Goals
- Do **not** switch to `zelos` (rounded Scratch blocks).
- Do **not** alter block schemas, code generators (`python`/`javascript`/`java`), execution runners, or HTML sanitization logic.
- Do **not** invent heavy particle effects, AI spark icons, neon glow shadows, or hardcoded root `font-size` overrides.

### Technical Constraints
- Maintain the `.blocklyToolbox` / `.blocklyToolboxDiv` absolute positioning contract (`docs/TOOLBOX_BLOCK_RENDERING_FIX.md`) so the flyout and canvas remain anchored at `top: 0`.
- Comply with **Modern Web Guidance** (`color-scheme`, `<meta name="text-scale" content="scale">`, `:focus-visible`, `@media (prefers-reduced-motion: ...)`, `@media (forced-colors: active)`, `scrollbar-color`, `0` `legacy-scan` findings).
- Preserve `0` `npm audit` vulnerabilities, passing `vite build`, existing Node/Python runtime tests, and clean live browser behavior.

---

## 3. Chosen Architecture & Visual System

### 3.1 Color System & Tokens (`src/styles/theme_variables.css`, `src/themes/toolboxTheme.js`, `src/themes/glassHorizonTheme.js`)
- **Primary Palette ("Soft Luminous Studio"):** Keyed by **normalized category slug / module name** (iterating across `UNIVERSAL_MODULES`, `PYTHON_MODULES`, `JAVA_MODULES`, `JAVASCRIPT_MODULES`, and built-in Blockly style keys—NOT collapsed via `suite.themeKey: "essentials"`), calibrated in OKLCH (`L ~ 0.56–0.65`, controlled chroma `C ~ 0.11–0.15`):
  - **Variables & Basics** (`variables`, `variables_and_types`, `basics_and_types`): Periwinkle Cobalt `#4D7CE8` (border `#2A4FA8`)
  - **Loops & Control** (`loops`, `control_and_loops`, `concurrency`, `async_and_exceptions`, `comprehensions`): Apricot Coral `#E37A56` (border `#A34A2C`)
  - **Logic & Decisions** (`logic`, `if_else`, `operators_and_logic`, `exceptions_and_utilities`): Lagoon Mint `#249E8E` (border `#136157`)
  - **Math & Algorithms** (`math`, `sorting`, `numpy`, `scikit_learn`, `tools`): Soft Iris `#8666E3` (border `#5439A3`)
  - **Text & Communication** (`text`, `files`, `io_and_system`, `console_and_io`, `requests`): Meadow Mint `#2CA572` (border `#166644`)
  - **Lists, Arrays & Data** (`lists`, `arrays_and_lists`, `arrays_and_methods`, `tuples`, `pandas`, `matplotlib`): Cerulean Sky `#3690D9` (border `#1B598F`)
  - **Functions & Graphics** (`functions`, `functions_and_scope`, `methods_and_functions`, `graphics`): Rose Berry `#DC5878` (border `#932D46`)
  - **Dictionaries, Objects & Classes** (`dictionaries`, `objects_and_json`, `classes`, `oop_and_classes`, `sets`, `maps_and_sets`): Warm Honey-Ochre `#D98C3E` (border `#93581C`), Sea Sage `#3D9A8B`, and Cornflower Indigo `#5D7EE5`
- **Built-in Blockly Style Keys:** `glassHorizonTheme.js` registers all standard Blockly style keys (`variable_blocks`, `variable_dynamic_blocks`, `loop_blocks`, `logic_blocks`, `math_blocks`, `text_blocks`, `list_blocks`, `procedure_blocks`, `colour_blocks`) alongside every module-slug style (`module_<slug>_blocks` / `<themeKey>_<slug>_category`).
- **Reading Comfort Preset (`Soft Sorbet Daylight` when `data-comfort="true"`):**
  - Works orthogonally alongside both **Light** (`#F7F8FC`) and **Dark** (`#111723`) canvases.
  - Maps each category above to soft high-chroma sorbet tints (`#A5C6FC`, `#FCC0A5`, `#93E2D2`, `#CAB8FC`, `#9BE4BC`, `#98D5FA`, `#FCAEC2`, `#FAD6A5`, `#A7E0D6`) with darker category-matched borders and `#132033` deep navy text inside blocks and pills.
  - HTML UI surfaces (`CodePanel`, modals, tutorials, toolbox labels) switch to `Lexend` + `line-height: 1.65` + `letter-spacing: 0.02em`, while Blockly SVG blocks switch `fontStyle.family` to `Lexend` **without** injecting SVG `letter-spacing` so `thrasos` input bounds stay exact.

### 3.2 Centralized Runtime Block Style Mapping (`src/themes/applySemanticBlockStyles.js`, `src/components/BlocklyEditor.jsx`)
Because ~1,000 block definitions across `src/modules/**` hardcode `"colour"` / `this.setColour(...)` (which would otherwise override `Blockly.Theme`), we will **leave all ~60 module definition files untouched** and install an idempotent centralized runtime binder called right after block modules load:
- Builds a `Map<blockType, styleKey>` from `[...UNIVERSAL_MODULES, ...PYTHON_MODULES, ...JAVA_MODULES, ...JAVASCRIPT_MODULES]` plus built-in Blockly block types (`controls_if`, `controls_repeat_ext`, `math_number`, `text`, `variables_set`, `procedures_defnoreturn`, etc.).
- Wraps each mapped `Blockly.Blocks[type].init` once so immediately after `origInit.call(this)`, it invokes `this.setStyle(styleKey)`—removing static hardcoded colors so `workspace.setTheme(getGlassHorizonTheme())` updates all blocks live across Dark/Light and Reading Comfort toggles without modifying block schemas or generators.

### 3.3 Typography & Readability (`index.html`, `src/styles.css`, `src/utils/theme.js`)
- Load `Plus Jakarta Sans`, `Lexend`, and `JetBrains Mono` in `index.html`; add `<meta name="text-scale" content="scale" />` (never overriding root `:root`/`html` `font-size`).
- Update `src/utils/theme.js` to manage both theme (`light` / `dark`) and `readingComfort` (`localStorage` key `'python-pop-comfort'`, setting `data-comfort="true"` on `<html>` + dispatching `'python-pop-theme-change'` so Blockly dynamically swaps themes + fonts live).

### 3.4 Liveliness Without AI Clichés (`WorkspaceTransitionLoader`, `Toolbar`, `CodePanel`, `CodeExecutionModal`)
- **`Toolbar.jsx` & `Toolbar.css`:** Add a compact Reading Comfort button (book/type icon pill with `aria-pressed`) in the `Appearance` group; update the ambient constellation canvas colors to soft Periwinkle/Coral/Mint/Amber dots with gentle clarity.
- **`WorkspaceTransitionLoader.jsx` & `.css`:** Remove the glowing neon orb + ring animation; render a crisp studio card featuring the language badge, clean name/subtitle, and smooth colored horizontal indicator bar.
- **`CodePanel.jsx` & `.css` / `CodeExecutionModal`:** Style status badges, copy confirmation (`Copied!`), run button, and interactive feedback cleanly using soft luminous accents instead of neon cyan/emerald cyber glows.

---

### 3.3 Block Rendering, Adaptive Ink & Toolbox Icon Pods (`src/components/BlocklyEditor.jsx`, `src/styles/toolbox.css`, `src/utils/toolboxIconInjector.js`)
- Switch `renderer: "thrasos"` in `Blockly.inject(...)` with calm grid dots matched to Light (`rgba(51, 65, 85, 0.07)`) and Dark (`rgba(226, 232, 240, 0.07)`) canvases.
- Calibrate surfaces cleanly: Light Theme (`--bg-0: #F7F8FC`, `--surface-1: #FFFFFF`, `--surface-2: #EEF1F8`, `--toolbox-bg: #F3F5FA`, `--text: #132033`), Dark Theme (`--bg-0: #111723`, `--surface-1: #182132`, `--surface-2: #1F2A3E`, `--toolbox-bg: #131B29`, `--text: #EEF2F7`).
- Inject crisp adaptive block ink CSS tokens for `data-comfort="true"` (`#132033` deep navy ink + translucent light-tinted pills) and bright categories so text and dropdown pills always stay crisp.
- Update `BlocklyEditor.jsx` and `toolboxIconInjector.js` to resolve `.blocklyToolbox, .blocklyToolboxDiv` and `.blocklyToolboxSelected` cleanly so all 39 colored category SVG pods render on initial mount and after language switches, with `text-box: trim-both cap alphabetic` (gracefully degrading when unsupported) for flush icon-to-label alignment.

### 3.4 Typography & Readability (`index.html`, `src/styles.css`, `src/utils/theme.js`)
- Load `Plus Jakarta Sans`, `Lexend`, and `JetBrains Mono` in `index.html`; add `<meta name="text-scale" content="scale" />` (never overriding `:root`/`html` `font-size`).
- Update `src/utils/theme.js` to manage both `data-theme` (`light`/`dark`) and `data-comfort` (`"true"`/`null` persisted under `'python-pop-comfort'`), dispatching `'python-pop-theme-change'` whenever either setting changes so Blockly dynamically swaps themes + fonts live.

### 3.5 Liveliness Without AI Clichés (`WorkspaceTransitionLoader`, `Toolbar`, `CodePanel`, `CodeExecutionModal`)
- **Toolbar (`Toolbar.jsx`, `Toolbar.css`):** Add a crisp Reading Comfort toggle button (`aria-pressed={comfortMode}`) in the `Appearance` group; tune the ambient header canvas dots to soft Periwinkle, Coral, Mint, and Amber accents.
- **Language Transition (`WorkspaceTransitionLoader.jsx`, `.css`):** Remove the spinning neon orb/ring animation; render a warm, crisp studio badge card with the language mark, clean subtitle, and smooth colored horizontal progress pill.
- **Interactive Tactile Feedback (`CodePanel`, `CodeExecutionModal`):** Replace dark cyber-glow terminal status styles with crisp soft luminous badges, responsive tactile `scale` press states (guarded by `prefers-reduced-motion`), and warm student-friendly empty states.

## 4. Verification Plan (Post-Build)
1. `npx.cmd -y modern-web-guidance@latest legacy-scan src --json` (`0` findings).
2. `npm audit` (`0` vulnerabilities) & `npm run build` (clean bundle, chunking intact).
3. Existing Node & Python test suite (`scratch/test_*.js`, `blocks_runtime.py`).
4. Live Chromium verification across Light Mode, Dark Mode, **Soft Luminous Studio** blocks, **Reading Comfort (`Soft Sorbet`)** toggle, toolbox category icon pods rendering (`> 0` `.category-icon-pod` nodes), Code Panel syntax highlight + Web Worker execution, and Templates/Tutorials native `<dialog>` modals.
