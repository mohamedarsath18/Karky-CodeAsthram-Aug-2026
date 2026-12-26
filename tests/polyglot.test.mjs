import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost' });
globalThis.DOMParser = dom.window.DOMParser;
globalThis.XMLSerializer = dom.window.XMLSerializer;
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;

import * as Blockly from 'blockly';
import 'blockly/blocks';
globalThis.Blockly = Blockly;

import '../src/generators/python.js';
import '../src/generators/python/sorting.js';
import '../src/generators/python/unified.js';
import '../src/generators/python/turtle.js';
import '../src/generators/python/stage.js';
import '../src/generators/python/builtins.js';
import '../src/modules/essentials/unified_blocks.js';
import '../src/modules/essentials/list_operations.js';
import '../src/modules/essentials/dict_operations.js';
import '../src/modules/stage_blocks.js';

// Register minimal core block shapes for Node headless XML parsing (same pattern as studio.test.mjs)
Blockly.common.defineBlocksWithJsonArray([
  {
    type: 'essentials_var_set',
    message0: 'set %1 to %2',
    args0: [
      { type: 'field_input', name: 'VAR', text: 'item' },
      { type: 'input_value', name: 'VALUE' },
    ],
    previousStatement: null,
    nextStatement: null,
  },
  {
    type: 'essentials_var_get',
    message0: '%1',
    args0: [{ type: 'field_input', name: 'VAR', text: 'item' }],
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
      { type: 'field_dropdown', name: 'OP', options: [['+', 'ADD'], ['-', 'MINUS'], ['×', 'MULTIPLY'], ['÷', 'DIVIDE'], ['//', 'FLOOR_DIVIDE'], ['%', 'MODULO'], ['^', 'POWER']] },
      { type: 'input_value', name: 'B' },
    ],
    output: 'Number',
  },
  {
    type: 'text_literal',
    message0: '"%1"',
    args0: [{ type: 'field_input', name: 'TEXT', text: '' }],
    output: 'String',
  },
]);
import { ensureAllLanguageGenerators } from '../src/modules/lazyModuleLoader.js';
import {
  CORE_UNIVERSAL_MODULE_NAMES,
  JAVA_MODULES,
  JAVASCRIPT_MODULES,
  STAGE_PLAYGROUND_MODULES,
  UNIVERSAL_MODULES,
} from '../src/toolbox/suites.js';
import { getToolboxConfig } from '../src/toolbox/toolboxConfig.js';
import {
  analyzeWorkspaceCompatibility,
  generateAllLanguages,
  getBlockLanguageCompatibility,
  syncWorkspaceCompatibilityWarnings,
} from '../src/utils/polyglotRegistry.js';
import { loadSharedWorkspaceProject, saveSharedWorkspaceProject, clearAutosavedWorkspace } from '../src/utils/workspaceStorage.js';
import { validateJavaProgram } from '../src/utils/javaValidator.js';

await ensureAllLanguageGenerators({ proMode: false });

test('Polyglot Core toolbox is unified across Python, JavaScript, and Java', () => {
  const pyCore = getToolboxConfig('python', { proMode: false });
  const jsCore = getToolboxConfig('javascript', { proMode: false });
  const javaCore = getToolboxConfig('java', { proMode: false });

  const extractNames = (cfg) => cfg.contents.filter((c) => c.kind === 'category').map((c) => c.name);
  assert.deepEqual(extractNames(jsCore), extractNames(pyCore));
  assert.deepEqual(extractNames(javaCore), extractNames(pyCore));
  assert.ok(extractNames(pyCore).length <= 10);
});

