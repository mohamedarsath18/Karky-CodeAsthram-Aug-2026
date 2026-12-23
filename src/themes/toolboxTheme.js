// src/themes/toolboxTheme.js
import { SUITES, UNIVERSAL_MODULES, PYTHON_MODULES, JAVA_MODULES, JAVASCRIPT_MODULES } from "../toolbox/suites.js";
import { adjustColor, hexToHsl } from "../utils/colorUtils.js";
import { resolveCategorySpec, STUDIO_STYLE_HEX } from "./categoryPalette.js";

const getCssVar = (name, fallback = "") => {
  if (typeof window === "undefined" || !document?.documentElement) return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
};

const getReadableText = (bgHex) => {
  const textDefault = getCssVar("--text", "#132033");
  const textWhite = getCssVar("--text-white", "#FFFFFF");
  try {
    const { l } = hexToHsl(bgHex);
    return l < 58 ? textWhite : textDefault;
  } catch {
    return textWhite;
  }
};

export function resolveCategoryStudioColor(labelOrSlug) {
  return resolveCategorySpec(labelOrSlug).hex || STUDIO_STYLE_HEX.variable_blocks;
}

const buildBasePaletteFromCss = () => {
  const primary = getCssVar("--studio-cobalt", "#4D7CE8");
  const base = {
    variables: "#4D7CE8",
    functions: "#DC5878",
    logic: "#249E8E",
    math: "#8666E3",
    text: "#2CA572",
    loops: "#E37A56",
    lists: "#3690D9",
    dicts: "#D98C3E",
    sets: "#3D9A8B",
    default: primary,
  };

  SUITES.forEach((suite, idx) => {
    if (!suite || typeof suite !== "object") return;
    const themeKey = suite.themeKey || `suite_${idx}`;
    if (!base[themeKey]) {
      base[themeKey] = resolveCategoryStudioColor(themeKey, idx);
    }
  });

  return base;
};

const generateFullPalette = (basePalette) => {
  const fullPalette = {};
  const slugify = (str) => str.toLowerCase().replace(/\s+/g, "_").replace(/[&/]/g, "and");

  SUITES.forEach((suite, suiteIdx) => {
    if (!suite || typeof suite !== "object") return;
    const themeKey = suite.themeKey || `suite_${suiteIdx}`;
    const primaryColor = basePalette[themeKey] || basePalette.default;
    const suiteColors = {
      primary: primaryColor,
      block: primaryColor,
      dark: adjustColor(primaryColor, { lightness: -18 }),
      contrastText: getReadableText(primaryColor),
      submodules: {},
    };
    if (Array.isArray(suite.modules)) {
      suite.modules.forEach((mod, index) => {
        if (!mod || typeof mod !== "object") return;
        const modName = mod.name || `module_${index}`;
        const modColor = resolveCategoryStudioColor(modName, index);
        suiteColors.submodules[modName] = {
          primary: modColor,
          block: modColor,
          dark: adjustColor(modColor, { lightness: -18 }),
          contrastText: getReadableText(modColor),
        };
      });
    }
    fullPalette[themeKey] = suiteColors;
  });

  // Ensure every module across Universal, Python, Java, and JS resolves its own harmonious hue
  const allModules = [...UNIVERSAL_MODULES, ...PYTHON_MODULES, ...JAVA_MODULES, ...JAVASCRIPT_MODULES];
  allModules.forEach((mod, idx) => {
    if (!mod || !mod.name) return;
    const themeKey = mod.themeKey || "essentials";
    const modColor = resolveCategoryStudioColor(mod.name, idx);
    if (!fullPalette[themeKey]) {
      fullPalette[themeKey] = {
        primary: modColor,
        block: modColor,
        dark: adjustColor(modColor, { lightness: -18 }),
        contrastText: getReadableText(modColor),
        submodules: {},
      };
    }
    fullPalette[themeKey].submodules[mod.name] = {
      primary: modColor,
      block: modColor,
      dark: adjustColor(modColor, { lightness: -18 }),
      contrastText: getReadableText(modColor),
    };
    fullPalette[slugify(mod.name)] = {
      primary: modColor,
      block: modColor,
      dark: adjustColor(modColor, { lightness: -18 }),
      contrastText: getReadableText(modColor),
    };
  });

  fullPalette.variables = { primary: basePalette.variables, contrastText: getReadableText(basePalette.variables) };
  fullPalette.functions = { primary: basePalette.functions, contrastText: getReadableText(basePalette.functions) };

  return fullPalette;
};

const currentBase = buildBasePaletteFromCss();
export const themes = {
  light: generateFullPalette(currentBase),
  dark: generateFullPalette(currentBase),
};

export const getToolboxThemesFromCss = () => {
  const base = buildBasePaletteFromCss();
  return {
    light: generateFullPalette(base),
    dark: generateFullPalette(base),
  };
};
