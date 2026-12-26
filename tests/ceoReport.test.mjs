import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost' });
globalThis.DOMParser = dom.window.DOMParser;
globalThis.XMLSerializer = dom.window.XMLSerializer;
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;
globalThis.require = createRequire(import.meta.url);

import * as Blockly from 'blockly';
import 'blockly/blocks';
globalThis.Blockly = Blockly;

await import('../src/generators/python.js');
await import('../src/generators/python/sorting.js');
await import('../src/generators/python/unified.js');
await import('../src/generators/python/builtins.js');
await import('../src/modules/essentials/unified_blocks.js');
await import('../src/modules/essentials/list_operations.js');
await import('../src/modules/essentials/dict_operations.js');

// Register real block schemas + mutators needed by BUG-01..BUG-11 and Rocket Launch Height in Node ESM
const textConcatMutator = {
  itemCount_: 2,
  mutationToDom() {
    const c = Blockly.utils.xml.createElement('mutation');
    c.setAttribute('items', String(this.itemCount_));
    return c;
  },
  domToMutation(el) {
    const count = parseInt(el.getAttribute('items'), 10);
    this.itemCount_ = Number.isNaN(count) ? 2 : count;
    for (let i = 0; i < this.itemCount_; i++) {
      if (!this.getInput('ADD' + i)) this.appendValueInput('ADD' + i);
    }
  },
};
if (!Blockly.Extensions.isRegistered('test_text_concat_mutator')) {
  Blockly.Extensions.registerMutator(
    'test_text_concat_mutator',
    textConcatMutator,
    function () {
      if (!this.getInput('ADD0')) this.appendValueInput('ADD0');
      if (!this.getInput('ADD1')) this.appendValueInput('ADD1');
    },
    []
  );
}

const oopParamsMutator = {
  paramCount_: 0,
  mutationToDom() {
    const c = Blockly.utils.xml.createElement('mutation');
    c.setAttribute('params', String(this.paramCount_));
    return c;
  },
  domToMutation(el) {
    const count = parseInt(el.getAttribute('params'), 10) || 0;
    this.paramCount_ = count;
    for (let i = 0; i < count; i++) {
      if (!this.getField('P' + i)) {
        this.appendDummyInput('PARAM' + i).appendField(new Blockly.FieldTextInput('p' + i), 'P' + i);
        if (this.getInput('DO')) this.moveInputBefore('PARAM' + i, 'DO');
      }
    }
  },
};
if (!Blockly.Extensions.isRegistered('test_oop_params_mutator')) {
  Blockly.Extensions.registerMutator('test_oop_params_mutator', oopParamsMutator, undefined, []);
}

