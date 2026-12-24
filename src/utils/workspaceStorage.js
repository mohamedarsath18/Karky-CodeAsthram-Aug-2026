// src/utils/workspaceStorage.js

const AUTOSAVE_KEY = 'codeasthram-autosave-v1';
const LANG_AUTOSAVE_PREFIX = 'codeasthram-ws-v2-';
const RECOVERY_SNAPSHOTS_KEY = 'codeasthram-recovery-snapshots-v1';
const TUTORIAL_PROGRESS_KEY = 'codeasthram-tutorial-progress-v1';
const MAX_AUTOSAVE_CHARS = 1024 * 1024; // 1 MB guard against storage quota overflow
const MAX_RECOVERY_SNAPSHOTS = 12;

const VALID_LANGUAGES = new Set(['python', 'javascript', 'java']);

/**
 * Loads the most recently autosaved workspace XML and language from localStorage.
 * If a specific target language is requested, reads that language's isolated workspace first.
 */
export function loadAutosavedWorkspace(targetLanguage = null) {
  if (typeof window === 'undefined') return null;
  try {
    if (targetLanguage && VALID_LANGUAGES.has(targetLanguage)) {
      const scopedRaw = window.localStorage.getItem(`${LANG_AUTOSAVE_PREFIX}${targetLanguage}`);
      if (scopedRaw && scopedRaw.length <= MAX_AUTOSAVE_CHARS) {
        const scoped = JSON.parse(scopedRaw);
        if (scoped && typeof scoped.xml === 'string') {
          return { language: targetLanguage, xml: scoped.xml };
        }
      }
    }

    const raw = window.localStorage.getItem(AUTOSAVE_KEY);
    if (!raw || raw.length > MAX_AUTOSAVE_CHARS) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const language = VALID_LANGUAGES.has(parsed.language) ? parsed.language : 'python';
    const xml = typeof parsed.xml === 'string' ? parsed.xml : '';
    if (targetLanguage && language !== targetLanguage) return null;
    return { language, xml };
  } catch {
    return null;
  }
}

/**
 * Saves workspace XML and active language to localStorage safely, isolated per language.
 */
export function saveAutosavedWorkspace(language, xml) {
  if (typeof window === 'undefined') return false;
  if (!VALID_LANGUAGES.has(language) || typeof xml !== 'string') return false;
  if (xml.length > MAX_AUTOSAVE_CHARS) return false;
  try {
    const payload = JSON.stringify({ language, xml, updatedAt: Date.now() });
    window.localStorage.setItem(`${LANG_AUTOSAVE_PREFIX}${language}`, payload);
    window.localStorage.setItem(AUTOSAVE_KEY, payload);
    return true;
  } catch {
    return false;
  }
}

const SHARED_PROJECT_KEY = 'codeasthram-project-v3';
const ACTIVE_LANG_KEY = 'codeasthram-active-lang-v1';

/**
 * Loads the unified cross-language studio project (`codeasthram-project-v3`),
 * migrating seamlessly from legacy per-language autosaves if present.
 */
