// src/themes/glassHorizonTheme.js
import * as Blockly from 'blockly';
import { SUITES, UNIVERSAL_MODULES, PYTHON_MODULES, JAVA_MODULES, JAVASCRIPT_MODULES } from '../toolbox/suites.js';
import { getToolboxThemesFromCss, resolveCategoryStudioColor } from './toolboxTheme.js';
import { adjustColor } from '../utils/colorUtils.js';

function getVar(name, fallback) {
  if (typeof window === 'undefined' || !document?.documentElement) return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name);
  return v && v.trim().length ? v.trim() : fallback;
}

function makeBlockTrio(primaryHex) {
  const safeHex = typeof primaryHex === 'string' && primaryHex.startsWith('#') ? primaryHex : '#4D7CE8';
  return {
    colourPrimary: safeHex,
    colourSecondary: adjustColor(safeHex, { lightness: -9 }),
    colourTertiary: adjustColor(safeHex, { lightness: -18 }),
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

  // Register every module category/block style across Python, Java, JS, and Universal modules
  const allModules = [...UNIVERSAL_MODULES, ...PYTHON_MODULES, ...JAVA_MODULES, ...JAVASCRIPT_MODULES];
  allModules.forEach((mod, idx) => {
    if (!mod || !mod.name) return;
    const modSlug = slugify(mod.name);
    const themeKey = mod.themeKey || 'essentials';
    const modColour = resolveCategoryStudioColor(mod.name, idx);

    categoryStyles[`${themeKey}_${modSlug}_category`] = { colour: modColour };
    blockStyles[`${themeKey}_${modSlug}_blocks`] = makeBlockTrio(modColour);
  });

  // Core built-in Blockly category & block styles (used by JS/Python built-in blocks)
  categoryStyles['variables_category'] = { colour: '#4D7CE8' };
  categoryStyles['variable_category'] = { colour: '#4D7CE8' };
  categoryStyles['logic_category'] = { colour: '#249E8E' };
  categoryStyles['math_category'] = { colour: '#8666E3' };
  categoryStyles['text_category'] = { colour: '#2CA572' };
  categoryStyles['loop_category'] = { colour: '#E37A56' };
  categoryStyles['list_category'] = { colour: '#3690D9' };
  categoryStyles['procedure_category'] = { colour: '#DC5878' };

  blockStyles['variable_blocks'] = makeBlockTrio('#4D7CE8');
  blockStyles['variable_dynamic_blocks'] = makeBlockTrio('#4D7CE8');
  blockStyles['variables_blocks'] = makeBlockTrio('#4D7CE8');
  blockStyles['loop_blocks'] = makeBlockTrio('#E37A56');
  blockStyles['logic_blocks'] = makeBlockTrio('#249E8E');
  blockStyles['math_blocks'] = makeBlockTrio('#8666E3');
  blockStyles['text_blocks'] = makeBlockTrio('#2CA572');
  blockStyles['list_blocks'] = makeBlockTrio('#3690D9');
  blockStyles['procedure_blocks'] = makeBlockTrio('#DC5878');
  blockStyles['colour_blocks'] = makeBlockTrio('#D98C3E');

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
      size: isComfort ? 12.5 : 12,
    },
    categoryStyles,
    blockStyles,
  });
}

const glassHorizonTheme = getGlassHorizonTheme();
export default glassHorizonTheme;