test('100% of Core, Stage, JS, and Java blocks have generators across Python, JavaScript, and Java', () => {
  const pyFb = globalThis.Python?.forBlock || {};
  const py = globalThis.Python || {};
  const jsFb = globalThis.JavaScript?.forBlock || {};
  const jaFb = globalThis.Java?.forBlock || {};

  const coreSet = new Set(CORE_UNIVERSAL_MODULE_NAMES);
  const coreBlocks = [
    ...new Set(
      UNIVERSAL_MODULES.filter((m) => coreSet.has(m.name))
        .flatMap((m) => m.blocks.map((b) => (typeof b === 'string' ? b : b.type)))
        .filter((t) => t && t !== 'essentials_math_special')
    ),
  ];

  for (const type of coreBlocks) {
    assert.ok(pyFb[type] || py[type], `Missing Python generator for Core block "${type}"`);
    assert.ok(jsFb[type], `Missing JavaScript generator for Core block "${type}"`);
    assert.ok(jaFb[type], `Missing Java generator for Core block "${type}"`);
  }

  for (const [suiteName, mods] of [
    ['STAGE_PLAYGROUND_MODULES', STAGE_PLAYGROUND_MODULES],
    ['JAVASCRIPT_MODULES', JAVASCRIPT_MODULES],
    ['JAVA_MODULES', JAVA_MODULES],
  ]) {
    const types = [...new Set(mods.flatMap((m) => m.blocks.map((b) => (typeof b === 'string' ? b : b.type))))];
    for (const type of types) {
      assert.ok(pyFb[type] || py[type], `Missing Python generator for ${suiteName} block "${type}"`);
      assert.ok(jsFb[type], `Missing JavaScript generator for ${suiteName} block "${type}"`);
      assert.ok(jaFb[type], `Missing Java generator for ${suiteName} block "${type}"`);
    }
  }
});

test('Java static type inference avoids var redeclarations and handles float division cleanly', () => {
  if (!Blockly.Blocks['numpy_array_create']) {
    Blockly.Blocks['numpy_array_create'] = { init() { this.setOutput(true, null); } };
  }
  const ws = new Blockly.Workspace();
  try {
    const xml = `<xml xmlns="https://developers.google.com/blockly/xml">
      <block type="essentials_var_set" x="10" y="10">
        <field name="VAR">score</field>
        <value name="VALUE"><block type="essentials_num_literal"><field name="NUM">5</field></block></value>
        <next>
          <block type="essentials_var_set">
            <field name="VAR">score</field>
            <value name="VALUE">
              <block type="essentials_num_arithmetic">
                <field name="OP">DIVIDE</field>
                <value name="A"><block type="essentials_var_get"><field name="VAR">score</field></block></value>
                <value name="B"><block type="essentials_num_literal"><field name="NUM">2</field></block></value>
              </block>
            </value>
            <next>
              <block type="essentials_var_set">
                <field name="VAR">label</field>
                <value name="VALUE"><block type="text_literal"><field name="TEXT">Result</field></block></value>
                <next>
                  <block type="text_print">
                    <value name="TEXT"><block type="essentials_var_get"><field name="VAR">score</field></block></value>
                  </block>
                </next>
              </block>
            </next>
          </block>
        </next>
      </block>
    </xml>`;
    Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(xml), ws);

    const { codes, compatibility } = generateAllLanguages(ws);
    assert.equal(compatibility.python.compatible, true);
    assert.equal(compatibility.javascript.compatible, true);
    assert.equal(compatibility.java.compatible, true);

    // Java emits double (promoted from int + division) on first assign and bare assign on second
    assert.match(codes.java, /\bdouble score = 5;/);
    assert.match(codes.java, /\n\s*score = \(\(double\)/);
    assert.doesNotMatch(codes.java, /\bvar score\b/);
    assert.match(codes.java, /\bString label = "Result";/);

    // JavaScript emits let on first declaration and bare assignment on second
    const letMatches = codes.javascript.match(/\blet score =/g) || [];
    assert.equal(letMatches.length, 1);
    assert.match(codes.javascript, /\nscore = /);

    const val = validateJavaProgram(codes.java);
    assert.equal(val.valid, true, JSON.stringify(val.errors));
  } finally {
    ws.dispose();
  }
});