Blockly.common.defineBlocksWithJsonArray([
  {
    type: 'essentials_var_set',
    message0: 'set %1 to %2',
    args0: [{ type: 'field_input', name: 'VAR', text: 'item' }, { type: 'input_value', name: 'VALUE' }],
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
    type: 'text_literal',
    message0: '"%1"',
    args0: [{ type: 'field_input', name: 'TEXT', text: '' }],
    output: 'String',
  },
  {
    type: 'essentials_num_arithmetic',
    message0: '%1 %2 %3',
    args0: [
      { type: 'input_value', name: 'A' },
      { type: 'field_dropdown', name: 'OP', options: [['+', 'ADD'], ['-', 'MINUS'], ['*', 'MULTIPLY'], ['/', 'DIVIDE'], ['//', 'FLOOR_DIVIDE'], ['%', 'MODULO'], ['**', 'POWER']] },
      { type: 'input_value', name: 'B' },
    ],
    output: 'Number',
  },
  {
    type: 'text_concat',
    message0: 'concat',
    output: 'String',
    mutator: 'test_text_concat_mutator',
  },
  {
    type: 'text_transform',
    message0: '%1 of %2',
    args0: [
      { type: 'field_dropdown', name: 'OPERATION', options: [['UPPERCASE', 'UPPERCASE'], ['lowercase', 'LOWERCASE'], ['Title Case', 'TITLECASE'], ['strip', 'STRIP']] },
      { type: 'input_value', name: 'TEXT' },
    ],
    output: 'String',
  },
  {
    type: 'text_search',
    message0: 'in %1 %2 %3',
    args0: [
      { type: 'input_value', name: 'HAYSTACK' },
      { type: 'field_dropdown', name: 'OPERATION', options: [['contains', 'CONTAINS'], ['starts', 'STARTSWITH'], ['ends', 'ENDSWITH'], ['first', 'FIRST'], ['last', 'LAST']] },
      { type: 'input_value', name: 'NEEDLE' },
    ],
    output: ['Number', 'Boolean'],
  },
  {
    type: 'control_math_stats',
    message0: '%1 of %2',
    args0: [
      { type: 'field_dropdown', name: 'OP', options: [['max', 'MAX'], ['min', 'MIN'], ['sum', 'SUM'], ['mean', 'MEAN'], ['median', 'MEDIAN']] },
      { type: 'input_value', name: 'LIST' },
    ],
    output: 'Number',
  },
  {
    type: 'essentials_list_get',
    message0: 'get %1 [ %2 ]',
    args0: [{ type: 'input_value', name: 'LIST' }, { type: 'input_value', name: 'INDEX' }],
    output: null,
  },
  {
    type: 'control_return',
    message0: 'return %1',
    args0: [{ type: 'input_value', name: 'VALUE' }],
    previousStatement: null,
    nextStatement: null,
  },
  {
    type: 'java_arraylist_create',
    message0: 'new ArrayList<%1>',
    args0: [{ type: 'field_dropdown', name: 'TYPE', options: [['String', 'String'], ['Integer', 'Integer'], ['Double', 'Double'], ['Boolean', 'Boolean'], ['Object', 'Object']] }],
    output: 'Array',
  },
  {
    type: 'java_arraylist_add',
    message0: '%1 add %2',
    args0: [{ type: 'input_value', name: 'LIST' }, { type: 'input_value', name: 'ITEM' }],
    previousStatement: null,
    nextStatement: null,
  },
  {
    type: 'java_arraylist_size',
    message0: '%1 size',
    args0: [{ type: 'input_value', name: 'LIST' }],
    output: 'Number',
  },
  {
    type: 'java_hashmap_create',
    message0: 'new HashMap<%1,%2>',
    args0: [
      { type: 'field_dropdown', name: 'KEY_TYPE', options: [['String', 'String'], ['Integer', 'Integer']] },
      { type: 'field_dropdown', name: 'VAL_TYPE', options: [['String', 'String'], ['Integer', 'Integer'], ['Object', 'Object']] },
    ],
    output: 'Map',
  },
  {
    type: 'java_hashmap_put',
    message0: '%1 put %2 = %3',
    args0: [{ type: 'input_value', name: 'MAP' }, { type: 'input_value', name: 'KEY' }, { type: 'input_value', name: 'VALUE' }],
    previousStatement: null,
    nextStatement: null,
  },
  {
    type: 'java_hashmap_get',
    message0: '%1 get %2',
    args0: [{ type: 'input_value', name: 'MAP' }, { type: 'input_value', name: 'KEY' }],
    output: null,
  },
  {
    type: 'java_hashset_create',
    message0: 'new HashSet<%1>',
    args0: [{ type: 'field_dropdown', name: 'TYPE', options: [['String', 'String'], ['int', 'int']] }],
    output: 'Set',
  },
  {
    type: 'java_hashset_add',
    message0: '%1 add %2',
    args0: [{ type: 'input_value', name: 'SET' }, { type: 'input_value', name: 'ITEM' }],
    previousStatement: null,
    nextStatement: null,
  },
  {
    type: 'oop_class',
    message0: 'class %1 base %2 %3',
    args0: [{ type: 'field_input', name: 'NAME', text: 'MyClass' }, { type: 'input_value', name: 'BASE' }, { type: 'input_statement', name: 'BODY' }],
    previousStatement: null,
    nextStatement: null,
  },
  {
    type: 'java_field_define',
    message0: '%1 %2 %3 %4',
    args0: [
      { type: 'field_dropdown', name: 'ACCESS', options: [['private', 'private'], ['public', 'public']] },
      { type: 'field_dropdown', name: 'STATIC', options: [['', ''], ['static', 'static']] },
      { type: 'field_dropdown', name: 'TYPE', options: [['int', 'int'], ['double', 'double'], ['boolean', 'boolean'], ['String', 'String'], ['Object', 'Object']] },
      { type: 'field_input', name: 'NAME', text: 'field' },
    ],
    previousStatement: null,
    nextStatement: null,
  },
  {
    type: 'oop_constructor',
    message0: 'constructor %1',
    args0: [{ type: 'input_statement', name: 'DO' }],
    mutator: 'test_oop_params_mutator',
    previousStatement: null,
    nextStatement: null,
  },
  {
    type: 'oop_method',
    message0: 'method %1 %2',
    args0: [{ type: 'field_input', name: 'NAME', text: 'method' }, { type: 'input_statement', name: 'DO' }],
    mutator: 'test_oop_params_mutator',
    previousStatement: null,
    nextStatement: null,
  },
  {
    type: 'oop_self_set_attribute',
    message0: 'self.%1 = %2',
    args0: [{ type: 'field_input', name: 'ATTR', text: 'attr' }, { type: 'input_value', name: 'VALUE' }],
    previousStatement: null,
    nextStatement: null,
  },
  {
    type: 'oop_self_get_attribute',
    message0: 'self.%1',
    args0: [{ type: 'field_input', name: 'ATTR', text: 'attr' }],
    output: null,
  },
  {
    type: 'java_instantiate',
    message0: 'new %1(%2)',
    args0: [{ type: 'field_input', name: 'CLASS', text: 'MyClass' }, { type: 'input_value', name: 'ARGS' }],
    output: 'Object',
  },
  {
    type: 'oop_object_call_method',
    message0: '%1.%2(%3)',
    args0: [{ type: 'input_value', name: 'OBJECT' }, { type: 'field_input', name: 'METHOD', text: 'method' }, { type: 'input_value', name: 'ARGS' }],
    output: null,
  },
]);

