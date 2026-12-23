// Single source of truth for Glass Horizon category colors, block styles, and icon templates.

export const STUDIO_STYLE_HEX = {
  variable_blocks: '#5C7CFA', // Satin Indigo
  text_blocks: '#2BB673',     // Botanical Emerald
  math_blocks: '#845EF7',     // Velvet Iris
  logic_blocks: '#1EA896',    // Seafoam Lagoon
  loop_blocks: '#EC7A52',     // Apricot Coral
  procedure_blocks: '#E05279',// Rose Blossom
  list_blocks: '#3B8BEB',     // Sky Cerulean
  dict_blocks: '#D98C3E',     // Honey Amber
  oop_blocks: '#2E9E8B',      // Deep Sea Sage
  io_blocks: '#0E9AA7',       // Ocean Cyan
  stage_blocks: '#E05279',    // Rose Blossom
  sensor_blocks: '#0F9488',   // Lagoon Mint
};

const CATEGORY_SPEC_MAP = new Map([
  // Variables & Types
  ['variables', { style: 'variable_blocks', icon: 'variables' }],
  ['scope & types', { style: 'variable_blocks', icon: 'scope' }],
  ['types & casting', { style: 'variable_blocks', icon: 'scope' }],

  // Text
  ['text', { style: 'text_blocks', icon: 'text' }],
  ['strings', { style: 'text_blocks', icon: 'text' }],

  // Math & Numerical / ML
  ['math', { style: 'math_blocks', icon: 'math' }],
  ['numpy', { style: 'math_blocks', icon: 'numpy' }],
  ['scikit-learn', { style: 'math_blocks', icon: 'ai' }],
  ['ml (scikit-learn)', { style: 'math_blocks', icon: 'ai' }],

  // Logic & Decisions & Errors
  ['logic', { style: 'logic_blocks', icon: 'logic' }],
  ['logic & conditions', { style: 'logic_blocks', icon: 'logic' }],
  ['operators & logic', { style: 'logic_blocks', icon: 'logic' }],
  ['if/else', { style: 'logic_blocks', icon: 'if_else' }],
  ['exceptions', { style: 'logic_blocks', icon: 'tools' }],
  ['exceptions & utilities', { style: 'logic_blocks', icon: 'tools' }],
  ['tools', { style: 'logic_blocks', icon: 'tools' }],
  ['tools & errors', { style: 'logic_blocks', icon: 'tools' }],
  ['async & exceptions', { style: 'logic_blocks', icon: 'tools' }],

  // Loops & Iteration
  ['loops', { style: 'loop_blocks', icon: 'loops' }],
  ['control & loops', { style: 'loop_blocks', icon: 'loops' }],

  // Functions & Comprehensions
  ['functions', { style: 'procedure_blocks', icon: 'functions' }],
  ['functions & scope', { style: 'procedure_blocks', icon: 'functions' }],
  ['methods & functions', { style: 'procedure_blocks', icon: 'functions' }],
  ['comprehensions', { style: 'procedure_blocks', icon: 'functions' }],

  // Lists, Arrays, Tuples & Tabular/Charts
  ['lists', { style: 'list_blocks', icon: 'lists' }],
  ['lists & collections', { style: 'list_blocks', icon: 'lists' }],
  ['arrays & lists', { style: 'list_blocks', icon: 'lists' }],
  ['arrays & methods', { style: 'list_blocks', icon: 'lists' }],
  ['tuples', { style: 'list_blocks', icon: 'lists' }],
  ['sorting', { style: 'list_blocks', icon: 'sorting' }],
  ['pandas', { style: 'list_blocks', icon: 'data' }],
  ['matplotlib', { style: 'list_blocks', icon: 'charts' }],

  // Dictionaries, Objects, Maps & Sets
  ['dictionaries', { style: 'dict_blocks', icon: 'dicts' }],
  ['dicts & sets', { style: 'dict_blocks', icon: 'dicts' }],
  ['dicts, objects & sets', { style: 'dict_blocks', icon: 'dicts' }],
  ['objects & json', { style: 'dict_blocks', icon: 'dicts' }],
  ['maps & sets', { style: 'dict_blocks', icon: 'dicts' }],
  ['sets', { style: 'dict_blocks', icon: 'sets' }],

  // Classes & OOP
  ['classes', { style: 'oop_blocks', icon: 'classes' }],
  ['oop & classes', { style: 'oop_blocks', icon: 'classes' }],

  // Console, I/O & Web
  ['console & i/o', { style: 'io_blocks', icon: 'io' }],
  ['i/o & system', { style: 'io_blocks', icon: 'io' }],
  ['files', { style: 'io_blocks', icon: 'io' }],
  ['files & logging', { style: 'io_blocks', icon: 'io' }],
  ['requests', { style: 'io_blocks', icon: 'web' }],
  ['web / requests', { style: 'io_blocks', icon: 'web' }],
  ['web', { style: 'io_blocks', icon: 'web' }],

  // Stage, Turtle & Sensors
  ['stage & turtle', { style: 'stage_blocks', icon: 'graphics' }],
  ['graphics', { style: 'stage_blocks', icon: 'graphics' }],
  ['sensors & maze', { style: 'sensor_blocks', icon: 'sensor' }],
]);

