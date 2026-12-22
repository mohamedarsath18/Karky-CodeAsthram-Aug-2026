# Floating Island Atelier — Design Specification

**Date:** 2026-12-22  
**Status:** Approved (`layout-and-icons-v2.html`)  
**Scope:** Full UI layout overhaul, custom duotone SVG icon system, and integrated Code + Console floating inspector for CodeAsthram.

## 1. Intent & Aesthetic Goal
Replace the generic boxed 2018 IDE wrapper (solid top navbar wall, full-height left sidebar slab, overlapping floating code card, and monochrome thin-outline Feather/Lucide icons) with a spacious, modern, student-centered **"Floating Island Atelier"**:
- **Edge-to-edge architectural canvas:** Full-bleed viewport canvas anchored by `StudioBackdrop` geometric ribbons, concentric compass arcs, and faceted shapes flowing seamlessly behind detached glass islands.
- **Detached floating frosted islands:** Top floating pills (Brand/Partner, Language switcher, Quick-Learn & Run Hero pill), a detached rounded left category palette (`228px` with clear margins on all four sides), a detached center-bottom studio dock (`StudioDock`), and a detached right Code + Console inspector drawer (`CodePanel`).
- **Vivid Duotone Filled Icons everywhere:** Zero 1px monochrome black/white wireframe icons in toolbars, docks, category pods, or inspector controls. Every icon renders as a custom two-tone colored geometric vector badge paired with clear labels on hero/file tools so students never decode unlabeled mystery icons.
- **Unified Light, Dark & Reading Comfort support:** High contrast (`>= 4.5:1` text, `>= 3:1` UI boundaries), `@media (prefers-reduced-motion: reduce)`, `@media (forced-colors: active)`, and zero `modern-web-guidance legacy-scan` findings.

## 2. Core Components & Architecture

### A. Bespoke Duotone Icon System (`src/components/icons/StudioIcons.jsx` & `src/utils/toolboxIconInjector.js`)
- **`StudioIcons.jsx`**: Exports custom multi-layered two-tone SVG icon components (`RunIcon`, `TemplatesIcon`, `TutorialsIcon`, `CodeIcon`, `ConsoleIcon`, `NewFileIcon`, `SaveIcon`, `LoadIcon`, `CameraIcon`, `ShortcutsIcon`, `ComfortIcon`, `ThemeSunIcon`, `ThemeMoonIcon`, `CopyIcon`, `CheckIcon`, `DownloadIcon`, `CloseIcon`, `ExpandIcon`, `CollapseIcon`, `SearchBlocksIcon`, `VariablesIcon`, `MathIcon`, `LoopsIcon`, etc.).
- **Category Duotone SVGs (`src/utils/toolboxIconInjector.js`)**: Replaces the single-color `<img src="/assets/icons/*.svg">` + `brightness(0) invert(1)` filter approach with a curated multi-tone inline SVG registry (`renderDuotoneCategorySvg`) covering every toolbox category across Python, JavaScript, and Java (falling back cleanly to dual-tone geometry for any custom module slug) so category pods always display rich, multi-tone color artwork in both Light and Dark themes.

### B. Floating Top Islands (`src/components/Toolbar.jsx` & `Toolbar.css`)
- Replace the solid spanning top bar with a transparent floating top rail (`pointer-events: none` wrapper, `pointer-events: auto` glass pill islands):
  1. **Left Brand Island:** CodeAsthram wordmark + Karky Academy badge in a frosted capsule.
  2. **Center Language Island:** Pill-group switcher (`Python`, `JavaScript`, `Java`) replacing plain dropdown box styling (preserving accessible `role="radiogroup"` / keyboard navigation & transition overlay).
  3. **Right Hero Action Island:** Labeled colorful pills for **Templates**, **Tutorials**, **Code/Console toggle**, and a prominent emerald **Run** capsule button (`Ctrl+Enter`).

### C. Detached Left Toolbox Island & Flyout (`src/styles/toolbox.css` & `src/toolbox/toolbox.jsx`)
- Float `.blocklyToolbox` inset cleanly (`top: 12px`, `left: 16px`, `bottom: 18px`, `width: 224px`, `border-radius: 20px`) with frosted translucency (`backdrop-filter: blur(18px)`), multi-layer elevation shadow, and subtle inner specular border so the studio backdrop wraps visibly around and behind it.
- Keep category labels visible beside vibrant duotone category pods; refine active selection pill (`box-shadow` + accent bar) and responsive width behavior (`<= 820px` collapsible/compact).
- Align `.blocklyFlyout` smoothly next to the detached toolbox (`margin`/rounded clipping aesthetic) and remove redundant Blockly `"Variables"` collision if `suites.js` already provides `"Variables"` cleanly—wait: keep built-in dynamic Blockly `VARIABLE` flyout *or* ensure only one clean `"Variables"` entry appears in each language toolbox without breaking existing variable-creation blocks! (Verify `VARIABLE` vs `essentials_var_set` before altering toolbox entries.)

### D. Bottom-Center Studio Command Dock (`src/components/StudioDock.jsx`)
- Move secondary workspace actions (**New**, **Save**, **Load**, **Snapshot**, **Shortcuts**, **Reading Comfort**, **Light/Dark Theme**) into a Figma/Playgrounds-style floating pill dock centered cleanly at the bottom of `.blockly-container`.
- Include concise text labels on File controls (**New**, **Save**, **Open**) and crisp duotone badges + tooltips/roving tabindex across all dock buttons, plus compact canvas zoom/fit controls integrated unobtrusively so the bottom dock never collides with Blockly's trash/zoom widgets or onboarding card.

### E. Dual-Tab Floating Inspector (`src/components/CodePanel.jsx` & `src/CodePanel.css`)
- Upgrade `.code-panel` into a sleek rounded frosted island (`top: 12px`, `right: 16px`, `bottom: 84px`, `border-radius: 20px`) with an accessible `tablist` (`Code` | `Console`) inside its header:
  - **Code tab:** Language crest (`script.py` / `script.js` / `Main.java`), copy/download/run/collapse actions with duotone icons, Prism-highlighted code, and click-to-trace block highlighting.
  - **Console tab:** Inline live execution status pill (`Running` / `Success` / `Error`), formatted terminal output/errors, quick re-run, and an **Expand Modal** button (`CodeExecutionModal`) when students inspect plots/images or interactive input prompts.

### F. Clean Blockly Built-In Controls & Responsive Polish (`src/styles.css`, `src/styles/templates.css`, `src/styles/tutorials.css`)
- Position Blockly's zoom controls and trashcan cleanly above/away from the bottom-center `StudioDock` (bottom-right inset) and style them softly to blend with Light/Dark glass themes instead of stark grey sprites.
- Keep `WorkspaceOnboarding` centered cleanly in the open canvas between the detached toolbox and right area (`560px` and `820px` responsive bounds intact).

## 3. Non-Goals & Constraints
- Do not change Blockly XML serialization, code generators, offline execution semantics, or existing keyboard shortcuts (`Ctrl/Cmd+Enter`, `Ctrl/Cmd+K`, `Ctrl/Cmd+B`).
- Keep `npm test`, `npm run build`, `npm audit` (0 vulnerabilities), and `modern-web-guidance legacy-scan src --json` (0 findings) passing.
