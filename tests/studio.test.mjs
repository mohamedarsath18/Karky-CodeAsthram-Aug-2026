import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import * as Blockly from 'blockly';
import 'blockly/blocks';
import { pythonGenerator } from 'blockly/python';

import '../src/generators/python.js';
import { transpilePythonSubset, executePythonOfflineAsync, executePythonTrace } from '../src/utils/pythonFallbackRunner.js';
import { findMatchingBlockForCodeLine, findCodeLineForBlock } from '../src/utils/blockCodeMapper.js';
import { buildCommandPaletteItems, filterCommandPaletteItems } from '../src/utils/commandPaletteIndex.js';
import { escapeHtml } from '../src/utils/sanitizeHtml.js';
import { ensurePrismGrammars, highlightCode } from '../src/utils/prismHighlight.js';
import { executeJSCode, executeJsTrace } from '../src/utils/jsRunner.js';
import { executeJavaCodeAsync } from '../src/utils/javaRunner.js';
import {
  clearAutosavedWorkspace,
  getTutorialProgress,
  loadAutosavedWorkspace,
  saveAutosavedWorkspace,
  saveTutorialProgress,
  listSavedProjects,
  saveNamedProject,
  deleteSavedProject,
  duplicateSavedProject,
  encodeProjectShareHash,
  decodeProjectShareHash,
} from '../src/utils/workspaceStorage.js';
import { extractTargetBlockType, findCategoryForBlockType, checkWorkspaceStageCompletion } from '../src/utils/tutorialValidator.js';
import { getDuotoneCategoryIconSvg } from '../src/utils/toolboxIconInjector.js';
import { UNIVERSAL_MODULES } from '../src/toolbox/suites.js';
import { STUDIO_MOODS, getStudioMood, setStudioMood, runWithViewTransition, initTheme } from '../src/utils/theme.js';
import {
  clampZoomScale,
  formatZoomPercent,
  computeSafeFramePlacement,
  arrangeWorkspaceBlocks,
  computeNextInsertPosition,
  hasCanvasMetaChanged,
  computeCornerControlsLayout,
  computeFlyoutBounds,
} from '../src/utils/canvasControls.js';

test('pythonFallbackRunner transpiles and executes loops, f-strings, defs, and lists', async () => {
  const pyCode = [
    'def double(n):',
    '    return n * 2',
    'total = 0',
    'for i in range(1, 4):',
    '    total += double(i)',
    'print(f"Total={total}")',
  ].join('\n');

  const js = transpilePythonSubset(pyCode);
  assert.match(js, /function double\(n\)/);

  const res = await executePythonOfflineAsync(pyCode);
  assert.equal(res.status, 'success');
  assert.match(res.output, /Total=12/);
});

test('pythonFallbackRunner supports interactive input prompt pause and resume', async () => {
  const pyCode = 'name = input("Your name: ")\nprint("Hi " + name)';
  const first = await executePythonOfflineAsync(pyCode, []);
  assert.equal(first.status, 'await_input');
  assert.equal(first.prompt, 'Your name: ');

  const second = await executePythonOfflineAsync(pyCode, ['Karky']);
  assert.equal(second.status, 'success');
  assert.match(second.output, /Hi Karky/);
});

test('pythonFallbackRunner handles global statements inside Blockly defs and plain errors', async () => {
  const rocketStyleCode = [
    'def calc_height(t):',
    '    global time, a, height, b, c',
    '    a = -4',
    '    b = 30',
    '    c = 2',
    '    height = (a * t * t) + (b * t) + c',
    '    return height',
    'for time in range(0, 4):',
    '    print(f"t={time} height={calc_height(time)}")',
  ].join('\n');

  const res = await executePythonOfflineAsync(rocketStyleCode);
  assert.equal(res.status, 'success');
  assert.match(res.output, /t=0 height=2/);
  assert.match(res.output, /t=2 height=46/);

  const errRes = await executePythonOfflineAsync('def bad(');
  assert.equal(errRes.status, 'error');
  assert.ok(typeof errRes.error === 'string' && !errRes.error.includes('<span'));
});

test('pythonFallbackRunner escapes HTML output safely', async () => {
  const res = await executePythonOfflineAsync('print("<img src=x onerror=alert(1)>")');
  assert.equal(res.status, 'success');
  assert.ok(!res.output.includes('<img'));
  assert.match(res.output, /&lt;img/);
});

