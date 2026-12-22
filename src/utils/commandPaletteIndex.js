import {
  UNIVERSAL_MODULES,
  PYTHON_MODULES,
  JAVA_MODULES,
  JAVASCRIPT_MODULES,
} from '../toolbox/suites.js';

function formatBlockLabel(type) {
  return String(type || '')
    .replace(/^(essentials|control|controls|java|js|oop|text|math|lists|dicts|sets)_/i, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function getModulesForLanguage(language) {
  switch (language) {
    case 'javascript':
      return [...UNIVERSAL_MODULES, ...JAVASCRIPT_MODULES];
    case 'java':
      return [...UNIVERSAL_MODULES, ...JAVA_MODULES];
    case 'python':
    default:
      return [...UNIVERSAL_MODULES, ...PYTHON_MODULES];
  }
}

export function buildCommandPaletteItems({
  currentLanguage = 'python',
  templates = [],
  tutorials = [],
  projects = [],
  challenges = [],
  isChallengeActive = false,
} = {}) {
  const items = [
    { id: 'action-run', category: 'Action', label: isChallengeActive ? 'Check Mission Solution' : 'Run Program', subtitle: 'Execute workspace code (Ctrl+Enter)', actionId: 'run', keywords: 'execute start console debug check' },
    { id: 'action-play-hub', category: 'Action', label: 'Browse Play Lab Missions', subtitle: 'Open interactive Maze, Turtle, Pilot, Music & Bug puzzles', actionId: 'open-play-hub', keywords: 'games puzzles arcade challenges' },
    { id: 'action-capture', category: 'Action', label: 'Capture Blocks Screenshot (PNG)', subtitle: 'Export padded PNG image of your Blockly blocks', actionId: 'capture-png', keywords: 'screenshot export png camera' },
    { id: 'action-capture-svg', category: 'Action', label: 'Export Blocks Vector (SVG)', subtitle: 'Download scalable SVG graphic of your blocks', actionId: 'capture-svg', keywords: 'screenshot vector svg export' },
    { id: 'action-download', category: 'Action', label: 'Download Generated Code', subtitle: 'Save .py / .js / .java source file', actionId: 'download-code', keywords: 'export source script file' },
    { id: 'action-fit', category: 'Action', label: 'Fit Canvas to Blocks', subtitle: 'Center and scale all workspace blocks', actionId: 'fit-canvas', keywords: 'zoom center' },
    { id: 'action-tidy', category: 'Action', label: 'Clean Up Workspace Blocks', subtitle: 'Arrange blocks into neat vertical columns', actionId: 'tidy', keywords: 'organize arrange align' },
    ...(!isChallengeActive
      ? [{ id: 'action-toolbox', category: 'Action', label: 'Toggle Block Toolbox', subtitle: 'Show or collapse block drawer (Ctrl+\\)', actionId: 'toggle-toolbox', keywords: 'drawer sidebar panel' }]
      : []),
    { id: 'action-code', category: 'Action', label: 'Toggle Code Inspector', subtitle: 'Show or hide live code & console panel (Ctrl+B)', actionId: 'toggle-code', keywords: 'panel console inspector' },
    { id: 'action-split', category: 'Action', label: 'Toggle Split View', subtitle: 'View Code alongside Stage or Console', actionId: 'toggle-split', keywords: 'inspector console stage' },
    { id: 'action-theme', category: 'Action', label: 'Toggle Light / Dark Theme', subtitle: 'Switch between Light and Dark studio theme', actionId: 'toggle-theme', keywords: 'appearance mode' },
    { id: 'action-comfort', category: 'Action', label: 'Toggle Reading Comfort Mode', subtitle: 'Widen typography spacing and contrast helpers', actionId: 'toggle-comfort', keywords: 'accessibility font' },
    { id: 'action-projects', category: 'Action', label: 'Open Project Library & Share', subtitle: 'Manage saved workspaces, classroom packs, or share URL', actionId: 'open-projects', keywords: 'save load share classroom json' },
    { id: 'action-templates', category: 'Action', label: 'Browse Starter Templates', subtitle: 'Load ready-to-explore student templates', actionId: 'open-templates', keywords: 'starter examples' },
    { id: 'action-tutorials', category: 'Action', label: 'Browse Interactive Tutorials', subtitle: 'Launch guided step-by-step coding lessons', actionId: 'open-tutorials', keywords: 'learn guide' },
    { id: 'lang-python', category: 'Language', label: 'Switch to Python', subtitle: 'Configure toolbox & offline sandbox for Python', language: 'python', keywords: 'py' },
    { id: 'lang-javascript', category: 'Language', label: 'Switch to JavaScript', subtitle: 'Configure toolbox & sandbox for JavaScript', language: 'javascript', keywords: 'js node' },
    ...(!isChallengeActive
      ? [{ id: 'lang-java', category: 'Language', label: 'Switch to Java', subtitle: 'Configure toolbox & OOP libraries for Java', language: 'java', keywords: 'jvm class' }]
      : []),
  ];

  const seenBlocks = new Set();
  for (const mod of getModulesForLanguage(currentLanguage)) {
    for (const blk of mod.blocks || []) {
      if (!blk?.type || seenBlocks.has(blk.type)) continue;
      seenBlocks.add(blk.type);
      items.push({
        id: `block-${blk.type}`,
        category: 'Block',
        label: formatBlockLabel(blk.type),
        subtitle: `${mod.name} · ${blk.type}`,
        blockType: blk.type,
        moduleName: mod.name,
        keywords: `${mod.name} ${blk.type}`,
      });
    }
  }

  for (const tpl of templates) {
    items.push({
      id: `tpl-${tpl.id}`,
      category: 'Template',
      label: tpl.title,
      subtitle: `${(tpl.language || 'python').toUpperCase()} Template`,
      template: tpl,
      keywords: (tpl.tags || []).join(' '),
    });
  }

  for (const tut of tutorials) {
    items.push({
      id: `tut-${tut.id}`,
      category: 'Tutorial',
      label: tut.title,
      subtitle: `${(tut.language || 'python').toUpperCase()} Tutorial`,
      tutorial: tut,
      keywords: tut.difficulty || '',
    });
  }

  for (const ch of challenges) {
    items.push({
      id: `play-${ch.id}`,
      category: 'Play Lab',
      label: ch.title,
      subtitle: `${(ch.packId || '').toUpperCase()} · Level ${ch.levelNumber} Puzzle`,
      challenge: ch,
      keywords: `${ch.packId || ''} ${ch.kind || ''} ${ch.prompt || ''} puzzle mission`,
    });
  }

  for (const proj of projects) {
    items.push({
      id: `proj-${proj.id}`,
      category: 'Project',
      label: proj.name,
      subtitle: `${(proj.language || 'python').toUpperCase()} Saved Project`,
      project: proj,
      keywords: 'saved local',
    });
  }

  return items;
}

export function filterCommandPaletteItems(items = [], query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) {
    // Show high-utility actions + core blocks first when empty
    return items.slice(0, 24);
  }

  const scored = [];
  for (const item of items) {
    const label = (item.label || '').toLowerCase();
    const subtitle = (item.subtitle || '').toLowerCase();
    const keywords = (item.keywords || '').toLowerCase();
    let score = 0;

    if (label === q) score += 100;
    else if (label.startsWith(q)) score += 60;
    else if (label.includes(q)) score += 35;

    if (subtitle.includes(q)) score += 16;
    if (keywords.includes(q)) score += 12;

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.item.label.localeCompare(b.item.label));
  return scored.slice(0, 30).map((s) => s.item);
}
