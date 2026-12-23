import { resolveBlockStyleForType } from '../themes/blockColorHarmonizer.js';
import {
  UNIVERSAL_MODULES,
  PYTHON_MODULES,
  JAVA_MODULES,
  JAVASCRIPT_MODULES,
  STAGE_PLAYGROUND_MODULES,
  CORE_UNIVERSAL_MODULE_NAMES,
  CORE_LANGUAGE_MODULE_NAMES,
} from './suites.js';

const slugify = (str) => str.toLowerCase().replace(/\s+/g, '_').replace(/[&/]/g, 'and');

const textShadow = (TEXT = 'hello') => ({ shadow: { type: 'text', fields: { TEXT } } });
const numShadow = (NUM = 0) => ({ shadow: { type: 'math_number', fields: { NUM } } });

/**
 * Default flyout shadow pills so blocks drop onto the canvas with friendly sample values
 * instead of blank empty sockets.
 */
const DEFAULT_FLYOUT_INPUTS = {
  // Console & I/O
  text_print: { TEXT: textShadow('Hello, CodeAsthram!') },
  text_print_fstring: { BASE: textShadow('Score: {}') },
  essentials_log: { MESSAGE: textShadow('System ready') },
  essentials_safe_input: { PROMPT: textShadow('Enter a value: ') },
  essentials_input_raw: { PROMPT: textShadow('Enter input: ') },
  js_console_log: { TEXT: textShadow('Hello JS!') },
  js_console_error: { TEXT: textShadow('Something went wrong') },
  js_prompt_input: { TEXT: textShadow('Your name?') },
  js_alert: { TEXT: textShadow('Done!') },
  java_print: { TEXT: textShadow('Hello Java!') },
  java_printf: { FORMAT: textShadow('Value: %d%n'), ARGS: numShadow(42) },

  // Text
  text_length: { VALUE: textShadow('Asthram') },
  text_transform: { TEXT: textShadow('hello world') },
  text_is_empty: { VALUE: textShadow('') },
  text_search: { HAYSTACK: textShadow('CodeAsthram'), NEEDLE: textShadow('Code') },
  text_replace: { TEXT: textShadow('hello world'), FROM: textShadow('world'), TO: textShadow('student') },
  text_split_join: { INPUT: textShadow('a,b,c'), DELIMITER: textShadow(',') },
  text_substring: { STRING: textShadow('CodeAsthram'), AT1: numShadow(1), AT2: numShadow(4) },
  java_string_contains: { TEXT: textShadow('CodeAsthram'), SUB: textShadow('Asthram') },
  java_string_split: { TEXT: textShadow('a,b,c'), DELIM: textShadow(',') },

  // Math
  essentials_num_arithmetic: { A: numShadow(10), B: numShadow(5) },
  js_math_arithmetic: { A: numShadow(10), B: numShadow(5) },
  essentials_math_unary: { NUM: numShadow(16) },
  essentials_num_minmax: { A: numShadow(4), B: numShadow(9) },
  essentials_num_clamp: { NUM: numShadow(15), MIN: numShadow(0), MAX: numShadow(10) },
  essentials_num_random: { A: numShadow(1), B: numShadow(10) },
  java_math_pow: { BASE: numShadow(2), EXP: numShadow(3) },
  java_math_sqrt: { NUM: numShadow(25) },

  // Logic
  essentials_compare: { A: numShadow(10), B: numShadow(5) },
  logic_compare: { A: numShadow(10), B: numShadow(5) },
  js_logic_compare: { A: numShadow(10), B: numShadow(5) },

  // Loops
  controls_repeat_ext: { TIMES: numShadow(5) },
  controls_for: { FROM: numShadow(1), TO: numShadow(10), BY: numShadow(1) },
  js_for_loop: { FROM: numShadow(0), TO: numShadow(5), STEP: numShadow(1) },
  java_for_loop: { FROM: numShadow(0), TO: numShadow(5), BY: numShadow(1) },

  // Stage & Turtle
  turtle_move_turn: { VALUE: numShadow(60) },
  turtle_goto: { X: numShadow(0), Y: numShadow(0) },
  turtle_pen_size: { WIDTH: numShadow(3) },
  turtle_pen_color: { COLOR: textShadow('#E05279') },
  stage_say: { TEXT: textShadow('Ready!') },
  stage_metric: { LABEL: textShadow('Score'), VALUE: numShadow(100) },
};