test('All 20 external project XML templates compile simultaneously into Python, JavaScript, and Java', () => {
  const templatesDir = path.resolve(process.cwd(), 'src', 'templates');
  const xmlFiles = fs.readdirSync(templatesDir).filter((f) => f.endsWith('.xml'));
  assert.ok(xmlFiles.length >= 20, `Expected >= 20 XML templates, got ${xmlFiles.length}`);

  for (const file of xmlFiles) {
    const xmlText = fs.readFileSync(path.join(templatesDir, file), 'utf8');
    const xmlDom = Blockly.utils.xml.textToDom(xmlText);
    for (const el of xmlDom.querySelectorAll('block, shadow')) {
      const bt = el.getAttribute('type');
      if (!bt || Blockly.Blocks[bt]) continue;
      const directChildren = Array.from(el.children || []);
      const fields = directChildren.filter((c) => c.tagName === 'field').map((c) => c.getAttribute('name')).filter(Boolean);
      const values = directChildren.filter((c) => c.tagName === 'value').map((c) => c.getAttribute('name')).filter(Boolean);
      const stmts = directChildren.filter((c) => c.tagName === 'statement').map((c) => c.getAttribute('name')).filter(Boolean);
      const isValue = el.parentElement?.tagName === 'value';
      const hasNext = Boolean(directChildren.find((c) => c.tagName === 'next')) || el.parentElement?.tagName === 'next' || el.parentElement?.tagName === 'statement';
      Blockly.Blocks[bt] = {
        init() {
          for (const v of values) this.appendValueInput(v);
          for (const s of stmts) this.appendStatementInput(s);
          const dummy = this.appendDummyInput();
          for (const f of fields) {
            dummy.appendField(
              f === 'VAR' ? new Blockly.FieldVariable('item') : new Blockly.FieldTextInput(''),
              f
            );
          }
          if (isValue) this.setOutput(true, null);
          if (hasNext || !isValue) {
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
          }
        },
      };
    }
  }

  for (const file of xmlFiles) {
    if (!Blockly.Blocks['numpy_array_create']) {
    Blockly.Blocks['numpy_array_create'] = { init() { this.setOutput(true, null); } };
  }
  const ws = new Blockly.Workspace();
    try {
      const xmlText = fs.readFileSync(path.join(templatesDir, file), 'utf8');
      Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(xmlText), ws);
      const { codes } = generateAllLanguages(ws);
      assert.ok(codes.python.trim().length > 0, `${file} emitted empty Python`);
      assert.ok(codes.javascript.trim().length > 0, `${file} emitted empty JavaScript`);
      assert.ok(codes.java.trim().length > 0, `${file} emitted empty Java`);
      assert.doesNotMatch(codes.javascript, /Error generating javascript code:/i, `${file} crashed JS`);
      assert.doesNotMatch(codes.java, /Error generating java code:/i, `${file} crashed Java`);
    } finally {
      ws.dispose();
    }
  }
});

test('Tier-3 Python exclusive blocks trigger non-destructive compatibility badges and safe JS/Java comments', () => {
  const compat = getBlockLanguageCompatibility('numpy_array_create');
  assert.equal(compat.tier, 'exclusive');
  assert.deepEqual(compat.supportedLanguages, ['python']);

  if (!Blockly.Blocks['numpy_array_create']) {
    Blockly.Blocks['numpy_array_create'] = { init() { this.setOutput(true, null); } };
  }
  const ws = new Blockly.Workspace();
  try {
    const blk = ws.newBlock('numpy_array_create');
    blk.initSvg?.();
    const { codes, compatibility } = generateAllLanguages(ws);

    assert.equal(compatibility.python.compatible, true);
    assert.equal(compatibility.javascript.compatible, false);
    assert.equal(compatibility.java.compatible, false);
    assert.equal(compatibility.javascript.unsupportedBlocks.length, 1);
    assert.match(codes.javascript, /requires Python target/i);
    assert.match(codes.java, /requires Python target/i);

    const warningCalls = [];
    const origSetWarning = blk.setWarningText.bind(blk);
    blk.setWarningText = (msg, id) => {
      warningCalls.push({ msg, id });
      return origSetWarning(msg, id);
    };

    syncWorkspaceCompatibilityWarnings(ws, 'javascript');
    assert.ok(warningCalls.some((c) => c.id === 'polyglot-compat' && String(c.msg).includes('Python')));
    syncWorkspaceCompatibilityWarnings(ws, 'python');
    assert.deepEqual(warningCalls[warningCalls.length - 1], { msg: null, id: 'polyglot-compat' });
  } finally {
    ws.dispose();
  }
});

test('Shared workspace storage persists unified project across language switches without wiping', () => {
  const storageMap = new Map();
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
      removeItem: (k) => storageMap.delete(k),
      clear: () => storageMap.clear(),
    },
  };
  try {
    clearAutosavedWorkspace();
    const sampleXml = '<xml xmlns="https://developers.google.com/blockly/xml"><block type="text_print"/></xml>';
    saveSharedWorkspaceProject('javascript', sampleXml);
    const loaded = loadSharedWorkspaceProject();
    assert.equal(loaded?.language, 'javascript');
    assert.equal(loaded?.xml, sampleXml);

    saveSharedWorkspaceProject('java', sampleXml);
    const loadedAfterSwitch = loadSharedWorkspaceProject();
    assert.equal(loadedAfterSwitch?.language, 'java');
    assert.equal(loadedAfterSwitch?.xml, sampleXml);
  } finally {
    globalThis.window = prevWindow;
  }
});

