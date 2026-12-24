// src/themes/glassHorizonTheme.js
import * as Blockly from 'blockly';
import {
  SUITES,
  UNIVERSAL_MODULES,
  PYTHON_MODULES,
  JAVA_MODULES,
  JAVASCRIPT_MODULES,
  STAGE_PLAYGROUND_MODULES,
} from '../toolbox/suites.js';
import { getToolboxThemesFromCss, resolveCategoryStudioColor } from './toolboxTheme.js';
import { STUDIO_STYLE_HEX, resolveCategorySpec } from './categoryPalette.js';
import { mixHexColors } from '../utils/colorUtils.js';

function getVar(name, fallback) {
  if (typeof window === 'undefined' || !document?.documentElement) return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name);
  return v && v.trim().length ? v.trim() : fallback;
}

function makeBlockTrio(primaryHex) {
  const safeHex = typeof primaryHex === 'string' && primaryHex.startsWith('#') ? primaryHex : '#4D7CE8';
  return {
    colourPrimary: safeHex,
    // Lighter soft inlay tone for docked shadow tiles
    colourSecondary: mixHexColors(safeHex, '#FFFFFF', 0.22),
    // Crisp top-left specular bevel highlight edge
    colourTertiary: mixHexColors(safeHex, '#FFFFFF', 0.36),
  };
}

export function getGlassHorizonTheme() {
  const primary = getVar('--primary-500', '#4D7CE8');
  const bg = getVar('--workspace-bg', '#F7F8FC');
  const toolboxBg = getVar('--toolbox-bg', '#F3F5FA');
  const flyoutBg = getVar('--flyout-bg', '#EFF3FA');
  const toolboxFg = getVar('--toolbox-fg', '#132033');
  const isComfort =
    typeof document !== 'undefined' && document.documentElement.getAttribute('data-comfort') === 'true';
  const isDark =
    typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark';

  const toolboxPalette = getToolboxThemesFromCss().light;
  const categoryStyles = {};
  const blockStyles = {};
  const slugify = (str) => str.toLowerCase().replace(/\s+/g, '_').replace(/[&/]/g, 'and');

  SUITES.forEach((suite) => {
    if (!suite || typeof suite !== 'object' || !suite.themeKey || !Array.isArray(suite.modules)) {
      return;
    }
    const suiteKey = suite.themeKey;
    const suitePalette = toolboxPalette[suiteKey] || {};
    const suiteColour = suitePalette.primary || primary;

    categoryStyles[`${suiteKey}_category`] = { colour: suiteColour };
    blockStyles[`${suiteKey}_blocks`] = makeBlockTrio(suitePalette.block || suiteColour);

    suite.modules.forEach((mod) => {
      if (!mod || !mod.name) return;
      const modSlug = slugify(mod.name);
      const subPalette = (suitePalette.submodules && suitePalette.submodules[mod.name]) || {};
      const subColour = subPalette.primary || resolveCategoryStudioColor(mod.name);

      categoryStyles[`${suiteKey}_${modSlug}_category`] = { colour: subColour };
      blockStyles[`${suiteKey}_${modSlug}_blocks`] = makeBlockTrio(subPalette.block || subColour);
    });
  });

  // Register every module category/block style across Python, Java, JS, Stage, and Universal modules
  const allModules = [
    ...UNIVERSAL_MODULES,
    ...STAGE_PLAYGROUND_MODULES,
    ...PYTHON_MODULES,
    ...JAVA_MODULES,
    ...JAVASCRIPT_MODULES,
  ];
  allModules.forEach((mod) => {
    if (!mod || !mod.name) return;
    const modSlug = slugify(mod.name);
    const themeKey = mod.themeKey || 'essentials';
    const spec = resolveCategorySpec(mod.name);
    const modColour = spec.hex || resolveCategoryStudioColor(mod.name);

    categoryStyles[`${themeKey}_${modSlug}_category`] = { colour: modColour };
    blockStyles[`${themeKey}_${modSlug}_blocks`] = makeBlockTrio(modColour);
  });

  // Core built-in & unified cohesive block styles aligned 1:1 with toolbox icons
  categoryStyles['variables_category'] = { colour: STUDIO_STYLE_HEX.variable_blocks };
  categoryStyles['variable_category'] = { colour: STUDIO_STYLE_HEX.variable_blocks };
  categoryStyles['logic_category'] = { colour: STUDIO_STYLE_HEX.logic_blocks };
  categoryStyles['math_category'] = { colour: STUDIO_STYLE_HEX.math_blocks };
  categoryStyles['text_category'] = { colour: STUDIO_STYLE_HEX.text_blocks };
  categoryStyles['loop_category'] = { colour: STUDIO_STYLE_HEX.loop_blocks };
  categoryStyles['list_category'] = { colour: STUDIO_STYLE_HEX.list_blocks };
  categoryStyles['procedure_category'] = { colour: STUDIO_STYLE_HEX.procedure_blocks };

  blockStyles['variable_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.variable_blocks);
  blockStyles['variable_dynamic_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.variable_blocks);
  blockStyles['variables_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.variable_blocks);
  blockStyles['loop_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.loop_blocks);
  blockStyles['logic_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.logic_blocks);
  blockStyles['math_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.math_blocks);
  blockStyles['text_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.text_blocks);
  blockStyles['list_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.list_blocks);
  blockStyles['procedure_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.procedure_blocks);
  blockStyles['dict_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.dict_blocks);
  blockStyles['oop_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.oop_blocks);
  blockStyles['io_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.io_blocks);
  blockStyles['stage_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.stage_blocks);
  blockStyles['sensor_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.sensor_blocks);
  blockStyles['colour_blocks'] = makeBlockTrio(STUDIO_STYLE_HEX.dict_blocks);

  const scrollbarColour = isDark ? 'rgba(226, 232, 240, 0.16)' : 'rgba(19, 32, 51, 0.16)';

  return Blockly.Theme.defineTheme('glassHorizon', {
    base: Blockly.Themes.Classic,
    componentStyles: {
      workspaceBackgroundColour: bg,
      toolboxBackgroundColour: toolboxBg,
      toolboxForegroundColour: toolboxFg,
      flyoutBackgroundColour: flyoutBg,
      flyoutForegroundColour: toolboxFg,
      flyoutOpacity: 0.98,
      scrollbarColour,
      scrollbarOpacity: 0.25,
      insertionMarkerColour: primary,
      insertionMarkerOpacity: 0.4,
    },
    fontStyle: {
      family: isComfort
        ? 'Lexend, "Plus Jakarta Sans", sans-serif'
        : '"Plus Jakarta Sans", Inter, sans-serif',
      weight: '600',
      size: isComfort ? 13 : 12.5,
    },
    categoryStyles,
    blockStyles,
  });
}

const glassHorizonTheme = getGlassHorizonTheme();
export default glassHorizonTheme;