test('pythonFallbackRunner skips global declarations cleanly on invalid assignment', async () => {
  const riverCode = [
    'stops = ["Source", "Valley", "Delta"]',
    'for place in stops:',
    '    print("Arrived at " + place)',
  ].join('\n');
  const res = await executePythonOfflineAsync(riverCode);
  assert.equal(res.status, 'success');
  assert.match(res.output, /Arrived at Valley/);
});

test('blockCodeMapper matches generated lines to corresponding Blockly blocks', () => {
  const makeBlock = (id, type, fieldValues, isShadow = false) => ({
    id,
    type,
    isShadow: () => isShadow,
    inputList: [{ fieldRow: fieldValues.map((v) => ({ getText: () => v })) }],
  });

  const mockWorkspace = {
    getAllBlocks: () => [
      makeBlock('b1', 'variables_set', ['score', '15']),
      makeBlock('b2', 'text_print', ['Threshold Reached!']),
      makeBlock('b3', 'controls_for', ['counter']),
    ],
  };

  const printBlock = findMatchingBlockForCodeLine(mockWorkspace, '  console.log("Threshold Reached!");');
  assert.equal(printBlock?.id, 'b2');

  const loopBlock = findMatchingBlockForCodeLine(mockWorkspace, 'for (let counter = 0; counter < 5; counter++) {');
  assert.equal(loopBlock?.id, 'b3');

  assert.equal(findMatchingBlockForCodeLine(mockWorkspace, '}'), null);
});

test('PrismJS loads grammars and highlights Python, JS, and Java cleanly', async () => {
  await ensurePrismGrammars();
  for (const [lang, sample] of [
    ['python', 'print(42)'],
    ['javascript', 'const total = 10;'],
    ['java', 'System.out.println("ok");'],
  ]) {
    const html = highlightCode(sample, lang);
    assert.match(html, /<span class="token/);
  }
  assert.equal(escapeHtml('<script>'), '&lt;script&gt;');
});

test('executeJSCode and executeJavaCodeAsync execute sample programs in CLI fallback', async () => {
  const jsRes = await executeJSCode('console.log(6 * 7);');
  assert.equal(jsRes.status, 'success');
  assert.match(jsRes.output, /42/);

  const javaRes = await executeJavaCodeAsync(
    'public class Main { public static void main(String[] args) { System.out.println("Hello Java"); } }'
  );
  assert.equal(javaRes.status, 'success');
  assert.match(javaRes.output, /Hello Java/);
});

test('workspaceStorage persists autosave and tutorial progress safely', () => {
  const store = new Map();
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };

  try {
    assert.equal(saveAutosavedWorkspace('javascript', '<xml><block type="x"/></xml>'), true);
    const loaded = loadAutosavedWorkspace();
    assert.equal(loaded?.language, 'javascript');
    assert.match(loaded?.xml || '', /<block/);

    saveTutorialProgress('tut-1', { stageIndex: 2, totalStages: 5, completed: false });
    assert.equal(getTutorialProgress('tut-1')?.stageIndex, 2);
    saveTutorialProgress('tut-1', { stageIndex: 4, totalStages: 5, completed: true });
    assert.equal(getTutorialProgress('tut-1')?.completed, true);

    clearAutosavedWorkspace();
    assert.equal(loadAutosavedWorkspace(), null);
  } finally {
    globalThis.window = prevWindow;
  }
});