export function loadSharedWorkspaceProject() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SHARED_PROJECT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const lang = VALID_LANGUAGES.has(parsed?.activeLanguage) ? parsed.activeLanguage : 'python';
      if (parsed && typeof parsed.xml === 'string' && parsed.xml.includes('<block')) {
        return { language: lang, xml: parsed.xml, savedAt: parsed.savedAt || Date.now(), source: 'shared' };
      }
    }
    const legacy = loadAutosavedWorkspace();
    const savedLang = window.localStorage.getItem(ACTIVE_LANG_KEY);
    if (legacy) {
      return {
        language: VALID_LANGUAGES.has(savedLang) ? savedLang : legacy.language,
        xml: legacy.xml,
        savedAt: legacy.savedAt || Date.now(),
        source: 'legacy',
      };
    }
    if (savedLang && VALID_LANGUAGES.has(savedLang)) {
      return { language: savedLang, xml: '', savedAt: Date.now(), source: 'lang-only' };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

/**
 * Saves the single shared workspace XML alongside the student's active target language.
 */
export function saveSharedWorkspaceProject(activeLanguage = 'python', xml = '') {
  if (typeof window === 'undefined') return;
  const lang = VALID_LANGUAGES.has(activeLanguage) ? activeLanguage : 'python';
  try {
    window.localStorage.setItem(ACTIVE_LANG_KEY, lang);
    if (typeof xml === 'string' && xml.includes('<block')) {
      window.localStorage.setItem(
        SHARED_PROJECT_KEY,
        JSON.stringify({ activeLanguage: lang, xml, savedAt: Date.now() })
      );
      saveAutosavedWorkspace(lang, xml);
    } else {
      window.localStorage.removeItem(SHARED_PROJECT_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Clears saved workspace session for one language, or all languages when omitted.
 */
export function clearAutosavedWorkspace(targetLanguage = null) {
  if (typeof window === 'undefined') return;
  try {
    if (targetLanguage && VALID_LANGUAGES.has(targetLanguage)) {
      window.localStorage.removeItem(`${LANG_AUTOSAVE_PREFIX}${targetLanguage}`);
      const active = loadAutosavedWorkspace();
      if (active?.language === targetLanguage) {
        window.localStorage.removeItem(AUTOSAVE_KEY);
      }
      return;
    }
    window.localStorage.removeItem(AUTOSAVE_KEY);
    window.localStorage.removeItem(SHARED_PROJECT_KEY);
    VALID_LANGUAGES.forEach((lang) => window.localStorage.removeItem(`${LANG_AUTOSAVE_PREFIX}${lang}`));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Stores a quick local snapshot before destructive workspace changes (Template, Tutorial, Clear)
 * so students can recover previous work in 1 click.
 */
export function pushRecoverySnapshot(language, label, xml) {
  if (typeof window === 'undefined' || typeof xml !== 'string' || !xml.includes('<block')) return false;
  const lang = VALID_LANGUAGES.has(language) ? language : 'python';
  try {
    const raw = window.localStorage.getItem(RECOVERY_SNAPSHOTS_KEY);
    const prev = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(prev) ? prev : [];
    list.unshift({
      id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      language: lang,
      label: String(label || 'Previous work').slice(0, 80),
      xml,
      savedAt: Date.now(),
    });
    window.localStorage.setItem(RECOVERY_SNAPSHOTS_KEY, JSON.stringify(list.slice(0, MAX_RECOVERY_SNAPSHOTS)));
    return true;
  } catch {
    return false;
  }
}

export function listRecoverySnapshots() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECOVERY_SNAPSHOTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((s) => s && typeof s.xml === 'string') : [];
  } catch {
    return [];
  }
}

export function popLatestRecoverySnapshot(targetLanguage = null) {
  if (typeof window === 'undefined') return null;
  try {
    const list = listRecoverySnapshots();
    const idx = targetLanguage
      ? list.findIndex((s) => s.language === targetLanguage)
      : 0;
    if (idx < 0 || !list[idx]) return null;
    const [picked] = list.splice(idx, 1);
    window.localStorage.setItem(RECOVERY_SNAPSHOTS_KEY, JSON.stringify(list));
    return picked;
  } catch {
    return null;
  }
}

/**
 * Shared-lab clean slate reset for next student: clears per-language saves, snapshots,
 * backpack storage, and progress flags while leaving theme preferences intact.
 */
export function resetStudentSession() {
  if (typeof window === 'undefined') return;
  clearAutosavedWorkspace();
  try {
    window.localStorage.removeItem(RECOVERY_SNAPSHOTS_KEY);
    window.localStorage.removeItem(TUTORIAL_PROGRESS_KEY);
    window.localStorage.removeItem(CHALLENGE_PROGRESS_KEY);
    Object.keys(window.localStorage).forEach((k) => {
      if (k.toLowerCase().includes('backpack')) {
        window.localStorage.removeItem(k);
      }
    });
  } catch {
    // Ignore storage cleanup errors
  }
}

/**
 * Reads saved progress for all tutorials (`{ [tutorialId]: { stageIndex, totalStages, completed } }`).
 */
export function getAllTutorialProgress() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(TUTORIAL_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Reads saved progress for a single tutorial.
 */
export function getTutorialProgress(tutorialId) {
  if (!tutorialId) return null;
  const all = getAllTutorialProgress();
  return all[tutorialId] || null;
}

/**
 * Persists tutorial step progress or completion state in localStorage.
 */
export function saveTutorialProgress(tutorialId, { stageIndex = 0, totalStages = 1, completed = false }) {
  if (typeof window === 'undefined' || !tutorialId) return;
  try {
    const all = getAllTutorialProgress();
    const prev = all[tutorialId] || {};
    all[tutorialId] = {
      stageIndex: Math.max(0, Number(stageIndex) || 0),
      totalStages: Math.max(1, Number(totalStages) || 1),
      completed: Boolean(completed || prev.completed),
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(TUTORIAL_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage failures
  }
}

const PROJECTS_KEY = 'codeasthram-projects-v1';
const MAX_PROJECTS = 40;
const SHARE_HASH_PREFIX = '#project=';

function readProjectsRaw() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeProjectsRaw(list) {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(PROJECTS_KEY, JSON.stringify(list.slice(0, MAX_PROJECTS)));
    return true;
  } catch {
    return false;
  }
}

export function listSavedProjects() {
  return readProjectsRaw()
    .filter((p) => p && typeof p.id === 'string' && typeof p.xml === 'string')
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function saveNamedProject({ id, name, language, xml }) {
  if (typeof xml !== 'string' || xml.length > MAX_AUTOSAVE_CHARS) return null;
  const lang = VALID_LANGUAGES.has(language) ? language : 'python';
  const cleanName = String(name || 'Untitled Project').trim().slice(0, 80) || 'Untitled Project';
  const now = Date.now();
  const projects = readProjectsRaw();
  const existingIdx = id ? projects.findIndex((p) => p.id === id) : -1;
  const entry = {
    id: existingIdx >= 0 ? id : `proj-${now}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    language: lang,
    xml,
    updatedAt: now,
  };
  if (existingIdx >= 0) {
    projects[existingIdx] = entry;
  } else {
    projects.unshift(entry);
  }
  writeProjectsRaw(projects);
  return entry;
}

export function deleteSavedProject(id) {
  if (!id) return false;
  const projects = readProjectsRaw().filter((p) => p.id !== id);
  return writeProjectsRaw(projects);
}

export function duplicateSavedProject(id) {
  if (!id) return null;
  const src = readProjectsRaw().find((p) => p.id === id);
  if (!src) return null;
  return saveNamedProject({
    name: `${src.name} (Copy)`,
    language: src.language,
    xml: src.xml,
  });
}

function toBase64UrlUtf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64UrlUtf8(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeProjectShareHash({ name, language, xml }) {
  if (typeof xml !== 'string' || !xml.trim()) return '';
  const payload = JSON.stringify({
    v: 1,
    n: String(name || 'Shared Project').slice(0, 80),
    l: VALID_LANGUAGES.has(language) ? language : 'python',
    x: xml,
  });
  return `${SHARE_HASH_PREFIX}${toBase64UrlUtf8(payload)}`;
}

export function decodeProjectShareHash(hash) {
  if (typeof hash !== 'string' || !hash.startsWith(SHARE_HASH_PREFIX)) return null;
  try {
    const encoded = hash.slice(SHARE_HASH_PREFIX.length).trim();
    if (!encoded || encoded.length > 100000) return null;
    const json = fromBase64UrlUtf8(encoded);
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed.x !== 'string' || !parsed.x.includes('<block')) return null;
    return {
      name: typeof parsed.n === 'string' ? parsed.n : 'Shared Project',
      language: VALID_LANGUAGES.has(parsed.l) ? parsed.l : 'python',
      xml: parsed.x,
    };
  } catch {
    return null;
  }
}

const CHALLENGE_PROGRESS_KEY = 'python-pop-challenge-progress';
const MAX_BUNDLE_BYTES = 2 * 1024 * 1024;

/**
 * Exports all locally saved workspace projects, tutorial progress, and Play Lab
 * star scores as a portable JSON Classroom Pack string.
 */
export function exportClassroomBundle() {
  let challengeProgress = {};
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(CHALLENGE_PROGRESS_KEY) : null;
    if (raw) challengeProgress = JSON.parse(raw) || {};
  } catch {
    challengeProgress = {};
  }

  return JSON.stringify(
    {
      schema: 'codeasthram-bundle-v1',
      exportedAt: new Date().toISOString(),
      projects: listSavedProjects(),
      tutorialProgress: getAllTutorialProgress(),
      challengeProgress,
    },
    null,
    2
  );
}

/**
 * Imports and safely merges a JSON Classroom Pack into local storage.
 */
export function importClassroomBundle(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim() || rawText.length > MAX_BUNDLE_BYTES) {
    throw new Error('Classroom pack file is empty or exceeds the 2 MB limit.');
  }
  const parsed = JSON.parse(rawText);
  if (!parsed || parsed.schema !== 'codeasthram-bundle-v1' || !Array.isArray(parsed.projects)) {
    throw new Error('Invalid CodeAsthram Classroom Pack file.');
  }

  const existing = readProjectsRaw();
  const byId = new Map(existing.map((p) => [p.id, p]));
  let importedProjects = 0;

  for (const item of parsed.projects) {
    if (!item || typeof item.xml !== 'string' || !item.xml.includes('<block')) continue;
    const lang = VALID_LANGUAGES.has(item.language) ? item.language : 'python';
    const id = typeof item.id === 'string' && item.id.trim()
      ? item.id.trim()
      : `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    byId.set(id, {
      id,
      name: String(item.name || 'Imported Project').trim().slice(0, 80) || 'Imported Project',
      language: lang,
      xml: item.xml,
      updatedAt: Number(item.updatedAt) || Date.now(),
    });
    importedProjects += 1;
  }

  writeProjectsRaw(Array.from(byId.values()));

  let restoredChallenges = 0;
  if (parsed.challengeProgress && typeof parsed.challengeProgress === 'object' && typeof window !== 'undefined') {
    try {
      const currentRaw = window.localStorage.getItem(CHALLENGE_PROGRESS_KEY);
      const current = currentRaw ? JSON.parse(currentRaw) : {};
      for (const [cid, entry] of Object.entries(parsed.challengeProgress)) {
        if (!entry || !entry.solved) continue;
        const prevStars = Number(current[cid]?.stars || 0);
        current[cid] = {
          solved: true,
          stars: Math.max(prevStars, Number(entry.stars || 1)),
          updatedAt: Number(entry.updatedAt) || Date.now(),
        };
        restoredChallenges += 1;
      }
      window.localStorage.setItem(CHALLENGE_PROGRESS_KEY, JSON.stringify(current));
    } catch {
      // Ignore challenge progress merge issues
    }
  }

  if (parsed.tutorialProgress && typeof parsed.tutorialProgress === 'object') {
    for (const [tid, st] of Object.entries(parsed.tutorialProgress)) {
      if (st && typeof st === 'object') {
        saveTutorialProgress(tid, st);
      }
    }
  }

  return { importedProjects, restoredChallenges };
}