const { ensureAllLanguageGenerators } = await import('../src/modules/lazyModuleLoader.js');
await ensureAllLanguageGenerators({ proMode: false });

const { generateAllLanguages } = await import('../src/utils/polyglotRegistry.js');
const { validateJavaProgram } = await import('../src/utils/javaValidator.js');
const { executeJavaCodeAsync } = await import('../src/utils/javaRunner.js');
const { executeJSCode } = await import('../src/utils/jsRunner.js');

const indexSrc = fs.readFileSync(path.resolve(process.cwd(), 'src', 'templates', 'index.js'), 'utf8');

function extractTemplateXml(constName) {
  const m = indexSrc.match(new RegExp(`const\\s+${constName}\\s*=\\s*\`([\\s\\S]*?<\\/xml>)\``));
  assert.ok(m, `Template constant ${constName} not found in src/templates/index.js`);
  return m[1];
}

function generateFromXml(xmlText) {
  const ws = new Blockly.Workspace();
  try {
    Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(xmlText), ws);
    return generateAllLanguages(ws).codes;
  } finally {
    ws.dispose();
  }
}

function runPython(code) {
  return execFileSync('python', ['-c', code], { encoding: 'utf8', timeout: 5000 }).trim();
}

async function runAllThree(xmlText) {
  const codes = generateFromXml(xmlText);
  assert.equal(validateJavaProgram(codes.java).valid, true, `Java static check failed:\n${codes.java}`);
  const [jsRes, javaRes] = await Promise.all([
    executeJSCode(codes.javascript),
    executeJavaCodeAsync(codes.java),
  ]);
  const pyOut = runPython(codes.python);
  assert.equal(jsRes.status, 'success', `JS failed: ${jsRes.error}\nCode:\n${codes.javascript}`);
  assert.equal(javaRes.status, 'success', `Java failed: ${javaRes.error}\nCode:\n${codes.java}`);
  return {
    codes,
    py: pyOut,
    js: jsRes.output.trim(),
    java: javaRes.output.trim(),
  };
}