test('Rocket Launch Height compiles cleanly in JS/Java and executes across all 3 runtimes cleanly', async () => {
  const { executeJavaCodeAsync } = await import('../src/utils/javaRunner.js');
  const { executeJSCode } = await import('../src/utils/jsRunner.js');
  const { executePythonOfflineAsync } = await import('../src/utils/pythonFallbackRunner.js');

  const greetingJava = `public class Main {
    public static void main(String[] args) {
        final String userName = "Alex";
        int currentHour = 14;
        String greeting = "Hello";
        if (currentHour < 12) {
            greeting = "Good Morning";
        }
        System.out.println(String.valueOf(greeting) + String.valueOf(", ") + String.valueOf(userName));
    }
}`;
  const runRes = await executeJavaCodeAsync(greetingJava);
  assert.equal(runRes.status, 'success', JSON.stringify(runRes));
  assert.match(runRes.output, /^Hello, Alex$/);

  const xmlText = fs.readFileSync(path.resolve(process.cwd(), 'src', 'templates', 'rocket_launch_height.xml'), 'utf8');
  const ws = new Blockly.Workspace();
  try {
    Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(xmlText), ws);
    const { codes } = generateAllLanguages(ws);
    assert.match(codes.javascript, /Math\.pow/);
    assert.doesNotMatch(codes.javascript, /\b(ADD|MULTIPLY|POWER|var_time|var_a)\b/);
    assert.match(codes.java, /Math\.pow/);
    assert.doesNotMatch(codes.java, /Error in procedures_defreturn|Expecting tuple/);

    const jsExec = await executeJSCode(codes.javascript);
    assert.equal(jsExec.status, 'success', JSON.stringify(jsExec));
    assert.match(jsExec.output, /At t = 3s: Height = 56 meters/);

    const javaExec = await executeJavaCodeAsync(codes.java);
    assert.equal(javaExec.status, 'success', JSON.stringify(javaExec));
    assert.match(javaExec.output, /At t = 3s: Height = 56 meters/);

    // Verify offline Python runner executes Rocket Launch Height cleanly (even with global height inside def)
    const rocketPy = `
a = 0
b = 0
c = 0
t = 0
def rocket_height(t):
    global time, a, height, b, c
    a = 5
    b = 3
    c = 2
    return a * (t ** 2) + b * t + c

for time in range(4):
    height = rocket_height(time)
    print(f"At t = {time}s: Height = {height} meters")
`;
    const pyExec = await executePythonOfflineAsync(rocketPy);
    assert.equal(pyExec.status, 'success', JSON.stringify(pyExec));
    assert.match(pyExec.output, /At t = 3s: Height = 56 meters/);
    const wsPyExec = await executePythonOfflineAsync(codes.python);
    assert.equal(wsPyExec.status, 'success', JSON.stringify(wsPyExec));
  } finally {
    ws.dispose();
  }
});

