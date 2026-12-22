// src/utils/toolboxIconInjector.js

/**
 * Injects bespoke Vivid Duotone multi-color SVG artwork into Blockly toolbox categories.
 * Avoids monochrome outline icons and CSS invert filters across Light and Dark modes.
 */

const slugify = (str) =>
  str.toLowerCase().replace(/\s+/g, '_').replace(/[&/]/g, 'and').replace(/_+/g, '_');

const DUOTONE_TEMPLATES = {
  variables:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="7" rx="3" fill="#4D7CE8"/><rect x="3" y="13" width="12" height="7" rx="3" fill="#8FB3FF"/><circle cx="18" cy="16.5" r="3" fill="#1EA896"/></svg>',
  scope:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="3" width="11" height="11" rx="3.5" fill="#4D7CE8"/><rect x="10" y="10" width="11" height="11" rx="3.5" fill="#8666E3" fill-opacity="0.86"/><circle cx="15.5" cy="15.5" r="2.2" fill="#FDE68A"/></svg>',
  text:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 5.5H20V9H13.8V19.5H10.2V9H4V5.5Z" fill="#2CA572"/><circle cx="18" cy="16.5" r="3" fill="#6EE7B7"/></svg>',
  math:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="7.5" cy="7.5" r="3.8" fill="#8666E3"/><rect x="13" y="4" width="7.5" height="7" rx="2.2" fill="#C4B5FD"/><rect x="4" y="13.5" width="16.5" height="6.5" rx="2.5" fill="#7C3AED"/></svg>',
  logic:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="3.5" fill="#249E8E"/><circle cx="17" cy="17" r="3.5" fill="#4D7CE8"/><path d="M10.5 7H14C15.7 7 17 8.3 17 10V13.5" stroke="#249E8E" stroke-width="2.6" stroke-linecap="round"/><circle cx="7" cy="17" r="2.8" fill="#80E2D3"/></svg>',
  loops:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4.5A7.5 7.5 0 1 1 5.2 15.1L8.1 13.8A4.4 4.4 0 1 0 12 7.6V10L7.5 6.3L12 2.6V4.5Z" fill="#E37A56"/><circle cx="12" cy="12" r="2.2" fill="#FDBA74"/></svg>',
  if_else:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3L19 10L12 17L5 10L12 3Z" fill="#249E8E"/><rect x="4" y="17.5" width="7" height="3.5" rx="1.7" fill="#6EE7B7"/><rect x="13" y="17.5" width="7" height="3.5" rx="1.7" fill="#E37A56"/></svg>',
  functions:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8.5 6.5L4 12L8.5 17.5" stroke="#DC5878" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 6.5L20 12L15.5 17.5" stroke="#8666E3" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.3" fill="#FDBA74"/></svg>',
  sorting:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="14" height="3.6" rx="1.8" fill="#8666E3"/><rect x="3" y="10.2" width="10" height="3.6" rx="1.8" fill="#A78BFA"/><rect x="3" y="15.4" width="6" height="3.6" rx="1.8" fill="#1EA896"/><path d="M18.5 8V18M18.5 18L16 15.2M18.5 18L21 15.2" stroke="#E37A56" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lists:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="5.2" cy="6.8" r="2" fill="#E37A56"/><circle cx="5.2" cy="12" r="2" fill="#1EA896"/><circle cx="5.2" cy="17.2" r="2" fill="#8666E3"/><rect x="9" y="5.1" width="11.5" height="3.4" rx="1.7" fill="#3690D9"/><rect x="9" y="10.3" width="9.5" height="3.4" rx="1.7" fill="#70B8F2"/><rect x="9" y="15.5" width="11.5" height="3.4" rx="1.7" fill="#3690D9"/></svg>',
  dicts:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4.5" width="8" height="15" rx="3" fill="#D98C3E"/><rect x="13" y="4.5" width="8" height="6.5" rx="2.5" fill="#FBBF24"/><rect x="13" y="13" width="8" height="6.5" rx="2.5" fill="#4D7CE8"/></svg>',
  sets:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="9.2" cy="12" r="6" fill="#3D9A8B" fill-opacity="0.82"/><circle cx="14.8" cy="12" r="6" fill="#4D7CE8" fill-opacity="0.68"/></svg>',
  classes:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.5L20 7V17L12 21.5L4 17V7L12 2.5Z" fill="#4D7CE8" fill-opacity="0.25"/><path d="M12 2.5L20 7L12 11.5L4 7L12 2.5Z" fill="#4D7CE8"/><path d="M12 11.5L20 7V17L12 21.5V11.5Z" fill="#1EA896"/></svg>',
  io:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2.5" y="4" width="19" height="16" rx="4" fill="#2CA572" fill-opacity="0.22"/><path d="M6.5 9L10 12L6.5 15" stroke="#2CA572" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="12" y="13.5" width="5.5" height="2.4" rx="1.2" fill="#3690D9"/></svg>',
  web:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#3690D9" fill-opacity="0.22"/><circle cx="12" cy="12" r="6" fill="#3690D9"/><ellipse cx="12" cy="12" rx="2.7" ry="6" fill="#93C5FD"/><rect x="5.5" y="11" width="13" height="2" rx="1" fill="#EFF6FF"/></svg>',
  database:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><ellipse cx="12" cy="6.5" rx="7.5" ry="3.2" fill="#8666E3"/><path d="M4.5 6.5V12C4.5 13.8 7.9 15.2 12 15.2C16.1 15.2 19.5 13.8 19.5 12V6.5" fill="#A78BFA"/><path d="M4.5 12V17.5C4.5 19.3 7.9 20.7 12 20.7C16.1 20.7 19.5 19.3 19.5 17.5V12" fill="#4D7CE8"/></svg>',
  async:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.5 2.5L5.5 13H11.5L10.5 21.5L18.5 11H12.5L13.5 2.5Z" fill="#E37A56"/><circle cx="17.5" cy="6.5" r="2.5" fill="#FBBF24"/></svg>',
  data:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="13" width="4.5" height="7" rx="1.6" fill="#4D7CE8"/><rect x="9.7" y="8" width="4.5" height="12" rx="1.6" fill="#1EA896"/><rect x="16.5" y="4" width="4.5" height="16" rx="1.6" fill="#E37A56"/></svg>',
  ai:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="4" fill="#8666E3"/><circle cx="9.5" cy="10.5" r="1.8" fill="#FDE68A"/><circle cx="14.5" cy="10.5" r="1.8" fill="#6EE7B7"/><rect x="8.5" y="14.5" width="7" height="2" rx="1" fill="#EDE9FE"/></svg>',
  graphics:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#DC5878" fill-opacity="0.22"/><circle cx="9" cy="10" r="2.5" fill="#DC5878"/><circle cx="15" cy="9.5" r="2.5" fill="#F59E0B"/><circle cx="13.5" cy="15.2" r="2.5" fill="#4D7CE8"/></svg>',
  sensor:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#0F9488" fill-opacity="0.18"/><path d="M7.5 14.5C7.5 11.5 9.5 9.5 12 9.5C14.5 9.5 16.5 11.5 16.5 14.5" stroke="#0F9488" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="14.5" r="2.5" fill="#3B5BDB"/><circle cx="12" cy="6" r="2" fill="#F59E0B"/></svg>',
  tools:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="#8666E3" fill-opacity="0.22"/><circle cx="12" cy="12" r="4" fill="#8666E3"/><rect x="10.8" y="2.5" width="2.4" height="4" rx="1.2" fill="#4D7CE8"/><rect x="10.8" y="17.5" width="2.4" height="4" rx="1.2" fill="#4D7CE8"/><rect x="2.5" y="10.8" width="4" height="2.4" rx="1.2" fill="#1EA896"/><rect x="17.5" y="10.8" width="4" height="2.4" rx="1.2" fill="#1EA896"/></svg>',
};

