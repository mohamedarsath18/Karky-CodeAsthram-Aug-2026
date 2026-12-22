// src/utils/sanitizeHtml.js

const DEFAULT_ALLOWED_ELEMENTS = [
  'div', 'span', 'p', 'br', 'pre', 'code', 'strong', 'b', 'em', 'i',
  'u', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'img', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'blockquote',
];

const DEFAULT_ALLOWED_ATTRIBUTES = [
  'class', 'src', 'alt', 'title', 'width', 'height',
];

const SAFE_IMG_SRC_RE = /^(?:https?:\/\/|\/(?!\/)|data:image\/(?:png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=]+$)/i;

let domPurifyPromise;

function loadDOMPurify() {
  domPurifyPromise ??= import('dompurify').then((mod) => mod.default ?? mod);
  return domPurifyPromise;
}

/**
 * Strips unsafe img[src] values (e.g. javascript:, data:text/html, data:image/svg+xml).
 */
function scrubUnsafeAttributes(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('img').forEach((img) => {
    const src = (img.getAttribute('src') || '').trim();
    if (src && !SAFE_IMG_SRC_RE.test(src)) {
      img.removeAttribute('src');
    }
  });
}

/**
 * Safely renders untrusted HTML into a DOM element using the native Sanitizer API
 * (`Element.prototype.setHTML`) when available, falling back to lazy-loaded DOMPurify.
 *
 * @param {Element|null} element
 * @param {string} html
 * @param {{ elements?: string[], attributes?: string[] }} [options]
 */
export async function safeSetHtml(element, html, options = {}) {
  if (!element) return;
  const rawHtml = typeof html === 'string' ? html : String(html ?? '');
  if (!rawHtml) {
    element.textContent = '';
    return;
  }

  const elements = options.elements || DEFAULT_ALLOWED_ELEMENTS;
  const attributes = options.attributes || DEFAULT_ALLOWED_ATTRIBUTES;

  if (typeof Element !== 'undefined' && 'setHTML' in Element.prototype) {
    element.setHTML(rawHtml, {
      sanitizer: { elements, attributes },
    });
    scrubUnsafeAttributes(element);
    return;
  }

  const DOMPurify = await loadDOMPurify();
  const clean = DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [...elements, '#text'],
    ALLOWED_ATTR: attributes,
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: false,
    ALLOWED_URI_REGEXP: /^(?:https?:|data:image\/(?:png|jpeg|jpg|gif|webp);base64,|\/(?!\/))/i,
  });
  element.innerHTML = clean;
  scrubUnsafeAttributes(element);
}

/**
 * Escapes plain text for safe HTML inclusion.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
