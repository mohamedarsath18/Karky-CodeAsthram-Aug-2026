import test from 'node:test';
import assert from 'node:assert/strict';

import { validateJavaProgram } from '../src/utils/javaValidator.js';
import { executeJavaCodeAsync } from '../src/utils/javaRunner.js';
import { executeJSCode } from '../src/utils/jsRunner.js';
import { getToolboxConfig } from '../src/toolbox/toolboxConfig.js';
import { getStudentErrorHint } from '../src/utils/studentErrorHints.js';
import { computeCornerControlsLayout } from '../src/utils/canvasControls.js';

test('Java validator rejects undeclared variable and mismatched method arguments', () => {
  const broken = `public class Main {
    public static double celsiusToFahrenheit() {
        return celsius * 1.8 + 32;
    }
    public static void main(String[] args) {
        double f = celsiusToFahrenheit(25);
        System.out.println(f);
    }
}`;
  const res = validateJavaProgram(broken);
  assert.equal(res.valid, false);
  assert.ok(res.errors.length >= 1);
});

test('Java validator & runner compile valid parameterized Temperature Converter cleanly', async () => {
  const validJava = `public class Main {
    public static double celsiusToFahrenheit(double celsius) {
        return celsius * 1.8 + 32;
    }
    public static void main(String[] args) {
        double celsius = 25;
        double fahrenheit = celsiusToFahrenheit(celsius);
        System.out.println(fahrenheit);
    }
}`;
  const val = validateJavaProgram(validJava);
  assert.equal(val.valid, true, JSON.stringify(val.errors));
  const execRes = await executeJavaCodeAsync(validJava);
  assert.equal(execRes.status, 'success');
  assert.match(execRes.output, /77/);
});

test('Java validator never passes negative index reads', async () => {
  const negIndex = `import java.util.ArrayList;
public class Main {
    public static void main(String[] args) {
        var list = new ArrayList<String>();
        System.out.println(list.get(-1));
    }
}`;
  const execRes = await executeJavaCodeAsync(negIndex);
  assert.equal(execRes.status, 'error');
});

test('JS inclusive loop 1 to 10 computes 55 cleanly in executeJSCode', async () => {
  const res = await executeJSCode('let sum = 0; for (let i = 1; i <= 10; i += 1) { sum += i; } console.log(sum);');
  assert.equal(res.status, 'success');
  assert.equal(res.output, '55');
});

test('Toolbox configuration has zero duplicate categories across all languages and modes', () => {
  for (const lang of ['python', 'javascript', 'java']) {
    for (const proMode of [false, true]) {
      const cfg = getToolboxConfig(lang, { proMode });
      const names = cfg.contents.filter((c) => c.kind === 'category').map((c) => c.name);
      assert.equal(new Set(names).size, names.length, `Duplicate category in ${lang} pro=${proMode}: ${names.join(', ')}`);
    }
  }
});

test('Student error hints translate technical errors into calm tips', () => {
  assert.match(getStudentErrorHint('Cannot find symbol "total" before it is defined.', 'java'), /total/);
  assert.match(getStudentErrorHint('Execution timed out after 5s', 'python'), /forever|Stop/i);
});

test('Corner controls layout stays pinned to full right container edge', () => {
  const narrowOpen = computeCornerControlsLayout(
    { viewMetrics: { width: 700, height: 700 }, absoluteMetrics: { left: 0, top: 0 } },
    { containerWidth: 1200, containerHeight: 700 }
  );
  const fullClosed = computeCornerControlsLayout(
    { viewMetrics: { width: 1200, height: 700 }, absoluteMetrics: { left: 0, top: 0 } },
    { containerWidth: 1200, containerHeight: 700 }
  );
  assert.equal(narrowOpen.trash.left, fullClosed.trash.left);
  assert.equal(narrowOpen.backpack.left, fullClosed.backpack.left);
});