const KEYWORD_TEMPLATE_RULES = [
  [['scope', 'type'], 'scope'],
  [['variable', 'basic', 'essential'], 'variables'],
  [['if/else', 'if_else', 'if and else'], 'if_else'],
  [['operator', 'logic'], 'logic'],
  [['loop', 'control'], 'loops'],
  [['function', 'method', 'comprehension'], 'functions'],
  [['array', 'list', 'tuple'], 'lists'],
  [['object', 'json', 'dict'], 'dicts'],
  [['map', 'set'], 'sets'],
  [['class', 'oop'], 'classes'],
  [['sort'], 'sorting'],
  [['math', 'number'], 'math'],
  [['text', 'string'], 'text'],
  [['file', 'io', 'i/o', 'console', 'system'], 'io'],
  [['web', 'request', 'http', 'network', 'scrap'], 'web'],
  [['database', 'sql', 'storage'], 'database'],
  [['async', 'concurr', 'thread'], 'async'],
  [['pandas', 'numpy', 'matplotlib', 'data'], 'data'],
  [['scikit', 'tensorflow', 'pytorch', 'transformer', 'opencv'], 'ai'],
  [['graphic', 'image', 'pillow', 'turtle', 'stage'], 'graphics'],
  [['sensor', 'maze'], 'sensor'],
  [['tool', 'exception', 'test', 'util', 'devops', 'automation'], 'tools'],
];

export function getDuotoneCategoryIconSvg(text = '', slug = '') {
  const normalizedText = String(text || '').toLowerCase();
  const normalizedSlug = String(slug || slugify(normalizedText)).toLowerCase();

  for (const [keywords, templateKey] of KEYWORD_TEMPLATE_RULES) {
    if (keywords.some((kw) => normalizedText.includes(kw) || normalizedSlug.includes(kw))) {
      return DUOTONE_TEMPLATES[templateKey];
    }
  }
  return DUOTONE_TEMPLATES.tools;
}