test('BUG-01 Stack Data Structure (LIFO) supports push, size, safe pop, and empty underflow guard in Py/JS/Java', async () => {
  const xml = extractTemplateXml('JAVA_CUSTOM_STACK_XML');
  const { codes, py, js, java } = await runAllThree(xml);

  assert.match(codes.java, /ArrayList<String>\s+stack/);
  for (const out of [py, js, java]) {
    assert.match(out, /Initial size: 2/);
    assert.match(out, /Popped: Second/);
    assert.match(out, /Popped: First/);
    assert.match(out, /Stack Underflow: stack is empty/);
    assert.match(out, /Final size: 0/);
  }
});

test('BUG-02 Contact Phonebook with HashMap supports typed HashMap<String, String>, lookup, update, and missing-key guard', async () => {
  const xml = extractTemplateXml('JAVA_HASHMAP_PHONEBOOK_XML');
  const { codes, py, js, java } = await runAllThree(xml);

  assert.match(codes.java, /HashMap<String,\s*String>\s+contacts/);
  for (const out of [py, js, java]) {
    assert.match(out, /Alice (?:->|-&gt;) \+1-555-0199/);
    assert.match(out, /Updated Alice (?:->|-&gt;) \+1-555-0999/);
    assert.match(out, /Contact not found: Charlie/);
  }
});

test('BUG-03 Unique Visitor Tracker (HashSet) declares HashSet<String>, deduplicates, and reports size = 3 cleanly', async () => {
  const xml = extractTemplateXml('JAVA_HASHSET_UNIQUE_XML');
  const { codes, py, js, java } = await runAllThree(xml);

  assert.match(codes.java, /HashSet<String>\s+uniqueVisitors/);
  assert.doesNotMatch(codes.java, /Object uniqueVisitors/);
  for (const out of [py, js, java]) {
    assert.match(out, /Unique visitors: 3/);
    assert.match(out, /user_101/);
    assert.match(out, /user_102/);
    assert.match(out, /user_103/);
  }
});

test('BUG-04 Numeric Array Summary Statistics uses Collection .stream() and prints Sum, Average, Min, Max', async () => {
  const xml = extractTemplateXml('JAVA_ARRAY_STATS_XML');
  const { codes, py, js, java } = await runAllThree(xml);

  assert.doesNotMatch(codes.java, /Arrays\.stream\(\s*numbers\s*\)/);
  assert.match(codes.java, /\bnumbers\b\)?\.stream\(\)/);
  for (const out of [py, js, java]) {
    assert.match(out, /Sum: 186/);
    assert.match(out, /Average: 37\.2/);
    assert.match(out, /Min: 5/);
    assert.match(out, /Max: 92/);
  }
});

test('BUG-05 Binary Search on Sorted Arrays finds existing target 40 at index 3 and reports missing target 35 cleanly', async () => {
  const xml = extractTemplateXml('JAVA_BINARY_SEARCH_XML');
  const { codes, py, js, java } = await runAllThree(xml);

  assert.match(codes.java, /ArrayList<Integer>\s+sortedArray/);
  for (const out of [py, js, java]) {
    assert.match(out, /Found 40 at index 3/);
  }

  // Retest missing target: target = 35
  const missingXml = xml.replace(
    /<field name="VAR">target<\/field>\s*<value name="VALUE"><block type="math_number"><field name="NUM">40<\/field>/,
    '<field name="VAR">target</field>\n        <value name="VALUE"><block type="math_number"><field name="NUM">35</field>'
  );
  const missing = await runAllThree(missingXml);
  for (const out of [missing.py, missing.js, missing.java]) {
    assert.match(out, /35 not found/);
  }
});

test('BUG-06 2D Matrix Multiplication multiplies A(2x3) x B(3x2) into [[58, 64], [139, 154]] in Py/JS/Java', async () => {
  const xml = extractTemplateXml('JAVA_MATRIX_MULTIPLICATION_XML');
  const { codes, py, js, java } = await runAllThree(xml);

  assert.match(codes.java, /ArrayList<ArrayList<Integer>>\s+matA/);
  assert.match(codes.java, /ArrayList<ArrayList<Integer>>\s+matB/);
  for (const out of [py, js, java]) {
    assert.match(out, /58/);
    assert.match(out, /64/);
    assert.match(out, /139/);
    assert.match(out, /154/);
  }
});