test('Block color harmonizer aligns legacy, built-in, JS, Java, and Stage blocks to cohesive styles', async () => {
  const blocklyMod = await import('blockly');
  const Blockly = blocklyMod.default || blocklyMod;
  const { resolveBlockStyleForType, installBlockColorHarmonizer } = await import('../src/themes/blockColorHarmonizer.js');

  assert.equal(resolveBlockStyleForType('text_concat'), 'text_blocks');
  assert.equal(resolveBlockStyleForType('text'), 'text_blocks');
  assert.equal(resolveBlockStyleForType('math_number'), 'math_blocks');
  assert.equal(resolveBlockStyleForType('controls_for'), 'loop_blocks');
  assert.equal(resolveBlockStyleForType('variables_get'), 'variable_blocks');
  assert.equal(resolveBlockStyleForType('js_var_const'), 'variable_blocks');
  assert.equal(resolveBlockStyleForType('js_if_else'), 'logic_blocks');
  assert.equal(resolveBlockStyleForType('js_console_log'), 'io_blocks');
  assert.equal(resolveBlockStyleForType('java_if_else'), 'logic_blocks');
  assert.equal(resolveBlockStyleForType('java_print'), 'io_blocks');
  assert.equal(resolveBlockStyleForType('java_arraylist_create'), 'list_blocks');

  installBlockColorHarmonizer(Blockly);
  const ws = new Blockly.Workspace();
  try {
    const mathBlock = ws.newBlock('math_number');
    assert.equal(mathBlock.getStyleName(), 'math_blocks');
    const textBlock = ws.newBlock('text');
    assert.equal(textBlock.getStyleName(), 'text_blocks');
    const loopBlock = ws.newBlock('controls_for');
    assert.equal(loopBlock.getStyleName(), 'loop_blocks');
  } finally {
    ws.dispose();
  }
});

test('Every toolbox category across Python, JS, and Java has 0 duplicate blocks and 100% category-color cohesion', async () => {
  const { resolveBlockStyleForType } = await import('../src/themes/blockColorHarmonizer.js');
  const { resolveCategorySpec } = await import('../src/themes/categoryPalette.js');

  for (const lang of ['python', 'javascript', 'java']) {
    for (const proMode of [false, true]) {
      const cfg = getToolboxConfig(lang, { proMode });
      const seenBlocks = new Set();

      for (const item of cfg.contents) {
        if (item.kind !== 'category' || item.custom) continue;
        const expectedSpec = resolveCategorySpec(item.name);
        for (const block of item.contents || []) {
          assert.equal(
            seenBlocks.has(block.type),
            false,
            `Duplicate block "${block.type}" found in ${lang} (${proMode ? 'Pro' : 'Core'}) category "${item.name}"`
          );
          seenBlocks.add(block.type);
          const resolvedStyle = resolveBlockStyleForType(block.type);
          assert.equal(
            resolvedStyle,
            expectedSpec.style,
            `Block "${block.type}" in "${item.name}" (${lang}) resolved to "${resolvedStyle}", expected "${expectedSpec.style}"`
          );
        }
      }
    }
  }
});