test('App.jsx language switcher is lossless (never clears workspace on language swap)', () => {
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src', 'App.jsx'), 'utf8');
  const handlerMatch = appSrc.match(/const handleLanguageChange = useCallback\(([\s\S]*?)\n  \}, \[currentLanguage/);
  assert.ok(handlerMatch, 'Expected handleLanguageChange callback in App.jsx');
  const body = handlerMatch[1];
  assert.doesNotMatch(body, /mainWorkspace\.clear\(/, 'Language switch must NEVER clear workspace');
  assert.doesNotMatch(body, /clearWorkspaceAndLoadFromXml/, 'Language switch must NEVER wipe workspace XML');
  assert.match(body, /refreshPolyglotState/, 'Language switch must refresh live 3-language preview');
  assert.match(body, /saveSharedWorkspaceProject/, 'Language switch must persist shared project target');
});

test('Zero duplicate forBlock assignments across Python, JS, and Java generator suites', () => {
  for (const langDir of ['python', 'javascript', 'java']) {
    const dir = path.resolve(process.cwd(), 'src', 'generators', langDir);
    const seen = new Map();
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
      const txt = fs.readFileSync(path.join(dir, file), 'utf8');
      for (const m of txt.matchAll(/forBlock\['([^']+)'\]\s*=/g)) {
        const list = seen.get(m[1]) || [];
        list.push(file);
        seen.set(m[1], list);
      }
    }
    const dupes = [...seen.entries()].filter(([, files]) => files.length > 1);
    assert.deepEqual(dupes, [], `Duplicate ${langDir} forBlock registrations: ${JSON.stringify(dupes)}`);
  }
});

test('100% Pro UNIVERSAL_MODULES and PYTHON_MODULES either bridge to JS/Java or declare tier:exclusive', async () => {
  const { PYTHON_MODULES } = await import('../src/toolbox/suites.js');
  const jsFb = globalThis.JavaScript?.forBlock || {};
  const jaFb = globalThis.Java?.forBlock || {};

  for (const mod of UNIVERSAL_MODULES) {
    for (const b of mod.blocks || []) {
      const t = typeof b === 'string' ? b : b?.type;
      if (!t) continue;
      const compat = getBlockLanguageCompatibility(t);
      if (compat.tier !== 'exclusive') {
        assert.ok(jsFb[t], `UNIVERSAL non-exclusive block "${t}" missing JS generator`);
        assert.ok(jaFb[t], `UNIVERSAL non-exclusive block "${t}" missing Java generator`);
      }
    }
  }
  for (const mod of PYTHON_MODULES) {
    for (const b of mod.blocks || []) {
      const t = typeof b === 'string' ? b : b?.type;
      if (!t) continue;
      const compat = getBlockLanguageCompatibility(t);
      assert.equal(compat.tier, 'exclusive', `PYTHON_MODULES block "${t}" must be flagged tier:exclusive`);
    }
  }
});

test('All 40 inline JS & Java templates cross-compile across Python, JS, and Java cleanly', () => {
  const indexSrc = fs.readFileSync(path.resolve(process.cwd(), 'src', 'templates', 'index.js'), 'utf8');
  const inlineTemplates = [...indexSrc.matchAll(/const\s+((?:JS|JAVA)_\w+_XML)\s*=\s*`([\s\S]*?<\/xml>)`/g)];
  assert.equal(inlineTemplates.length, 40, `Expected 40 inline JS/Java templates, found ${inlineTemplates.length}`);

  const schemaMap = new Map();
  for (const [, , rawXml] of inlineTemplates) {
    const xmlDom = Blockly.utils.xml.textToDom(rawXml);
    for (const el of xmlDom.querySelectorAll('block, shadow')) {
      const bt = el.getAttribute('type');
      if (!bt || Blockly.Blocks[bt]) continue;
      if (!schemaMap.has(bt)) {
        schemaMap.set(bt, { vals: new Set(), stmts: new Set(), flds: new Set(), isVal: false, isStmt: false });
      }
      const entry = schemaMap.get(bt);
      const children = Array.from(el.children || []);
      children.filter((c) => c.tagName === 'value').forEach((c) => c.getAttribute('name') && entry.vals.add(c.getAttribute('name')));
      children.filter((c) => c.tagName === 'statement').forEach((c) => c.getAttribute('name') && entry.stmts.add(c.getAttribute('name')));
      children.filter((c) => c.tagName === 'field').forEach((c) => c.getAttribute('name') && entry.flds.add(c.getAttribute('name')));
      if (el.parentElement?.tagName === 'value') entry.isVal = true;
      else if (el.parentElement?.tagName !== 'xml' || children.some((c) => c.tagName === 'next')) entry.isStmt = true;
    }
  }

  for (const [bt, spec] of schemaMap.entries()) {
    Blockly.Blocks[bt] = {
      init() {
        for (const v of spec.vals) this.appendValueInput(v);
        for (const s of spec.stmts) this.appendStatementInput(s);
        const d = this.appendDummyInput();
        for (const f of spec.flds) {
          d.appendField(f === 'VAR' ? new Blockly.FieldVariable('x') : new Blockly.FieldTextInput(''), f);
        }
        if (spec.isVal) {
          this.setOutput(true, null);
        } else {
          this.setPreviousStatement(true, null);
          this.setNextStatement(true, null);
        }
      },
    };
  }

  for (const [, name, rawXml] of inlineTemplates) {
    const xmlDom = Blockly.utils.xml.textToDom(rawXml);
    const ws = new Blockly.Workspace();
    try {
      try {
        Blockly.Xml.domToWorkspace(xmlDom, ws);
      } catch (err) {
        throw new Error(`${name} XML load failed: ${err.message}`);
      }
      const { codes } = generateAllLanguages(ws);
      assert.ok(codes.python.trim().length > 0, `${name} emitted empty Python`);
      assert.ok(codes.javascript.trim().length > 0, `${name} emitted empty JS`);
      assert.ok(codes.java.trim().length > 0, `${name} emitted empty Java`);
      assert.doesNotMatch(codes.javascript, /Error generating|Error in /i, `${name} errored in JS`);
      assert.doesNotMatch(codes.java, /Error generating|Error in /i, `${name} errored in Java`);
    } finally {
      ws.dispose();
    }
  }
});

test('Java promotes shared cross-method variables to static fields, emits Objects.equals for Strings, and supports interactive Scanner', async () => {
  const { executeJavaCodeAsync } = await import('../src/utils/javaRunner.js');

  const ws = new Blockly.Workspace();
  try {
    const xml = `<xml xmlns="https://developers.google.com/blockly/xml">
      <block type="procedures_defnoreturn" x="10" y="10">
        <field name="NAME">bump</field>
        <statement name="STACK">
          <block type="essentials_var_set">
            <field name="VAR">total</field>
            <value name="VALUE">
              <block type="essentials_num_arithmetic">
                <field name="OP">ADD</field>
                <value name="A"><block type="essentials_var_get"><field name="VAR">total</field></block></value>
                <value name="B"><block type="essentials_num_literal"><field name="NUM">5</field></block></value>
              </block>
            </value>
          </block>
        </statement>
      </block>
      <block type="essentials_var_set" x="10" y="160">
        <field name="VAR">total</field>
        <value name="VALUE"><block type="essentials_num_literal"><field name="NUM">10</field></block></value>
        <next>
          <block type="procedures_callnoreturn">
            <mutation name="bump"></mutation>
            <next>
              <block type="text_print">
                <value name="TEXT"><block type="essentials_var_get"><field name="VAR">total</field></block></value>
              </block>
            </next>
          </block>
        </next>
      </block>
    </xml>`;
    Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(xml), ws);
    const { codes } = generateAllLanguages(ws);
    assert.match(codes.java, /private static int total = 0;/);
    const val = validateJavaProgram(codes.java);
    assert.equal(val.valid, true, JSON.stringify(val.errors));
    const exec = await executeJavaCodeAsync(codes.java);
    assert.equal(exec.status, 'success', JSON.stringify(exec));
    assert.match(exec.output, /15/);
  } finally {
    ws.dispose();
  }

  // Test interactive Scanner prompt & resume
  const scannerJava = `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        System.out.println("Name?");
        String name = new Scanner(System.in).nextLine();
        System.out.println("Hi " + name);
    }
}`;
  const pauseRes = await executeJavaCodeAsync(scannerJava, { inputs: [] });
  assert.equal(pauseRes.status, 'await_input');
  assert.match(pauseRes.prompt, /Name\?/);
  const resumeRes = await executeJavaCodeAsync(scannerJava, { inputs: ['Maya'] });
  assert.equal(resumeRes.status, 'success', JSON.stringify(resumeRes));
  assert.match(resumeRes.output, /Hi Maya/);

  // Test cast expressions + try/catch wrapping Scanner (e.g. Speedy Science pattern)
  const castScannerJava = `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        try {
            System.out.println("Distance?");
            double d = (float) new Scanner(System.in).nextLine();
            System.out.println("Double=" + (d * 2));
        } catch (Exception e2) {
            System.out.println("Invalid");
        }
    }
}`;
  const castPause = await executeJavaCodeAsync(castScannerJava, { inputs: [] });
  assert.equal(castPause.status, 'await_input');
  const castResume = await executeJavaCodeAsync(castScannerJava, { inputs: ['12.5'] });
  assert.equal(castResume.status, 'success', JSON.stringify(castResume));
  assert.match(castResume.output, /Double=25/);
});