test('BUG-07 Geometric Shape Class Hierarchy implements Shape base class, Rectangle & Circle subclasses, and polymorphic area()', async () => {
  const xml = extractTemplateXml('JAVA_SHAPE_POLYMORPHISM_XML');
  const { codes, py, js, java } = await runAllThree(xml);

  assert.match(codes.java, /class Rectangle extends Shape/);
  assert.match(codes.java, /class Circle extends Shape/);
  for (const out of [py, js, java]) {
    assert.match(out, /Rectangle Area: 20/);
    assert.match(out, /Circle Area: 28\.2743/);
  }
});

test('BUG-08 Student Record Class Architecture declares fields, constructor, getSummary(), and multiple Student instances', async () => {
  const xml = extractTemplateXml('JAVA_OOP_STUDENT_RECORD_XML');
  const { codes, py, js, java } = await runAllThree(xml);

  assert.match(codes.java, /class Student/);
  assert.match(codes.java, /new Student\("Ada Lovelace", 3\.9\)/);
  assert.match(codes.java, /new Student\("Alan Turing", 3\.95\)/);
  for (const out of [py, js, java]) {
    assert.match(out, /Ada Lovelace - GPA 3\.9/);
    assert.match(out, /Alan Turing - GPA 3\.95/);
  }
});

test('BUG-09 Leap Year Checker handles Gregorian rules: 2024 Leap, 1900 Standard, 2000 Leap, 2023 Standard', async () => {
  const baseXml = extractTemplateXml('JAVA_LEAP_YEAR_CHECKER_XML');
  const cases = [
    [2024, 'Leap Year!'],
    [1900, 'Standard Year'],
    [2000, 'Leap Year!'],
    [2023, 'Standard Year'],
  ];
  for (const [yr, expected] of cases) {
    const res = await runAllThree(baseXml.replace('<field name="NUM">2024</field>', `<field name="NUM">${yr}</field>`));
    assert.equal(res.py, expected);
    assert.equal(res.js, expected);
    assert.equal(res.java, expected);
  }
});

test('BUG-10 Character Vowel Classifier handles lowercase/uppercase vowels, consonants, and invalid multi/digit input', async () => {
  const baseXml = extractTemplateXml('JAVA_VOWEL_COUNTER_XML');
  const cases = [
    ['E', 'Vowel'],
    ['a', 'Vowel'],
    ['u', 'Vowel'],
    ['b', 'Consonant'],
    ['Z', 'Consonant'],
    ['1', 'Invalid input: enter a single English letter'],
    ['abc', 'Invalid input: enter a single English letter'],
  ];
  for (const [inputChar, expected] of cases) {
    const res = await runAllThree(baseXml.replace('<field name="TEXT">E</field>', `<field name="TEXT">${inputChar}</field>`));
    assert.equal(res.py, expected);
    assert.equal(res.js, expected);
    assert.equal(res.java, expected);
  }
});

test('BUG-11 2D Matrix Grid Processor doubles nested matrix [[1, 2], [3, 4]] into [[2, 4], [6, 8]] cleanly', async () => {
  const xml = extractTemplateXml('JS_MATRIX_TRANSFORM_XML');
  const { codes, py, js, java } = await runAllThree(xml);

  assert.match(codes.java, /ArrayList<ArrayList<Integer>>\s+matrix/);
  for (const out of [py, js, java]) {
    assert.match(out, /2/);
    assert.match(out, /4/);
    assert.match(out, /6/);
    assert.match(out, /8/);
  }
});

test('Release Checklist: Rocket Launch Height outputs 2, 10, 28, 56 for t = 0..3 across Py, JS, and Java', async () => {
  const rocketXml = fs.readFileSync(path.resolve(process.cwd(), 'src', 'templates', 'rocket_launch_height.xml'), 'utf8');
  const { py, js, java } = await runAllThree(rocketXml);
  for (const out of [py, js, java]) {
    assert.match(out, /At t = 0s: Height = 2(?:\.0)? meters/);
    assert.match(out, /At t = 1s: Height = 10(?:\.0)? meters/);
    assert.match(out, /At t = 2s: Height = 28(?:\.0)? meters/);
    assert.match(out, /At t = 3s: Height = 56(?:\.0)? meters/);
  }
});