test('Blockly XML templates Rocket Launch Height and River Journey generate consistent variables and run offline', async () => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    DOMParser: globalThis.DOMParser,
    Node: globalThis.Node,
    Element: globalThis.Element,
  };
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    DOMParser: dom.window.DOMParser,
    Node: dom.window.Node,
    Element: dom.window.Element,
  });

  try {
    Blockly.common.defineBlocksWithJsonArray([
      {
        type: 'essentials_var_set',
        message0: 'set %1 to %2',
        args0: [{ type: 'field_variable', name: 'VAR', variable: 'item' }, { type: 'input_value', name: 'VALUE' }],
        previousStatement: null,
        nextStatement: null,
      },
      {
        type: 'essentials_var_get',
        message0: '%1',
        args0: [{ type: 'field_variable', name: 'VAR', variable: 'item' }],
        output: null,
      },
      {
        type: 'essentials_num_literal',
        message0: '%1',
        args0: [{ type: 'field_number', name: 'NUM', value: 0 }],
        output: 'Number',
      },
      {
        type: 'essentials_num_arithmetic',
        message0: '%1 %2 %3',
        args0: [
          { type: 'input_value', name: 'A' },
          { type: 'field_dropdown', name: 'OP', options: [['+', 'ADD'], ['-', 'MINUS'], ['*', 'MULTIPLY'], ['/', 'DIVIDE'], ['^', 'POWER']] },
          { type: 'input_value', name: 'B' },
        ],
        output: 'Number',
      },
      {
        type: 'text_literal',
        message0: '%1',
        args0: [{ type: 'field_input', name: 'TEXT', text: '' }],
        output: 'String',
      },
      {
        type: 'text_concat',
        message0: '%1 %2',
        args0: [{ type: 'input_value', name: 'ADD0' }, { type: 'input_value', name: 'ADD1' }],
        output: 'String',
      },
      {
        type: 'text_format',
        message0: '%1 %2',
        args0: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'ARG0' }],
        output: 'String',
      },
      {
        type: 'essentials_list_create',
        message0: '%1 %2 %3 %4 %5',
        args0: [0, 1, 2, 3, 4].map((i) => ({ type: 'input_value', name: `ITEM${i}` })),
        output: 'Array',
      },
      {
        type: 'essentials_list_for_each',
        message0: 'for %1 in %2 %3',
        args0: [
          { type: 'field_variable', name: 'VAR', variable: 'item' },
          { type: 'input_value', name: 'LIST' },
          { type: 'input_statement', name: 'DO' },
        ],
        previousStatement: null,
        nextStatement: null,
      },
    ]);

    const generateFromXml = (relPath) => {
      const xmlText = readFileSync(new URL(relPath, import.meta.url), 'utf8');
      const ws = new Blockly.Workspace();
      try {
        Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(xmlText), ws);
        ws.getBlocksByType('text_concat').forEach((b) => {
          b.itemCount_ = 2;
        });
        ws.getBlocksByType('text_format').forEach((b) => {
          let n = 0;
          while (b.getInput(`ARG${n}`)) n++;
          b.itemCount_ = n;
        });
        ws.getBlocksByType('essentials_list_create').forEach((b) => {
          let n = 0;
          while (b.getInput(`ITEM${n}`)) n++;
          b.itemCount_ = n;
        });
        return pythonGenerator.workspaceToCode(ws);
      } finally {
        ws.dispose();
      }
    };

    const rocketPy = generateFromXml('../src/templates/rocket_launch_height.xml');
    assert.ok(!rocketPy.includes('var_a2'), 'Rocket template must use canonical variable name a, not var_a2');
    assert.ok(rocketPy.includes('a = 5'), 'Rocket template must assign variable a');
    const rocketRes = await executePythonOfflineAsync(rocketPy);
    assert.equal(rocketRes.status, 'success');
    assert.match(rocketRes.output, /At t = 0s: Height = 2 meters/);
    assert.match(rocketRes.output, /At t = 3s: Height = 56 meters/);

    const riverPy = generateFromXml('../src/templates/project17_river_journey.xml');
    assert.ok(!riverPy.includes('river_journey2') && !riverPy.includes('river_journey3'));
    assert.ok(riverPy.includes('for place in river_journey:'));
    const riverRes = await executePythonOfflineAsync(riverPy);
    assert.equal(riverRes.status, 'success');
    assert.match(riverRes.output, /Now flowing through Gaumukh/);
    assert.match(riverRes.output, /Now flowing through Bay of Bengal/);
    assert.match(riverRes.output, /The river has reached the sea!/);
  } finally {
    Object.assign(globalThis, prev);
  }
});