test('Consolidated dynamic blocks transform inputs cleanly and generate valid Python, JS, and Java code', async () => {
  const blocklyMod = await import('blockly');
  const Blockly = blocklyMod.default || blocklyMod;
  const { pythonGenerator } = await import('blockly/python');
  const { javascriptGenerator } = await import('blockly/javascript');

  await import('../src/modules/essentials/unified_blocks.js');
  await import('../src/modules/pro_unified_blocks.js');
  await import('../src/modules/essentials/list_operations.js');
  await import('../src/modules/essentials/dict_operations.js');
  await import('../src/modules/control_computation/loops.js');
  await import('../src/generators/python/unified.js');
  await import('../src/generators/javascript/unified.js');
  const { javaGenerator } = await import('../src/generators/java.js');
  await import('../src/generators/java/unified.js');

  const ws = new Blockly.Workspace();
  pythonGenerator.init(ws);
  javascriptGenerator.init(ws);
  javaGenerator.init(ws);
  try {
    // 1) Random transforms between integer (shows A, B) and decimal (hides A, B)
    //    Crucially, the MODE dropdown must remain on a visible input so the block never collapses!
    const rand = ws.newBlock('essentials_num_random');
    assert.equal(rand.getInput('A').isVisible(), true);
    assert.equal(rand.getInput('B').isVisible(), true);
    rand.setFieldValue('FLOAT', 'MODE');
    assert.equal(rand.getInput('A').isVisible(), false);
    assert.equal(rand.getInput('B').isVisible(), false);
    const modeInput = rand.inputList.find((inp) => inp.fieldRow.some((f) => f.name === 'MODE'));
    assert.equal(modeInput?.isVisible(), true, 'MODE dropdown input must stay visible when FLOAT hides A/B');
    assert.equal(pythonGenerator.blockToCode(rand)[0], 'random.random()');
    assert.equal(javascriptGenerator.blockToCode(rand)[0], 'Math.random()');
    assert.equal(javaGenerator.blockToCode(rand)[0], 'Math.random()');

    // 2) while [True|EXPR] toggles COND input visibility without hiding COND_MODE dropdown
    const loop = ws.newBlock('control_while_true_inline');
    assert.equal(loop.getInput('COND').isVisible(), false);
    const condModeInput = loop.inputList.find((inp) => inp.fieldRow.some((f) => f.name === 'COND_MODE'));
    assert.equal(condModeInput?.isVisible(), true, 'COND_MODE dropdown must remain visible when COND hides');
    loop.setFieldValue('EXPR', 'COND_MODE');
    assert.equal(loop.getInput('COND').isVisible(), true);

    // 3) list mutate hides INDEX on APPEND, shows INDEX on INSERT
    const listStmt = ws.newBlock('essentials_list_statements');
    assert.equal(listStmt.getInput('INDEX').isVisible(), false);
    listStmt.setFieldValue('INSERT', 'OP');
    assert.equal(listStmt.getInput('INDEX').isVisible(), true);

    // 4) dict expression hides KEY on KEYS without hiding OP dropdown
    const dictExpr = ws.newBlock('essentials_dict_expressions');
    assert.equal(dictExpr.getInput('KEY').isVisible(), true);
    dictExpr.setFieldValue('KEYS', 'OP');
    assert.equal(dictExpr.getInput('KEY').isVisible(), false);
    const dictOpInput = dictExpr.inputList.find((inp) => inp.fieldRow.some((f) => f.name === 'OP'));
    assert.equal(dictOpInput?.isVisible(), true, 'dict OP dropdown must remain visible when KEY hides');

    // 5) Pro Matplotlib chart + action keep dropdown inputs visible across all modes
    const chart = ws.newBlock('matplotlib_chart_draw');
    assert.equal(chart.getInput('Y').isVisible(), true);
    assert.equal(chart.getInput('BINS').isVisible(), false);
    chart.setFieldValue('HIST', 'KIND');
    assert.equal(chart.getInput('Y').isVisible(), false);
    assert.equal(chart.getInput('BINS').isVisible(), true);
    const chartAct = ws.newBlock('matplotlib_chart_action');
    assert.equal(chartAct.getInput('PATH').isVisible(), false);
    const actIn = chartAct.inputList.find((inp) => inp.fieldRow.some((f) => f.name === 'ACTION'));
    assert.equal(actIn?.isVisible(), true, 'matplotlib_chart_action ACTION dropdown must stay visible on SHOW');

    // 6) Consolidated log & bool blocks across Python/JS/Java
    const logBlk = ws.newBlock('essentials_log');
    logBlk.setFieldValue('WARNING', 'LEVEL');
    assert.match(pythonGenerator.blockToCode(logBlk), /logging\.warning\(/);
    assert.match(javascriptGenerator.blockToCode(logBlk), /console\.warn\(/);
    assert.match(javaGenerator.blockToCode(logBlk), /System\.out\.println\("\[WARNING\] "/);
  } finally {
    ws.dispose();
  }
});

test('Create Variable dialog submits on Enter, math_change uses variable_blocks style, and Java generates math_change', async () => {
  const { resolveBlockStyleForType } = await import('../src/themes/blockColorHarmonizer.js');
  const { JSDOM } = await import('jsdom');
  assert.equal(resolveBlockStyleForType('math_change'), 'variable_blocks');

  // Verify dialog button types in DOM: Cancel must be type="button" so pressing Enter submits OK ("ok"), not Cancel!
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  const prevDoc = globalThis.document;
  const prevHtmlDlg = globalThis.HTMLDialogElement;
  const prevRaf = globalThis.requestAnimationFrame;
  globalThis.document = dom.window.document;
  globalThis.HTMLDialogElement = dom.window.HTMLDialogElement || function () {};
  globalThis.requestAnimationFrame = () => 0;
  try {
    const { installBlocklyModernDialogs } = await import('../src/utils/blocklyDialog.js');
    let promptCb = null;
    const mockBlockly = {
      dialog: {
        setAlert: () => {},
        setConfirm: () => {},
        setPrompt: (fn) => {
          promptCb = fn;
        },
      },
    };
    installBlocklyModernDialogs(mockBlockly);
    // Patch showModal / close for JSDOM since JSDOM dialog omits showModal in older builds
    const origCreate = dom.window.document.createElement.bind(dom.window.document);
    dom.window.document.createElement = (tag) => {
      const el = origCreate(tag);
      if (tag === 'dialog') {
        el.showModal = () => el.setAttribute('open', '');
        el.close = (val = '') => {
          el.returnValue = val;
          el.removeAttribute('open');
          el.dispatchEvent(new dom.window.Event('close'));
        };
      }
      return el;
    };

    let resolvedName = undefined;
    promptCb('New variable name:', '', (val) => {
      resolvedName = val;
    });
    const dlg = dom.window.document.querySelector('dialog.blockly-modern-dialog');
    assert.ok(dlg, 'Modern dialog must mount cleanly');
    const cancelBtn = dlg.querySelector('button.secondary');
    const okBtn = dlg.querySelector('button.primary');
    assert.equal(cancelBtn?.type, 'button', 'Cancel must not be type="submit" so Enter does not cancel variable creation');
    assert.equal(okBtn?.type, 'submit', 'Create button must be the sole form submit button');
    assert.equal(okBtn?.value, 'ok');
    dlg.querySelector('input').value = 'score';
    dlg.close('ok');
    assert.equal(resolvedName, 'score');
  } finally {
    globalThis.document = prevDoc;
    globalThis.HTMLDialogElement = prevHtmlDlg;
    globalThis.requestAnimationFrame = prevRaf;
  }
});

test('All module block types resolve a theme style and shadow blocks inherit parent sub-color', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { JSDOM } = await import('jsdom');
  const { resolveBlockStyleForType } = await import('../src/themes/blockColorHarmonizer.js');
  const { AsthramRenderer } = await import('../src/themes/asthramRenderer.js');
  const { STUDIO_STYLE_HEX } = await import('../src/themes/categoryPalette.js');
  const { mixHexColors } = await import('../src/utils/colorUtils.js');

  const files = [];
  const walk = (d) => {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (f.endsWith('.js')) files.push(p);
    }
  };
  walk('src/modules');

  const rx = /(?:Blocks\s*\[\s*['"]([^'"]+)['"]|['"]?type['"]?\s*:\s*['"]([a-z0-9_]+)['"])/gi;
  const unmapped = [];
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    let m;
    while ((m = rx.exec(s))) {
      const t = m[1] || m[2];
      if (!t.startsWith('field_') && !t.startsWith('input_') && !['shadow', 'block', 'string', 'number', 'boolean', 'colour', 'variable'].includes(t)) {
        if (!resolveBlockStyleForType(t)) unmapped.push(t);
      }
    }
  }
  assert.equal(unmapped.length, 0, `Unmapped block types remain: ${unmapped.slice(0, 10).join(', ')}`);

  // Verify AsthramPathObject inherits enclosing non-shadow parent's colourSecondary sub-tone
  const dom = new JSDOM('<!DOCTYPE html><body><svg xmlns="http://www.w3.org/2000/svg"></svg></body>');
  const prevDoc = globalThis.document;
  globalThis.document = dom.window.document;
  try {
    const renderer = new AsthramRenderer();
    const root = dom.window.document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const mathStyle = {
      colourPrimary: STUDIO_STYLE_HEX.math_blocks,
      colourSecondary: mixHexColors(STUDIO_STYLE_HEX.math_blocks, '#FFFFFF', 0.22),
      colourTertiary: mixHexColors(STUDIO_STYLE_HEX.math_blocks, '#FFFFFF', 0.36),
    };
    const stageStyle = {
      colourPrimary: STUDIO_STYLE_HEX.stage_blocks,
      colourSecondary: mixHexColors(STUDIO_STYLE_HEX.stage_blocks, '#FFFFFF', 0.22),
      colourTertiary: mixHexColors(STUDIO_STYLE_HEX.stage_blocks, '#FFFFFF', 0.36),
    };
    const pathObj = renderer.makePathObject(root, mathStyle);
    const parentBlock = {
      isShadow: () => false,
      style: stageStyle,
      getColour: () => stageStyle.colourPrimary,
    };
    const shadowBlock = {
      isShadow: () => true,
      isEnabled: () => true,
      getInheritedDisabled: () => false,
      getParent: () => parentBlock,
      style: mathStyle,
    };
    pathObj.applyColour(shadowBlock);
    assert.equal(pathObj.svgPath.getAttribute('fill'), stageStyle.colourSecondary);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('installReadableFieldEditor expands inline Blockly input boxes past tiny single-digit dimensions', async () => {
  const { JSDOM } = await import('jsdom');
  const { installReadableFieldEditor } = await import('../src/utils/blocklyDialog.js');
  const dom = new JSDOM('<!DOCTYPE html><body><div class="blocklyWidgetDiv"><input class="blocklyHtmlInput" value="8"></div></body>');
  const div = dom.window.document.querySelector('.blocklyWidgetDiv');
  const input = dom.window.document.querySelector('.blocklyHtmlInput');

  const fakeBlockly = {
    renderManagement: { finishQueuedRenders: () => Promise.resolve() },
    WidgetDiv: { getDiv: () => div },
    FieldTextInput: {
      prototype: {
        resizeEditor_() {
          div.style.width = '19px';
          div.style.height = '16px';
          div.style.left = '200px';
          div.style.top = '150px';
        },
        onHtmlInputChange() {},
      },
    },
  };

  assert.equal(installReadableFieldEditor(fakeBlockly), true);
  const instance = Object.create(fakeBlockly.FieldTextInput.prototype);
  instance.htmlInput_ = input;
  instance.workspace_ = { getAbsoluteScale: () => 0.85 };
  instance.getSourceBlock = () => ({ id: 'b1' });

  instance.resizeEditor_();
  await new Promise((r) => setTimeout(r, 15));

  assert.ok(parseFloat(div.style.width) >= 54, `Expected >= 54px width, got ${div.style.width}`);
  assert.ok(parseFloat(div.style.height) >= 28, `Expected >= 28px height, got ${div.style.height}`);
  assert.ok(parseFloat(input.style.fontSize) >= 13, `Expected >= 13px font, got ${input.style.fontSize}`);
});
