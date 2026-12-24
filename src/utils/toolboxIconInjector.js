// src/utils/toolboxIconInjector.js
import { resolveCategorySpec } from '../themes/categoryPalette.js';

/**
 * Injects bespoke Vivid Duotone multi-color SVG artwork into Blockly toolbox categories.
 * Avoids monochrome outline icons and CSS invert filters across Light and Dark modes,
 * while guaranteeing 1:1 hue parity with each category's canvas block colors.
 */

const slugify = (str) =>
  str.toLowerCase().replace(/\s+/g, '_').replace(/[&/]/g, 'and').replace(/_+/g, '_');

const DUOTONE_TEMPLATES = {
  variables:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="7" rx="3" fill="#5C7CFA"/><rect x="3" y="13" width="12" height="7" rx="3" fill="#9BB0FF"/><circle cx="18" cy="16.5" r="3" fill="#1EA896"/></svg>',
  scope:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="3" width="11" height="11" rx="3.5" fill="#5C7CFA"/><rect x="10" y="10" width="11" height="11" rx="3.5" fill="#9BB0FF" fill-opacity="0.9"/><circle cx="15.5" cy="15.5" r="2.2" fill="#FFFFFF"/></svg>',
  text:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 5.5H20V9H13.8V19.5H10.2V9H4V5.5Z" fill="#2BB673"/><circle cx="18" cy="16.5" r="3" fill="#8CE4B4"/></svg>',
  math:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="7.5" cy="7.5" r="3.8" fill="#845EF7"/><rect x="13" y="4" width="7.5" height="7" rx="2.2" fill="#C4B5FD"/><rect x="4" y="13.5" width="16.5" height="6.5" rx="2.5" fill="#6D46E6"/></svg>',
  numpy:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="4" width="7.5" height="7.5" rx="2" fill="#845EF7"/><rect x="13" y="4" width="7.5" height="7.5" rx="2" fill="#B197FC"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="2" fill="#B197FC"/><rect x="13" y="13" width="7.5" height="7.5" rx="2" fill="#6D46E6"/></svg>',
  logic:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="3.5" fill="#1EA896"/><circle cx="17" cy="17" r="3.5" fill="#1EA896"/><path d="M10.5 7H14C15.7 7 17 8.3 17 10V13.5" stroke="#1EA896" stroke-width="2.6" stroke-linecap="round"/><circle cx="7" cy="17" r="2.8" fill="#7DE0D2"/></svg>',
  loops:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4.5A7.5 7.5 0 1 1 5.2 15.1L8.1 13.8A4.4 4.4 0 1 0 12 7.6V10L7.5 6.3L12 2.6V4.5Z" fill="#EC7A52"/><circle cx="12" cy="12" r="2.2" fill="#FDBA74"/></svg>',
  if_else:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3L19 10L12 17L5 10L12 3Z" fill="#1EA896"/><rect x="4" y="17.5" width="7" height="3.5" rx="1.7" fill="#7DE0D2"/><rect x="13" y="17.5" width="7" height="3.5" rx="1.7" fill="#0F766E"/></svg>',
  functions:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8.5 6.5L4 12L8.5 17.5" stroke="#E05279" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 6.5L20 12L15.5 17.5" stroke="#E05279" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.4" fill="#F9A8D4"/></svg>',
  sorting:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="14" height="3.6" rx="1.8" fill="#3B8BEB"/><rect x="3" y="10.2" width="10" height="3.6" rx="1.8" fill="#7CC0FA"/><rect x="3" y="15.4" width="6" height="3.6" rx="1.8" fill="#3B8BEB"/><path d="M18.5 8V18M18.5 18L16 15.2M18.5 18L21 15.2" stroke="#1D6FD1" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lists:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="5.2" cy="6.8" r="2" fill="#7CC0FA"/><circle cx="5.2" cy="12" r="2" fill="#3B8BEB"/><circle cx="5.2" cy="17.2" r="2" fill="#7CC0FA"/><rect x="9" y="5.1" width="11.5" height="3.4" rx="1.7" fill="#3B8BEB"/><rect x="9" y="10.3" width="9.5" height="3.4" rx="1.7" fill="#7CC0FA"/><rect x="9" y="15.5" width="11.5" height="3.4" rx="1.7" fill="#3B8BEB"/></svg>',
  charts:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="12.5" width="4" height="7.5" rx="1.5" fill="#7CC0FA"/><rect x="10" y="7.5" width="4" height="12.5" rx="1.5" fill="#3B8BEB"/><rect x="16.5" y="4" width="4" height="16" rx="1.5" fill="#1D6FD1"/></svg>',
  dicts:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4.5" width="8" height="15" rx="3" fill="#D98C3E"/><rect x="13" y="4.5" width="8" height="6.5" rx="2.5" fill="#F3B872"/><rect x="13" y="13" width="8" height="6.5" rx="2.5" fill="#B56D25"/></svg>',
  sets:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="9.2" cy="12" r="6" fill="#D98C3E" fill-opacity="0.88"/><circle cx="14.8" cy="12" r="6" fill="#F3B872" fill-opacity="0.72"/></svg>',
  classes:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.5L20 7V17L12 21.5L4 17V7L12 2.5Z" fill="#2E9E8B" fill-opacity="0.28"/><path d="M12 2.5L20 7L12 11.5L4 7L12 2.5Z" fill="#2E9E8B"/><path d="M12 11.5L20 7V17L12 21.5V11.5Z" fill="#6FD2C1"/></svg>',
  io:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2.5" y="4" width="19" height="16" rx="4" fill="#0E9AA7" fill-opacity="0.22"/><path d="M6.5 9L10 12L6.5 15" stroke="#0E9AA7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="12" y="13.5" width="5.5" height="2.4" rx="1.2" fill="#0E9AA7"/></svg>',
  web:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#0E9AA7" fill-opacity="0.2"/><circle cx="12" cy="12" r="6" fill="#0E9AA7"/><ellipse cx="12" cy="12" rx="2.7" ry="6" fill="#67D4DF"/><rect x="5.5" y="11" width="13" height="2" rx="1" fill="#ECFEFF"/></svg>',
  data:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="13" width="4.5" height="7" rx="1.6" fill="#7CC0FA"/><rect x="9.7" y="8" width="4.5" height="12" rx="1.6" fill="#3B8BEB"/><rect x="16.5" y="4" width="4.5" height="16" rx="1.6" fill="#1D6FD1"/></svg>',
  ai:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="4" fill="#845EF7"/><circle cx="9.5" cy="10.5" r="1.8" fill="#DDD6FE"/><circle cx="14.5" cy="10.5" r="1.8" fill="#DDD6FE"/><rect x="8.5" y="14.5" width="7" height="2" rx="1" fill="#EDE9FE"/></svg>',
  graphics:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#E05279" fill-opacity="0.22"/><circle cx="9" cy="10" r="2.5" fill="#E05279"/><circle cx="15" cy="9.5" r="2.5" fill="#F48FB1"/><circle cx="13.5" cy="15.2" r="2.5" fill="#BE185D"/></svg>',
  sensor:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#0F9488" fill-opacity="0.18"/><path d="M7.5 14.5C7.5 11.5 9.5 9.5 12 9.5C14.5 9.5 16.5 11.5 16.5 14.5" stroke="#0F9488" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="14.5" r="2.5" fill="#0F9488"/><circle cx="12" cy="6" r="2" fill="#5EEAD4"/></svg>',
  tools:
    '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="#1EA896" fill-opacity="0.22"/><circle cx="12" cy="12" r="4" fill="#1EA896"/><rect x="10.8" y="2.5" width="2.4" height="4" rx="1.2" fill="#1EA896"/><rect x="10.8" y="17.5" width="2.4" height="4" rx="1.2" fill="#1EA896"/><rect x="2.5" y="10.8" width="4" height="2.4" rx="1.2" fill="#6FD6C8"/><rect x="17.5" y="10.8" width="4" height="2.4" rx="1.2" fill="#6FD6C8"/></svg>',
};

export function getDuotoneCategoryIconSvg(text = '', slug = '') {
  const spec = resolveCategorySpec(text || slug);
  return DUOTONE_TEMPLATES[spec.icon] || DUOTONE_TEMPLATES.tools;
}

const hexToRgba = (hex, alpha) => {
  const clean = String(hex || '#5C7CFA').replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 92;
  const g = parseInt(clean.slice(2, 4), 16) || 124;
  const b = parseInt(clean.slice(4, 6), 16) || 250;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const resolvePodTint = (text) => {
  const spec = resolveCategorySpec(text);
  return {
    bg: hexToRgba(spec.hex, 0.14),
    border: hexToRgba(spec.hex, 0.30),
  };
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

    const spec = resolveCategorySpec(text);
    categoryEl.style.setProperty('--cat-accent', spec.hex);
    categoryEl.style.setProperty('--cat-accent-bg', hexToRgba(spec.hex, 0.10));
    categoryEl.style.setProperty('--cat-accent-bg-dark', hexToRgba(spec.hex, 0.17));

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