test('toolboxIconInjector produces colorful multi-tone inline SVGs and UNIVERSAL_MODULES avoids duplicate Variables category', () => {
  const categories = [
    'Variables',
    'Scope & Types',
    'Text',
    'Math',
    'Logic',
    'Loops',
    'If/Else',
    'Functions',
    'Sorting',
    'Lists',
    'Dictionaries',
    'Sets',
    'Classes',
    'Pandas',
    'NumPy',
    'Web',
  ];

  for (const label of categories) {
    const svg = getDuotoneCategoryIconSvg(label, label.toLowerCase().replace(/[^a-z0-9]+/g, '_'));
    assert.match(svg, /^<svg\b/);
    assert.ok(!svg.includes('currentColor'), `${label} icon must not use monochrome currentColor stroke`);
    assert.match(svg, /#[0-9a-fA-F]{6}/, `${label} icon must include explicit vibrant hex colors`);
  }

  assert.equal(
    UNIVERSAL_MODULES.some((m) => m.name === 'Variables'),
    false,
    'UNIVERSAL_MODULES must not duplicate the built-in dynamic Variables category'
  );
});

test('theme studio mood presets default to coral-linen, validate unknown IDs, and persist', () => {
  const prevWindow = globalThis.window;
  const prevDoc = globalThis.document;
  const prevStorage = globalThis.localStorage;
  const store = new Map();
  const attrs = new Map();
  const events = [];

  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  globalThis.document = {
    documentElement: {
      getAttribute: (k) => attrs.get(k) || null,
      setAttribute: (k, v) => attrs.set(k, String(v)),
    },
  };
  globalThis.window = {
    dispatchEvent: (ev) => events.push(ev?.type || ev),
  };

  try {
    assert.ok(STUDIO_MOODS.some((m) => m.id === 'coral-linen'));
    assert.equal(getStudioMood(), 'coral-linen');
    assert.equal(setStudioMood('botanical-tide'), 'botanical-tide');
    assert.equal(attrs.get('data-mood'), 'botanical-tide');
    assert.equal(getStudioMood(), 'botanical-tide');
    assert.equal(setStudioMood('invalid-mood'), 'coral-linen');
    assert.equal(attrs.get('data-mood'), 'coral-linen');
    assert.ok(events.includes('python-pop-theme-change'));
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDoc;
    globalThis.localStorage = prevStorage;
  }
});

test('canvasControls clamp zoom bounds cleanly and format zoom percentage', () => {
  assert.equal(clampZoomScale(0.1), 0.3);
  assert.equal(clampZoomScale(5), 3);
  assert.equal(clampZoomScale(0.85), 0.85);
  assert.equal(clampZoomScale(NaN), 1);
  assert.equal(formatZoomPercent(0.85), '85%');
  assert.equal(formatZoomPercent(1.246), '125%');
});

test('runWithViewTransition invokes startViewTransition when supported and falls back safely', () => {
  const prevDoc = globalThis.document;
  const prevWindow = globalThis.window;
  let updated = 0;
  let vtCalled = 0;

  try {
    globalThis.window = { matchMedia: () => ({ matches: false }) };
    globalThis.document = {
      startViewTransition: (cb) => {
        vtCalled += 1;
        cb();
        return { finished: Promise.resolve() };
      },
    };
    runWithViewTransition(() => {
      updated += 1;
    });
    assert.equal(vtCalled, 1);
    assert.equal(updated, 1);

    globalThis.window = { matchMedia: () => ({ matches: true }) };
    runWithViewTransition(() => {
      updated += 1;
    });
    assert.equal(vtCalled, 1, 'reduced-motion skips startViewTransition');
    assert.equal(updated, 2);
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWindow;
  }
});

test('Phase 1 UI components use bespoke StudioIcons instead of react-icons', () => {
  const pillSrc = readFileSync('src/components/CanvasControlPill.jsx', 'utf8');
  assert.equal(
    pillSrc.includes('<Tooltip'),
    false,
    'CanvasControlPill must render native buttons directly rather than Tooltip portal wrappers that drop children'
  );

  const iconCleanFiles = [
    'src/components/modals/TemplatesList.jsx',
    'src/components/modals/InputPromptModal.jsx',
    'src/components/modals/CommandPaletteModal.jsx',
    'src/components/modals/ProjectLibraryModal.jsx',
    'src/components/tutorials/TutorialsList.jsx',
    'src/components/tutorials/TutorialController.jsx',
    'src/components/tutorials/TutorialStep.jsx',
    'src/components/tutorials/TutorialControls.jsx',
    'src/components/common/ToastNotification.jsx',
    'src/components/common/WorkspaceTransitionLoader.jsx',
    'src/components/CanvasControlPill.jsx',
    'src/utils/uiHelpers.jsx',
  ];

  for (const relPath of iconCleanFiles) {
    const src = readFileSync(relPath, 'utf8');
    assert.equal(
      /from\s+['"]react-icons\//.test(src),
      false,
      `${relPath} should import bespoke duotone icons from StudioIcons rather than react-icons`
    );
  }
});

test('blockCodeMapper supports reverse Block -> Code line matching', () => {
  const ws = new Blockly.Workspace();
  const printBlock = ws.newBlock('text_print');
  const txtBlock = ws.newBlock('text');
  txtBlock.setFieldValue('Orbit Ready', 'TEXT');
  printBlock.getInput('TEXT').connection.connect(txtBlock.outputConnection);

  const code = [
    'fuel = 80',
    'print("Orbit Ready")',
    'print("Done")',
  ].join('\n');

  const hit = findCodeLineForBlock(printBlock, code);
  assert.ok(hit);
  assert.equal(hit.lineNumber, 2);
  assert.match(hit.lineText, /Orbit Ready/);
  ws.dispose();
});

test('commandPaletteIndex indexes toolbox blocks, languages, actions, and filters queries cleanly', () => {
  const items = buildCommandPaletteItems({
    currentLanguage: 'python',
    templates: [{ id: 'tpl-rocket', title: 'Rocket Launch Height', language: 'python' }],
    tutorials: [{ id: 'tut-hello', title: 'Python Hello, World!', language: 'python' }],
  });

  assert.ok(items.some((item) => item.category === 'Block' && item.blockType === 'text_print'));
  assert.ok(items.some((item) => item.category === 'Template' && item.label === 'Rocket Launch Height'));
  assert.ok(items.some((item) => item.category === 'Tutorial' && item.label === 'Python Hello, World!'));
  assert.ok(items.some((item) => item.category === 'Action' && item.actionId === 'run'));

  const printMatches = filterCommandPaletteItems(items, 'print');
  assert.ok(printMatches.length > 0);
  assert.ok(printMatches.some((item) => item.blockType === 'text_print'));

  const rocketMatches = filterCommandPaletteItems(items, 'Rocket');
  assert.equal(rocketMatches[0].label, 'Rocket Launch Height');
});

test('executePythonTrace and executeJsTrace produce ordered execution step frames with variables and logs', async () => {
  const pyTrace = await executePythonTrace([
    'fuel = 80',
    'for step in range(1, 3):',
    '    fuel -= 15',
    '    print(fuel)',
  ].join('\n'));

  assert.equal(pyTrace.status, 'success');
  assert.ok(Array.isArray(pyTrace.steps) && pyTrace.steps.length >= 4);
  const lastPyStep = pyTrace.steps[pyTrace.steps.length - 1];
  assert.equal(lastPyStep.variables.fuel, '50');
  assert.deepEqual(lastPyStep.logs, ['65', '50']);

  const jsTrace = await executeJsTrace([
    'let score = 10;',
    'score += 25;',
    'console.log(score);',
  ].join('\n'));

  assert.equal(jsTrace.status, 'success');
  assert.ok(Array.isArray(jsTrace.steps) && jsTrace.steps.length >= 2);
  const lastJsStep = jsTrace.steps[jsTrace.steps.length - 1];
  assert.equal(lastJsStep.variables.score, '35');
  assert.deepEqual(lastJsStep.logs, ['35']);
});

test('tutorialValidator extracts target block type, resolves toolbox category, and checks workspace readiness', () => {
  const stage = {
    actions: [
      { type: 'clearWorkspace' },
      { type: 'addBlock', blockXml: '<block type="text_print" id="print_block"></block>' },
    ],
  };
  const targetType = extractTargetBlockType(stage);
  assert.equal(targetType, 'text_print');
  assert.equal(findCategoryForBlockType('text_print', 'python'), 'Console & I/O');
  assert.equal(findCategoryForBlockType('text_literal', 'python'), 'Text');
  assert.equal(findCategoryForBlockType('controls_for', 'python'), 'Loops');

  const ws = new Blockly.Workspace();
  assert.equal(checkWorkspaceStageCompletion(ws, stage).ready, false);
  ws.newBlock('text_print');
  const check = checkWorkspaceStageCompletion(ws, stage);
  assert.equal(check.ready, true);
  assert.equal(check.presentCount, 1);
  ws.dispose();
});

test('workspaceStorage manages multi-project local library and URL hash round-trip', () => {
  const prevWindow = globalThis.window;
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };

  try {
    const saved = saveNamedProject({
      name: 'Orbit Mission α',
      language: 'python',
      xml: '<xml><block type="text_print"/></xml>',
    });
    assert.ok(saved.id);
    assert.equal(listSavedProjects().length, 1);

    const dup = duplicateSavedProject(saved.id);
    assert.ok(dup);
    assert.equal(listSavedProjects().length, 2);

    const hash = encodeProjectShareHash({
      name: 'Orbit Mission α',
      language: 'python',
      xml: '<xml><block type="text_print"/></xml>',
    });
    assert.match(hash, /^#project=/);
    const decoded = decodeProjectShareHash(hash);
    assert.equal(decoded.name, 'Orbit Mission α');
    assert.equal(decoded.language, 'python');
    assert.equal(decoded.xml, '<xml><block type="text_print"/></xml>');
    assert.equal(decodeProjectShareHash('#project=corrupted!!'), null);

    deleteSavedProject(dup.id);
    assert.equal(listSavedProjects().length, 1);
  } finally {
    globalThis.window = prevWindow;
  }
});

test('canvasControls computeSafeFramePlacement keeps blocks clear of toolbox, top bar, and open inspector', () => {
  const layout = computeSafeFramePlacement({
    bounds: { left: 10, top: 10, right: 610, bottom: 370 },
    containerWidth: 1280,
    containerHeight: 800,
    absLeft: 224,
    absTop: 0,
    isToolboxCollapsed: false,
    isCodePanelOpen: false,
    codePanelWidth: 488,
  });

  // Screen X of block left edge = absLeft + bounds.left * scale + scrollX
  const screenLeft = 224 + 10 * layout.scale + layout.scrollX;
  const screenTop = 10 * layout.scale + layout.scrollY;
  assert.ok(screenLeft >= 260, `Expected screenLeft (${screenLeft}) >= 260 to clear floating toolbox`);
  assert.ok(screenTop >= 84, `Expected screenTop (${screenTop}) >= 84 to clear top floating islands`);

  const narrowLayout = computeSafeFramePlacement({
    bounds: { left: 10, top: 10, right: 710, bottom: 410 },
    containerWidth: 1280,
    containerHeight: 800,
    absLeft: 224,
    absTop: 0,
    isToolboxCollapsed: false,
    isCodePanelOpen: true,
    codePanelWidth: 488,
  });
  const screenRight = 224 + 710 * narrowLayout.scale + narrowLayout.scrollX;
  assert.ok(screenRight <= 776, `Expected screenRight (${screenRight}) <= 776 to clear open CodePanel`);
});

test('pythonFallbackRunner supports bool(), parenthesized floor division, and Aquarium Ecosystem offline', async () => {
  const js = transpilePythonSubset('flag = bool(1)\nhalf = (fish + 2) // 2');
  assert.match(js, /__pyBool\(1\)/);
  assert.match(js, /Math\.trunc\(/);

  const aquariumCode = [
    'fish = int(input("Enter number of fish: "))',
    'plants = int(input("Enter number of aquatic plants: "))',
    'pumps = int(input("Enter number of oxygen pumps: "))',
    'required_support = fish // 2',
    'if plants >= required_support and pumps >= required_support:',
    '  print("Balanced!")',
    'else:',
    '  print("Needs more!")',
  ].join('\n');

  const partial = await executePythonOfflineAsync(aquariumCode, ['4']);
  assert.equal(partial.status, 'await_input');
  assert.match(partial.output, /Enter number of fish: 4/);

  const ok = await executePythonOfflineAsync(aquariumCode, ['4', '2', '2']);
  assert.equal(ok.status, 'success');
  assert.match(ok.output, /Balanced!/);

  const traceOk = await executePythonTrace(aquariumCode, ['4', '2', '2']);
  assert.equal(traceOk.status, 'success');
  assert.equal(traceOk.steps.at(-1).variables.required_support, '2');
});

test('CodePanel does not use Element.scrollIntoView which causes horizontal layout shifts when collapsed', () => {
  const cpSrc = readFileSync('src/components/CodePanel.jsx', 'utf8');
  const catSrc = readFileSync('src/plugins/custom-toolbox/CustomCollapsibleCategory.js', 'utf8');
  const tbCss = readFileSync('src/styles/toolbox.css', 'utf8');
  assert.equal(cpSrc.includes('.scrollIntoView('), false);
  assert.equal(catSrc.includes('.scrollIntoView('), false);
  assert.equal(/\.blocklyFlyout[^}]*top:\s*76px/s.test(tbCss), false, 'Flyout must be positioned via Blockly SVG transform, never CSS top/left override');
  assert.equal(tbCss.includes('display 0.18s allow-discrete'), false, 'Flyout must hide instantaneously on drag start without allow-discrete lag');
});

test('Toolbar removes redundant "Karky Tamil Academy" label text beside vector KarkyAcademyLogo link', () => {
  const toolbarSrc = readFileSync('src/components/Toolbar.jsx', 'utf8');
  assert.equal(toolbarSrc.includes('Karky Tamil Academy</span>'), false);
  assert.match(toolbarSrc, /KarkyAcademyLogo/);
});

test('canvasControls arrangeWorkspaceBlocks packs multi-stack blocks into non-overlapping 2D grid columns with undo group', () => {
  const movedPositions = new Map();
  let groupCalls = 0;
  const mockBlocks = [
    { id: 'b1', getRelativeToSurfaceXY: () => ({ x: 10, y: 10 }), getHeightWidth: () => ({ width: 220, height: 140 }), moveTo: (p) => movedPositions.set('b1', p), moveBy: (dx, dy) => movedPositions.set('b1', { x: 10 + dx, y: 10 + dy }) },
    { id: 'b2', getRelativeToSurfaceXY: () => ({ x: 10, y: 10 }), getHeightWidth: () => ({ width: 210, height: 130 }), moveTo: (p) => movedPositions.set('b2', p), moveBy: (dx, dy) => movedPositions.set('b2', { x: 10 + dx, y: 10 + dy }) },
    { id: 'b3', getRelativeToSurfaceXY: () => ({ x: 10, y: 10 }), getHeightWidth: () => ({ width: 240, height: 160 }), moveTo: (p) => movedPositions.set('b3', p), moveBy: (dx, dy) => movedPositions.set('b3', { x: 10 + dx, y: 10 + dy }) },
  ];
  const mockWs = {
    scale: 0.85,
    getTopBlocks: () => mockBlocks,
    getAllBlocks: () => mockBlocks,
    getBlocksBoundingBox: () => ({ left: 20, top: 20, right: 540, bottom: 380 }),
    getMetricsManager: () => ({ getAbsoluteMetrics: () => ({ left: 224, top: 0 }) }),
    setScale: () => {},
    scroll: () => {},
  };
  const groupStates = [];
  const mockEventsApi = {
    setGroup: (state) => groupStates.push(state),
  };
  const arranged = arrangeWorkspaceBlocks(mockWs, {
    containerWidth: 1280,
    containerHeight: 800,
    maxRowWidth: 520,
    eventsApi: mockEventsApi,
  });
  assert.equal(arranged, true);
  assert.deepEqual(groupStates, [true, false]);
  const p1 = movedPositions.get('b1');
  const p2 = movedPositions.get('b2');
  const p3 = movedPositions.get('b3');
  assert.ok(p1 && p2 && p3);
  assert.notDeepEqual(p1, p2);
  assert.notDeepEqual(p2, p3);
  assert.ok(p2.x > p1.x + 200, 'Second stack should pack horizontally into column 2');
  assert.ok(p3.y > p1.y + 120, 'Third stack should wrap onto row 2 inside maxRowWidth');
});

test('canvasControls computeNextInsertPosition cascades placements and hasCanvasMetaChanged deduplicates equal state', () => {
  const first = computeNextInsertPosition(0);
  const second = computeNextInsertPosition(1);
  assert.ok(second.dx > first.dx && second.dy > first.dy);

  assert.equal(hasCanvasMetaChanged({ scale: 0.85, canUndo: false, canRedo: false }, { scale: 0.85, canUndo: false, canRedo: false }), false);
  assert.equal(hasCanvasMetaChanged({ scale: 0.85, canUndo: false, canRedo: false }, { scale: 1.0, canUndo: false, canRedo: false }), true);
  assert.equal(hasCanvasMetaChanged({ scale: 0.85, canUndo: false, canRedo: false }, { scale: 0.85, canUndo: true, canRedo: false }), true);
});

test('theme defaults to light when unset even if OS prefers dark, and Dark Mode uses lifted practical slate tokens + adaptive icon variables', () => {
  const prevWindow = globalThis.window;
  const prevDoc = globalThis.document;
  const prevStorage = globalThis.localStorage;
  const store = new Map();
  const attrs = new Map();

  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  globalThis.document = {
    documentElement: {
      getAttribute: (k) => attrs.get(k) || null,
      setAttribute: (k, v) => attrs.set(k, String(v)),
      removeAttribute: (k) => attrs.delete(k),
    },
    querySelector: () => null,
  };
  globalThis.window = {
    matchMedia: () => ({ matches: true }),
    dispatchEvent: () => {},
    addEventListener: () => {},
  };

  try {
    initTheme();
    assert.equal(attrs.get('data-theme'), 'light', 'Default theme must be light even when OS prefers dark');
    const htmlSrc = readFileSync('index.html', 'utf8');
    assert.equal(htmlSrc.includes("var resolved = valid || 'light'"), true);

    const varsCss = readFileSync('src/styles/theme_variables.css', 'utf8');
    assert.match(varsCss, /\[data-theme="dark"\][^}]*--bg-0:\s*#171D28/s);
    assert.match(varsCss, /\[data-theme="dark"\][^}]*--icon-slate:\s*#F1F5F9/s);

    const iconsSrc = readFileSync('src/components/icons/StudioIcons.jsx', 'utf8');
    assert.match(iconsSrc, /var\(--icon-slate/);
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDoc;
    globalThis.localStorage = prevStorage;
  }
});

test('corner controls layout aligns Trashcan and Backpack cleanly without CSS hover transform jitter', () => {
  const layout = computeCornerControlsLayout({
    absoluteMetrics: { left: 240, top: 0 },
    viewMetrics: { width: 1120, height: 700 },
  });

  // Same shared bottom baseline, non-overlapping with an exact horizontal gap
  assert.equal(layout.trash.top + layout.trash.height, layout.backpack.top + layout.backpack.height);
  assert.ok(
    layout.backpack.left + layout.backpack.width + 12 <= layout.trash.left,
    `Backpack right (${layout.backpack.left + layout.backpack.width}) must stay clear left of Trash (${layout.trash.left})`
  );

  // Zero CSS transform on SVG <g> controls (which breaks SVG transform="translate(...)" on hover)
  const toolboxCss = readFileSync('src/styles/toolbox.css', 'utf8');
  const stylesCss = readFileSync('src/styles.css', 'utf8');
  assert.doesNotMatch(toolboxCss, /\.blocklyTrash:hover\s*\{[^}]*transform\s*:/s);
  assert.doesNotMatch(toolboxCss, /\.blocklyTrash[^{]*\{[^}]*transition:[^;]*transform/s);
  assert.doesNotMatch(stylesCss, /\.blocklyTrash[^{]*\{[^}]*transition:[^;]*transform/s);
});

test('all floating workspace panels enforce non-overlapping zones across states', () => {
  const desktopFlyout = computeFlyoutBounds({
    origX: 224,
    viewHeight: 720,
    isToolboxCollapsed: false,
    viewportWidth: 1366,
  });
  // Flyout clears 240px toolbox on left, 76px toolbar on top, and 80px bottom HUD rail
  assert.ok(desktopFlyout.x >= 252, `Flyout x (${desktopFlyout.x}) must leave gap after 240px toolbox`);
  assert.equal(desktopFlyout.y, 76);
  assert.ok(
    desktopFlyout.y + desktopFlyout.height <= 720 - 80,
    'Flyout bottom must stay above bottom HUD rail (CanvasControlPill & StudioDock)'
  );

  const collapsedFlyout = computeFlyoutBounds({
    origX: 0,
    viewHeight: 720,
    isToolboxCollapsed: true,
    viewportWidth: 1366,
  });
  assert.equal(collapsedFlyout.x, 16);

  // Sidebar collapse button lives in Toolbar instead of floating over Flyout top-left
  const appSrc = readFileSync('src/App.jsx', 'utf8');
  const toolbarSrc = readFileSync('src/components/Toolbar.jsx', 'utf8');
  assert.match(appSrc, /workspace-bottom-rail/);
  assert.match(toolbarSrc, /toolbox-collapse-toggle/);
  assert.doesNotMatch(appSrc, /className="toolbox-collapse-toggle"/);

  // WorkspaceSearch and Tutorial walkthrough clear Toolbar, CodePanel, and bottom-right controls
  const stylesCss = readFileSync('src/styles.css', 'utf8');
  const tutorialsCss = readFileSync('src/styles/tutorials.css', 'utf8');
  assert.match(stylesCss, /\.workspace-bottom-rail/);
  assert.match(stylesCss, /\.blockly-ws-search/);
  assert.match(tutorialsCss, /bottom:\s*92px/);

  // Normal workspace mouse wheel zooms smoothly instead of scrolling blocks up/down
  const editorSrc = readFileSync('src/components/BlocklyEditor.jsx', 'utf8');
  assert.match(editorSrc, /move:\s*\{[\s\S]*?wheel:\s*false[\s\S]*?zoom:\s*\{[\s\S]*?wheel:\s*true/);
});