test('control_math_stats SUM and Java Objects.equals string equality execute with parity', async () => {
  const { executeJavaCodeAsync } = await import('../src/utils/javaRunner.js');
  const { executeJSCode } = await import('../src/utils/jsRunner.js');

  const ws = new Blockly.Workspace();
  try {
    const xml = `<xml xmlns="https://developers.google.com/blockly/xml">
      <block type="essentials_var_set" x="10" y="10">
        <field name="VAR">word</field>
        <value name="VALUE"><block type="text"><field name="TEXT">hello</field></block></value>
        <next>
          <block type="controls_if">
            <value name="IF0">
              <block type="logic_compare">
                <field name="OP">EQ</field>
                <value name="A"><block type="essentials_var_get"><field name="VAR">word</field></block></value>
                <value name="B"><block type="text"><field name="TEXT">hello</field></block></value>
              </block>
            </value>
            <statement name="DO0">
              <block type="text_print">
                <value name="TEXT"><block type="text"><field name="TEXT">MATCH</field></block></value>
              </block>
            </statement>
            <next>
              <block type="text_print">
                <value name="TEXT">
                  <block type="control_math_stats">
                    <field name="OP">SUM</field>
                    <value name="LIST">
                      <block type="lists_create_with">
                        <mutation items="3"></mutation>
                        <value name="ADD0"><block type="math_number"><field name="NUM">2</field></block></value>
                        <value name="ADD1"><block type="math_number"><field name="NUM">4</field></block></value>
                        <value name="ADD2"><block type="math_number"><field name="NUM">6</field></block></value>
                      </block>
                    </value>
                  </block>
                </value>
              </block>
            </next>
          </block>
        </next>
      </block>
    </xml>`;
    Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(xml), ws);
    const { codes } = generateAllLanguages(ws);
    assert.match(codes.java, /Objects\.equals\(/);
    assert.match(codes.python, /sum\(/);
    assert.equal(validateJavaProgram(codes.java).valid, true);

    const [jsRes, javaRes] = await Promise.all([
      executeJSCode(codes.javascript),
      executeJavaCodeAsync(codes.java),
    ]);
    assert.equal(jsRes.status, 'success');
    assert.equal(javaRes.status, 'success');
    assert.match(jsRes.output, /MATCH[\s\S]*12/);
    assert.match(javaRes.output, /MATCH[\s\S]*12/);
  } finally {
    ws.dispose();
  }
});

test('buildPolyglotEntries bundles all 3 target sources and workspace XML', async () => {
  const { buildPolyglotEntries } = await import('../src/utils/projectBundler.js');
  const entries = buildPolyglotEntries({
    codes: {
      python: 'print(1)\n',
      javascript: 'console.log(1);\n',
      java: 'public class Main { public static void main(String[] a) { System.out.println(1); } }\n',
    },
    xmlText: '<xml><block type="text_print"></block></xml>',
  });
  const names = entries.map((e) => e.name);
  assert.deepEqual(names, ['script.py', 'script.js', 'Main.java', 'README.md', 'workspace.xml']);

  const { default: fs } = await import('node:fs');
  const templatesSrc = fs.readFileSync(new URL('../src/components/modals/TemplatesList.jsx', import.meta.url), 'utf8');
  const codePanelSrc = fs.readFileSync(new URL('../src/components/CodePanel.jsx', import.meta.url), 'utf8');
  const editorSrc = fs.readFileSync(new URL('../src/components/BlocklyEditor.jsx', import.meta.url), 'utf8');

  assert.match(templatesSrc, /useState\('all'\)/);
  assert.match(codePanelSrc, /runCacheRef/);
  assert.match(codePanelSrc, /downloadPolyglotBundle/);
  assert.match(editorSrc, /compareMode/);

  const onboardingSrc = fs.readFileSync(new URL('../src/components/common/WorkspaceOnboarding.jsx', import.meta.url), 'utf8');
  const toolbarSrc = fs.readFileSync(new URL('../src/components/Toolbar.jsx', import.meta.url), 'utf8');
  const appSrc = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

  assert.doesNotMatch(onboardingSrc, /Studio Ready|Build, Animate/i);
  assert.doesNotMatch(toolbarSrc, /toolbar-autosave-pill/);
  assert.match(appSrc, /!isFlyoutOpen[\s\S]*?<WorkspaceOnboarding/);
});