const getLanguageSpecificModules = (language) => {
  switch (language) {
    case 'python':
      return PYTHON_MODULES;
    case 'java':
      return JAVA_MODULES;
    case 'javascript':
      return JAVASCRIPT_MODULES;
    default:
      return PYTHON_MODULES;
  }
};

const renderModules = (modules) => {
  return modules.flatMap((module) => {
    const moduleSlug = slugify(module.name);
    const themeKey = module.themeKey;
    const categoryStyle = `${themeKey}_${moduleSlug}_category`;
    const blockStyle = `${themeKey}_${moduleSlug}_blocks`;

    return [
      {
        kind: 'category',
        name: module.name,
        categorystyle: categoryStyle,
        'css-container': `module-${moduleSlug}`,
        contents: (module.blocks || []).map((b) => {
          const item = {
            kind: 'block',
            type: b.type,
            blockstyle: resolveBlockStyleForType(b.type) || blockStyle,
          };
          const defaultInputs = DEFAULT_FLYOUT_INPUTS[b.type];
          if (defaultInputs) {
            item.inputs = defaultInputs;
          }
          return item;
        }),
      },
      { kind: 'sep' },
    ];
  });
};

export const getToolboxConfig = (currentLanguage = 'python', options = {}) => {
  const proMode = Boolean(options?.proMode);
  const allLangModules = getLanguageSpecificModules(currentLanguage);

  // JavaScript & Java use clean native-idiomatic modules (zero redundant generic Universal blocks)
  const isNativeLang = currentLanguage === 'javascript' || currentLanguage === 'java';

  if (!proMode) {
    const universalCore = isNativeLang
      ? []
      : UNIVERSAL_MODULES.filter((m) => CORE_UNIVERSAL_MODULE_NAMES.has(m.name));
    const allowedLangNames = CORE_LANGUAGE_MODULE_NAMES[currentLanguage] || new Set();
    const langCore = allLangModules.filter((m) => allowedLangNames.has(m.name));

    return {
      kind: 'categoryToolbox',
      contents: [
        {
          kind: 'search',
          name: 'Search',
          'css-label': 'toolbox-search-label',
        },
        { kind: 'sep' },
        {
          kind: 'category',
          name: 'Variables',
          custom: 'VARIABLE',
          categorystyle: 'variables_category',
        },
        {
          kind: 'sep',
          'css-container': 'section-divider-universal',
          'css-label': 'Core Building Blocks',
        },
        ...renderModules(universalCore),
        ...renderModules(langCore),
        {
          kind: 'sep',
          'css-container': 'section-divider-language',
          'css-label': 'Interactive Stage',
        },
        ...renderModules(STAGE_PLAYGROUND_MODULES),
      ],
    };
  }

  // Pro Mode: Python gets full Universal + Python Pro libraries; JS/Java get full native modules + Stage
  const proUniversal = isNativeLang ? [] : UNIVERSAL_MODULES;

  return {
    kind: 'categoryToolbox',
    contents: [
      {
        kind: 'search',
        name: 'Search',
        'css-label': 'toolbox-search-label',
      },
      { kind: 'sep' },
      {
        kind: 'category',
        name: 'Variables',
        custom: 'VARIABLE',
        categorystyle: 'variables_category',
      },
      ...(proUniversal.length > 0
        ? [
            {
              kind: 'sep',
              'css-container': 'section-divider-universal',
              'css-label': 'Universal Fundamentals',
            },
            ...renderModules(proUniversal),
          ]
        : []),
      ...(allLangModules.length > 0
        ? [
            {
              kind: 'sep',
              'css-container': 'section-divider-language',
              'css-label': `${currentLanguage.charAt(0).toUpperCase() + currentLanguage.slice(1)} Studio`,
            },
            ...renderModules(allLangModules),
          ]
        : []),
      { kind: 'sep', 'css-container': 'section-divider-language', 'css-label': 'Interactive Stage' },
      ...renderModules(STAGE_PLAYGROUND_MODULES),
    ],
  };
};

export const MASTER_TOOLBOX_CONFIG = getToolboxConfig();
