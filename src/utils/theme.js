// src/utils/theme.js

const STORAGE_KEY = 'python-pop-theme';
const COMFORT_KEY = 'python-pop-comfort';
const MOOD_KEY = 'codeasthram-studio-mood';

export const STUDIO_MOODS = [
  { id: 'coral-linen', label: 'Terracotta & Jade', swatch: '#E26D5A', accent: '#179B8A' },
  { id: 'botanical-tide', label: 'Sage & Tangerine', swatch: '#169C71', accent: '#F28B50' },
  { id: 'apricot-berry', label: 'Apricot & Berry', swatch: '#D94B76', accent: '#E89D28' },
];

function getDefaultTheme() {
  return 'light';
}

function getStoredTheme() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

export function getStudioMood() {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-mood');
    if (STUDIO_MOODS.some((m) => m.id === attr)) return attr;
  }
  try {
    const saved = localStorage.getItem(MOOD_KEY);
    if (STUDIO_MOODS.some((m) => m.id === saved)) return saved;
  } catch {
    // Ignore storage failures in private contexts
  }
  return 'coral-linen';
}

export function applyStudioMood(moodId) {
  const valid = STUDIO_MOODS.some((m) => m.id === moodId) ? moodId : 'coral-linen';
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-mood', valid);
  }
  window?.dispatchEvent?.(new Event('python-pop-theme-change'));
  return valid;
}

export function setStudioMood(moodId) {
  const valid = STUDIO_MOODS.some((m) => m.id === moodId) ? moodId : 'coral-linen';
  try {
    localStorage.setItem(MOOD_KEY, valid);
  } catch {
    // Ignore storage failures
  }
  return applyStudioMood(valid);
}

export function getComfortMode() {
  if (typeof document !== 'undefined' && document.documentElement.getAttribute('data-comfort') === 'true') {
    return true;
  }
  try {
    return localStorage.getItem(COMFORT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function applyComfortMode(enabled) {
  if (typeof document === 'undefined') return;
  if (enabled) {
    document.documentElement.setAttribute('data-comfort', 'true');
  } else {
    document.documentElement.removeAttribute('data-comfort');
  }
  window.dispatchEvent(new Event('python-pop-theme-change'));
}

export function runWithViewTransition(updateDom) {
  if (typeof updateDom !== 'function') return;
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (
    !reducedMotion &&
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function'
  ) {
    try {
      document.startViewTransition(() => {
        updateDom();
      });
      return;
    } catch {
      // Fallback to synchronous DOM update
    }
  }
  updateDom();
}

export function toggleComfortMode() {
  const next = !getComfortMode();
  try {
    if (next) {
      localStorage.setItem(COMFORT_KEY, 'true');
    } else {
      localStorage.removeItem(COMFORT_KEY);
    }
  } catch {
    // Ignore storage failures in private contexts
  }
  runWithViewTransition(() => applyComfortMode(next));
  return next;
}

function setColorSchemeMeta(mode) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = mode === 'light' || mode === 'dark' ? mode : 'light dark';
  }
}

export function applyTheme(theme, metaMode) {
  const resolved = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', resolved);
  setColorSchemeMeta(metaMode !== undefined ? metaMode : resolved);
  window.dispatchEvent(new Event('python-pop-theme-change'));
}

export function initTheme() {
  const stored = getStoredTheme();
  const resolved = stored || getDefaultTheme();
  applyStudioMood(getStudioMood());
  applyComfortMode(getComfortMode());
  applyTheme(resolved, resolved);

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      const nextStored = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null;
      const nextResolved = nextStored || getDefaultTheme();
      applyTheme(nextResolved, nextResolved);
    } else if (e.key === COMFORT_KEY) {
      applyComfortMode(e.newValue === 'true');
    } else if (e.key === MOOD_KEY) {
      applyStudioMood(e.newValue || 'coral-linen');
    }
  });
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || getDefaultTheme();
  const target = current === 'dark' ? 'light' : 'dark';

  runWithViewTransition(() => {
    try {
      localStorage.setItem(STORAGE_KEY, target);
      applyTheme(target, target);
    } catch {
      applyTheme(target, target);
    }
  });
  return target;
}

export function getCssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