const POD_TINT_RULES = [
  [['variable', 'scope', 'basic', 'essential'], { bg: 'rgba(77, 124, 232, 0.14)', border: 'rgba(77, 124, 232, 0.30)' }],
  [['loop', 'control', 'concurr', 'async', 'comp'], { bg: 'rgba(227, 122, 86, 0.14)', border: 'rgba(227, 122, 86, 0.30)' }],
  [['logic', 'operator', 'if', 'exception', 'test', 'sensor', 'maze'], { bg: 'rgba(36, 158, 142, 0.14)', border: 'rgba(36, 158, 142, 0.30)' }],
  [['math', 'sort', 'numpy', 'sklearn', 'tool'], { bg: 'rgba(134, 102, 227, 0.14)', border: 'rgba(134, 102, 227, 0.30)' }],
  [['text', 'string', 'file', 'io', 'i/o', 'console', 'system', 'web', 'request'], { bg: 'rgba(44, 165, 114, 0.14)', border: 'rgba(44, 165, 114, 0.30)' }],
  [['list', 'array', 'tuple', 'pandas', 'matplotlib', 'data'], { bg: 'rgba(54, 144, 217, 0.14)', border: 'rgba(54, 144, 217, 0.30)' }],
  [['function', 'method', 'graphic', 'stage', 'turtle'], { bg: 'rgba(220, 88, 120, 0.14)', border: 'rgba(220, 88, 120, 0.30)' }],
  [['dict', 'object', 'json'], { bg: 'rgba(217, 140, 62, 0.14)', border: 'rgba(217, 140, 62, 0.30)' }],
  [['set', 'map', 'class', 'oop'], { bg: 'rgba(61, 154, 139, 0.14)', border: 'rgba(61, 154, 139, 0.30)' }],
];

const resolvePodTint = (text) => {
  const lower = text.toLowerCase();
  for (const [keywords, tint] of POD_TINT_RULES) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return tint;
    }
  }
  return { bg: 'rgba(77, 124, 232, 0.14)', border: 'rgba(77, 124, 232, 0.30)' };
};

export function injectCategoryIcons(iconMap, rootEl = null) {
  const scope = rootEl || document.querySelector('.blocklyToolbox, .blocklyToolboxDiv') || document;

  // Purge any stray pods that were injected into the search row
  scope
    .querySelectorAll('.toolbox-search-label .category-icon-pod, .toolbox-search-label ~ * .category-icon-pod')
    .forEach((el) => el.remove());

  scope
    .querySelectorAll('.blocklyToolboxCategory:has(#toolbox-search-input) .category-icon-pod')
    .forEach((el) => el.remove());

  const categories = scope.querySelectorAll('.blocklyToolboxCategory, .blocklyTreeRow');
  categories.forEach((categoryEl) => {
    if (categoryEl.querySelector('.category-icon-pod')) return;
    if (categoryEl.querySelector('input') || categoryEl.querySelector('#toolbox-search-input')) return;
    if (categoryEl.querySelector('.toolbox-search-label')) return;
    if (
      categoryEl.classList.contains('toolbox-search-label') ||
      categoryEl.closest('.toolbox-search-label')
    ) {
      return;
    }

    const label = categoryEl.querySelector('.blocklyToolboxCategoryLabel, .blocklyTreeLabel');
    if (!label || label.classList.contains('toolbox-search-label')) return;

    const text = label.textContent.trim();
    if (!text || text.toLowerCase() === 'search') return;

    const slug = slugify(text);
    const defaultIcon = categoryEl.querySelector('.blocklyToolboxCategoryIcon, .blocklyTreeIcon');
    if (defaultIcon) {
      defaultIcon.style.display = 'none';
    }

    const chevron = categoryEl.querySelector('.category-chevron');
    if (chevron) {
      chevron.remove();
    }

    const leftGroup = document.createElement('div');
    leftGroup.className = 'category-left-group';

    const pod = document.createElement('div');
    pod.className = `category-icon-pod category-pod-${slug}`;
    const tint = resolvePodTint(text);
    pod.style.setProperty('--pod-bg', tint.bg);
    pod.style.setProperty('--pod-border', tint.border);

    const iconHolder = document.createElement('span');
    iconHolder.className = 'category-icon';
    iconHolder.setAttribute('aria-hidden', 'true');
    iconHolder.innerHTML = getDuotoneCategoryIconSvg(text, slug);

    pod.appendChild(iconHolder);
    leftGroup.appendChild(pod);

    if (label.parentNode) {
      label.parentNode.insertBefore(leftGroup, label);
      leftGroup.appendChild(label);
    }
  });
}