// Word-boundary fallback rules ordered carefully (functions/dicts before generic io)
const WORD_FALLBACK_RULES = [
  [/\b(?:function|method|comprehension)s?\b/, { style: 'procedure_blocks', icon: 'functions' }],
  [/\b(?:dictionar|dict|dicts|object|json|map|maps)s?\b/, { style: 'dict_blocks', icon: 'dicts' }],
  [/\bsets?\b/, { style: 'dict_blocks', icon: 'sets' }],
  [/\b(?:scope|type|casting|variable|variables)s?\b/, { style: 'variable_blocks', icon: 'variables' }],
  [/\b(?:numpy)\b/, { style: 'math_blocks', icon: 'numpy' }],
  [/\b(?:sklearn|scikit|ml|pytorch|torch|tensor|ai)\b/, { style: 'math_blocks', icon: 'ai' }],
  [/\b(?:math|sort|sorting)s?\b/, { style: 'math_blocks', icon: 'math' }],
  [/\b(?:text|string)s?\b/, { style: 'text_blocks', icon: 'text' }],
  [/\b(?:pandas|matplotlib|chart|charts|data)s?\b/, { style: 'list_blocks', icon: 'data' }],
  [/\b(?:list|array|tuple)s?\b/, { style: 'list_blocks', icon: 'lists' }],
  [/\b(?:loop|while|for)s?\b/, { style: 'loop_blocks', icon: 'loops' }],
  [/\b(?:logic|operator|condition|if|else|exception|tool|async)s?\b/, { style: 'logic_blocks', icon: 'logic' }],
  [/\b(?:class|classes|oop)\b/, { style: 'oop_blocks', icon: 'classes' }],
  [/\b(?:web|request|requests|http)\b/, { style: 'io_blocks', icon: 'web' }],
  [/\b(?:console|io|i\/o|system|file|files|logging)\b/, { style: 'io_blocks', icon: 'io' }],
  [/\b(?:graphic|graphics|turtle|stage)\b/, { style: 'stage_blocks', icon: 'graphics' }],
  [/\b(?:sensor|sensors|maze)\b/, { style: 'sensor_blocks', icon: 'sensor' }],
];

export function resolveCategorySpec(labelOrSlug = '') {
  const normalized = String(labelOrSlug || '').trim().toLowerCase();
  if (CATEGORY_SPEC_MAP.has(normalized)) {
    const spec = CATEGORY_SPEC_MAP.get(normalized);
    return { ...spec, hex: STUDIO_STYLE_HEX[spec.style] };
  }
  const spaceNorm = normalized.replace(/[_]+/g, ' ').replace(/\band\b/g, '&');
  if (CATEGORY_SPEC_MAP.has(spaceNorm)) {
    const spec = CATEGORY_SPEC_MAP.get(spaceNorm);
    return { ...spec, hex: STUDIO_STYLE_HEX[spec.style] };
  }
  for (const [rx, spec] of WORD_FALLBACK_RULES) {
    if (rx.test(spaceNorm)) {
      return { ...spec, hex: STUDIO_STYLE_HEX[spec.style] };
    }
  }
  return { style: 'variable_blocks', icon: 'tools', hex: STUDIO_STYLE_HEX.variable_blocks };
}

export function resolveHexForStyle(styleName = '') {
  return STUDIO_STYLE_HEX[styleName] || null;
}
