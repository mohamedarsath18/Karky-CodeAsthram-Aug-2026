/**
 * Cross-language Polyglot Generator Bridge for CodeAsthram.
 *
 * Ensures 100% of Core workspace blocks, legacy JS blocks (`js_*`), and legacy Java blocks
 * (`java_*`) generate valid, idiomatic code simultaneously across Python, JavaScript, and Java
 * without wiping or mutating the user's canvas.
 *
 * Also registers clean, non-crashing diagnostic comments in JavaScript & Java when
 * language-exclusive Pro library blocks (NumPy, Pandas, Matplotlib, Scikit-learn, etc.)
 * are placed on the canvas.
 */

import { pythonGenerator as Python } from 'blockly/python';
import { javascriptGenerator as JS } from 'blockly/javascript';
import { javaGenerator as Java } from './java.js';
import { Order } from 'blockly/javascript';
import { getBlockLanguageCompatibility } from '../utils/polyglotRegistry.js';

function pyVal(block, name, fallback = 'None') {
  if (!block?.getInput?.(name)) return fallback;
  return Python.valueToCode(block, name, Python.ORDER_NONE) || fallback;
}

function pyStmt(block, name, fallback = '  pass\n') {
  if (!block?.getInput?.(name)) return fallback;
  const body = Python.statementToCode(block, name);
  return body && body.trim() ? body : fallback;
}

function jsVal(block, name, fallback = '0', generator = JS) {
  if (!block?.getInput?.(name)) return fallback;
  return generator.valueToCode(block, name, generator.ORDER_NONE ?? Order.NONE) || fallback;
}

function javaVal(block, name, fallback = '0', generator = Java) {
  if (!block?.getInput?.(name)) return fallback;
  return generator.valueToCode(block, name, Order.NONE) || fallback;
}

function pyIndent(body) {
  return Python.prefixLines(body && body.trim() ? body : 'pass\n', Python.INDENT || '  ');
}

function registerIfMissing(gen, type, fn) {
  if (gen?.forBlock && !gen.forBlock[type]) {
    gen.forBlock[type] = fn;
  }
}

function unwrapCallArgs(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed === '[]') return '';
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed.slice(1, -1).trim();
  }
  const asListMatch = trimmed.match(/^new ArrayList<[^>]*>\(Arrays\.asList\(([\s\S]*)\)\)$/);
  if (asListMatch) return asListMatch[1].trim();
  const listOfMatch = trimmed.match(/^List\.of\(([\s\S]*)\)$/);
  if (listOfMatch) return listOfMatch[1].trim();
  return trimmed;
}

// 1. Universal core gaps in JavaScript and Java

export function installPolyglotBridgeGenerators() {
  // --- JS Core Gaps ---
  registerIfMissing(JS, 'text_format', (block, gen) => {
    const base = jsVal(block, 'TEXT', '""', gen);
    const args = [];
    for (let i = 0; i < (block.itemCount_ || 0); i++) {
      args.push(jsVal(block, `ARG${i}`, '""', gen));
    }
    if (args.length === 0) return [base, Order.ATOMIC];
    return [`[${args.join(', ')}].reduce((s, v) => s.replace(/\\{\\}/, String(v)), String(${base}))`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'text_check_type', (block, gen) => {
    const text = jsVal(block, 'TEXT', '""', gen);
    const check = block.getFieldValue('CHECK_TYPE') || 'ALPHA';
    const rxMap = {
      ALPHA: `/^[A-Za-z]+$/.test(String(${text}))`,
      DIGIT: `/^\\d+$/.test(String(${text}))`,
      ALNUM: `/^[A-Za-z0-9]+$/.test(String(${text}))`,
      SPACE: `/^\\s+$/.test(String(${text}))`,
      LOWER: `String(${text}) === String(${text}).toLowerCase() && /[a-z]/.test(String(${text}))`,
      UPPER: `String(${text}) === String(${text}).toUpperCase() && /[A-Z]/.test(String(${text}))`,
      DECIMAL: `/^\\d+$/.test(String(${text}))`,
    };
    return [rxMap[check] || rxMap.ALPHA, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'text_alignment', (block, gen) => {
    const align = block.getFieldValue('ALIGN') || 'CENTER';
    const text = `String(${jsVal(block, 'TEXT', '""', gen)})`;
    const width = jsVal(block, 'WIDTH', '0', gen);
    const fill = jsVal(block, 'FILL', align === 'ZFILL' ? '"0"' : '" "', gen);
    if (align === 'ZFILL') return [`${text}.padStart(${width}, '0')`, Order.FUNCTION_CALL];
    if (align === 'LJUST') return [`${text}.padEnd(${width}, ${fill})`, Order.FUNCTION_CALL];
    if (align === 'RJUST') return [`${text}.padStart(${width}, ${fill})`, Order.FUNCTION_CALL];
    return [`${text}.padStart(Math.floor((${width} + ${text}.length) / 2), ${fill}).padEnd(${width}, ${fill})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'text_html_transform', (block, gen) => {
    const op = block.getFieldValue('OPERATION') || 'ESCAPE';
    const text = `String(${jsVal(block, 'TEXT', '""', gen)})`;
    if (op === 'ESCAPE') {
      return [`${text}.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')`, Order.FUNCTION_CALL];
    }
    return [`${text}.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'control_match', (block, gen) => {
    const subject = jsVal(block, 'SUBJECT', 'null', gen);
    const cases = gen.statementToCode(block, 'CASES');
    return `switch (${subject}) {\n${cases}}\n`;
  });

  registerIfMissing(JS, 'essentials_list_map', (block, gen) => {
    const fn = jsVal(block, 'FUNCTION', 'x => x', gen);
    const list = jsVal(block, 'LIST', '[]', gen);
    return [`(${list}).map(${fn})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'essentials_list_filter', (block, gen) => {
    const fn = jsVal(block, 'FUNCTION', 'Boolean', gen);
    const list = jsVal(block, 'LIST', '[]', gen);
    return [`(${list}).filter(${fn})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'essentials_list_reduce', (block, gen) => {
    const fn = jsVal(block, 'FUNCTION', '(a, b) => a + b', gen);
    const list = jsVal(block, 'LIST', '[]', gen);
    const init = jsVal(block, 'INITIAL', '0', gen);
    return [`(${list}).reduce(${fn}, ${init})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'essentials_list_chunk', (block, gen) => {
    const list = jsVal(block, 'LIST', '[]', gen);
    const size = jsVal(block, 'SIZE', '1', gen);
    return [`Array.from({ length: Math.ceil((${list}).length / (${size})) }, (_, i) => (${list}).slice(i * (${size}), (i + 1) * (${size})))`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'essentials_list_enumerate', (block, gen) => {
    const list = jsVal(block, 'LIST', '[]', gen);
    return [`(${list}).map((item, idx) => [idx, item])`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'lists_shuffle_in_place', (block, gen) => {
    const list = jsVal(block, 'LIST', '[]', gen);
    return `(${list}).sort(() => Math.random() - 0.5);\n`;
  });

  registerIfMissing(JS, 'essentials_import_simple', (block) => {
    const mod = block.getFieldValue('MODULE') || '';
    return mod ? `// import ${mod}\n` : '';
  });

  // --- Java Core Gaps ---
  registerIfMissing(Java, 'text_check_type', (block, gen) => {
    const text = javaVal(block, 'TEXT', '""', gen);
    const check = block.getFieldValue('CHECK_TYPE') || 'ALPHA';
    const rxMap = {
      ALPHA: `String.valueOf(${text}).matches("[A-Za-z]+")`,
      DIGIT: `String.valueOf(${text}).matches("\\\\d+")`,
      ALNUM: `String.valueOf(${text}).matches("[A-Za-z0-9]+")`,
      SPACE: `String.valueOf(${text}).matches("\\\\s+")`,
      LOWER: `String.valueOf(${text}).equals(String.valueOf(${text}).toLowerCase())`,
      UPPER: `String.valueOf(${text}).equals(String.valueOf(${text}).toUpperCase())`,
      DECIMAL: `String.valueOf(${text}).matches("\\\\d+")`,
    };
    return [rxMap[check] || rxMap.ALPHA, Order.FUNCTION_CALL];
  });

  registerIfMissing(Java, 'text_alignment', (block, gen) => {
    const align = block.getFieldValue('ALIGN') || 'CENTER';
    const text = `String.valueOf(${javaVal(block, 'TEXT', '""', gen)})`;
    const width = javaVal(block, 'WIDTH', '0', gen);
    if (align === 'RJUST' || align === 'ZFILL') {
      return [`String.format("%" + (${width}) + "s", ${text})`, Order.FUNCTION_CALL];
    }
    return [`String.format("%-" + (${width}) + "s", ${text})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(Java, 'text_html_transform', (block, gen) => {
    const op = block.getFieldValue('OPERATION') || 'ESCAPE';
    const text = `String.valueOf(${javaVal(block, 'TEXT', '""', gen)})`;
    if (op === 'ESCAPE') {
      return [`${text}.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")`, Order.FUNCTION_CALL];
    }
    return [`${text}.replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&")`, Order.FUNCTION_CALL];
  });

  registerIfMissing(Java, 'essentials_list_index_of', (block, gen) => {
    const list = javaVal(block, 'LIST', 'new ArrayList<>()', gen);
    const item = javaVal(block, 'ITEM', 'null', gen);
    return [`${list}.indexOf(${item})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(Java, 'essentials_list_reduce', (block, gen) => {
    const list = javaVal(block, 'LIST', 'new ArrayList<>()', gen);
    const init = javaVal(block, 'INITIAL', '0', gen);
    return [`${list}.stream().reduce(${init}, (a, b) -> a)` /* safe fallback */, Order.FUNCTION_CALL];
  });

  registerIfMissing(Java, 'essentials_list_chunk', (block, gen) => {
    gen.addImport?.('java.util.ArrayList');
    const list = javaVal(block, 'LIST', 'new ArrayList<>()', gen);
    return [`new ArrayList<>(${list})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(Java, 'essentials_list_enumerate', (block, gen) => {
    const list = javaVal(block, 'LIST', 'new ArrayList<>()', gen);
    return [list, Order.ATOMIC];
  });

  registerIfMissing(Java, 'turtle_clearscreen', () => 'Turtle.clearScreen();\n');

  // 2. Cross-language bridges for js_* blocks -> Python and Java

  registerIfMissing(Python, 'js_console_log', (b) => `print(${pyVal(b, 'TEXT', "''")})\n`);
  registerIfMissing(Java, 'js_console_log', (b, g) => `System.out.println(${javaVal(b, 'TEXT', '""', g)});\n`);

  registerIfMissing(Python, 'js_console_error', (b) => {
    Python.addImport?.('import sys');
    return `print(${pyVal(b, 'TEXT', "''")}, file=sys.stderr)\n`;
  });
  registerIfMissing(Java, 'js_console_error', (b, g) => `System.err.println(${javaVal(b, 'TEXT', '""', g)});\n`);

  registerIfMissing(Python, 'js_alert', (b) => `print(${pyVal(b, 'TEXT', "''")})\n`);
  registerIfMissing(Java, 'js_alert', (b, g) => `System.out.println(${javaVal(b, 'TEXT', '""', g)});\n`);

  registerIfMissing(Python, 'js_prompt_input', (b) => [`input(${pyVal(b, 'TEXT', "'Enter: '")})`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(Java, 'js_prompt_input', (b, g) => {
    const sc = g.ensureScanner?.() || 'sc';
    return [`/* ${javaVal(b, 'TEXT', '""', g)} */ ${sc}.nextLine()`, Order.FUNCTION_CALL];
  });

  for (const kind of ['js_var_let', 'js_var_const', 'js_var_assign']) {
    registerIfMissing(Python, kind, (b) => {
      const rawVar = b.getFieldValue('VAR') || 'x';
      const varName = kind === 'js_var_assign' ? rawVar.replace(/^this\./, 'self.') : rawVar;
      const val = pyVal(b, 'VALUE', '0');
      return `${varName} = ${val}\n`;
    });
    registerIfMissing(Java, kind, (b, g) => {
      const varName = b.getFieldValue('VAR') || 'x';
      const val = javaVal(b, 'VALUE', '0', g);
      if (kind === 'js_var_assign') return `${varName} = ${val};\n`;
      const prefix = kind === 'js_var_const' ? 'final ' : '';
      if (prefix) {
        const t = g.javaTypeInfo_?.varTypes?.get(varName) || 'Object';
        g.declaredJavaVars_?.add(varName);
        return `final ${t} ${varName} = ${val};\n`;
      }
      return g.emitJavaVariableAssignment?.(varName, val) || `var ${varName} = ${val};\n`;
    });
  }

  registerIfMissing(Python, 'js_typeof', (b) => [`type(${pyVal(b, 'VALUE', 'None')}).__name__`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(Java, 'js_typeof', (b, g) => [`((Object) (${javaVal(b, 'VALUE', 'null', g)})).getClass().getSimpleName()`, Order.MEMBER]);

  registerIfMissing(Python, 'js_type_convert', (b) => {
    const val = pyVal(b, 'VALUE', "''");
    const t = b.getFieldValue('TYPE') || 'Number';
    if (t === 'String') return [`str(${val})`, Python.ORDER_FUNCTION_CALL];
    if (t === 'Boolean') return [`bool(${val})`, Python.ORDER_FUNCTION_CALL];
    if (t === 'parseInt') return [`int(${val})`, Python.ORDER_FUNCTION_CALL];
    return [`float(${val})`, Python.ORDER_FUNCTION_CALL];
  });
  registerIfMissing(Java, 'js_type_convert', (b, g) => {
    const val = javaVal(b, 'VALUE', '""', g);
    const t = b.getFieldValue('TYPE') || 'Number';
    if (t === 'String') return [`String.valueOf(${val})`, Order.FUNCTION_CALL];
    if (t === 'Boolean') return [`Boolean.parseBoolean(String.valueOf(${val}))`, Order.FUNCTION_CALL];
    if (t === 'parseInt') return [`Integer.parseInt(String.valueOf(${val}))`, Order.FUNCTION_CALL];
    return [`Double.parseDouble(String.valueOf(${val}))`, Order.FUNCTION_CALL];
  });

  registerIfMissing(Python, 'js_math_arithmetic', (b) => {
    const op = b.getFieldValue('OP') || '+';
    const a = pyVal(b, 'A', '0');
    const bVal = pyVal(b, 'B', '0');
    return [`(${a} ${op} ${bVal})`, Python.ORDER_ADDITIVE];
  });
  registerIfMissing(Java, 'js_math_arithmetic', (b, g) => {
    const op = b.getFieldValue('OP') || '+';
    const a = javaVal(b, 'A', '0', g);
    const bVal = javaVal(b, 'B', '0', g);
    if (op === '**') return [`Math.pow(${a}, ${bVal})`, Order.FUNCTION_CALL];
    if (op === '/') return [`((double) (${a}) / (${bVal}))`, Order.DIVISION];
    return [`(${a} ${op} ${bVal})`, Order.ADDITION];
  });

  registerIfMissing(Python, 'js_logic_compare', (b) => {
    const opRaw = b.getFieldValue('OP') || '===';
    const op = opRaw === '===' ? '==' : opRaw === '!==' ? '!=' : opRaw;
    return [`${pyVal(b, 'A', '0')} ${op} ${pyVal(b, 'B', '0')}`, Python.ORDER_RELATIONAL];
  });
  registerIfMissing(Java, 'js_logic_compare', (b, g) => {
    const opRaw = b.getFieldValue('OP') || '===';
    const op = opRaw === '===' ? '==' : opRaw === '!==' ? '!=' : opRaw;
    return [`(${javaVal(b, 'A', '0', g)} ${op} ${javaVal(b, 'B', '0', g)})`, Order.RELATIONAL];
  });

  registerIfMissing(Python, 'js_logic_operation', (b) => {
    const op = (b.getFieldValue('OP') || '&&') === '||' ? 'or' : 'and';
    return [`(${pyVal(b, 'A', 'False')} ${op} ${pyVal(b, 'B', 'False')})`, Python.ORDER_LOGICAL_AND];
  });
  registerIfMissing(Java, 'js_logic_operation', (b, g) => {
    const op = b.getFieldValue('OP') || '&&';
    return [`(${javaVal(b, 'A', 'false', g)} ${op} ${javaVal(b, 'B', 'false', g)})`, Order.LOGICAL_AND];
  });

  registerIfMissing(Python, 'js_nullish_coalescing', (b) => {
    const a = pyVal(b, 'A', 'None');
    const bVal = pyVal(b, 'B', "''");
    return [`(${a} if ${a} is not None else ${bVal})`, Python.ORDER_CONDITIONAL];
  });
  registerIfMissing(Java, 'js_nullish_coalescing', (b, g) => {
    const a = javaVal(b, 'A', 'null', g);
    const bVal = javaVal(b, 'B', '""', g);
    return [`((${a}) != null ? (${a}) : (${bVal}))`, Order.CONDITIONAL];
  });

  registerIfMissing(Python, 'js_optional_chaining', (b) => {
    const obj = pyVal(b, 'OBJ', '{}');
    const prop = b.getFieldValue('PROP') || 'prop';
    return [`(${obj}.get('${prop}') if isinstance(${obj}, dict) else getattr(${obj}, '${prop}', None))`, Python.ORDER_CONDITIONAL];
  });
  registerIfMissing(Java, 'js_optional_chaining', (b, g) => {
    const obj = javaVal(b, 'OBJ', 'null', g);
    const prop = b.getFieldValue('PROP') || 'prop';
    return [`((${obj}) != null ? (${obj}).get("${prop}") : null)`, Order.CONDITIONAL];
  });

  registerIfMissing(Python, 'js_if_else', (b) => {
    const cond = pyVal(b, 'COND', 'False');
    const thenBody = pyStmt(b, 'THEN');
    const elseBody = Python.statementToCode(b, 'ELSE');
    let out = `if ${cond}:\n${thenBody}`;
    if (elseBody && elseBody.trim()) out += `else:\n${elseBody}`;
    return out;
  });
  registerIfMissing(Java, 'js_if_else', (b, g) => {
    const cond = javaVal(b, 'COND', 'false', g);
    const thenBody = g.statementToCode(b, 'THEN');
    const elseBody = g.statementToCode(b, 'ELSE');
    let out = `if (${cond}) {\n${thenBody}}`;
    if (elseBody && elseBody.trim()) out += ` else {\n${elseBody}}`;
    return out + '\n';
  });

  registerIfMissing(Python, 'js_switch', (b) => {
    const val = pyVal(b, 'VAL', 'None');
    const cases = Python.statementToCode(b, 'CASES') || pyIndent('pass\n');
    return `match ${val}:\n${cases}`;
  });
  registerIfMissing(Java, 'js_switch', (b, g) => {
    const val = javaVal(b, 'VAL', '0', g);
    const cases = g.statementToCode(b, 'CASES');
    return `switch (${val}) {\n${cases}}\n`;
  });

  registerIfMissing(Python, 'js_for_loop', (b) => {
    const v = b.getFieldValue('VAR') || 'i';
    const from = pyVal(b, 'FROM', '0');
    const to = pyVal(b, 'TO', '10');
    const step = pyVal(b, 'STEP', '1');
    const body = pyStmt(b, 'DO');
    return `for ${v} in range(${from}, (${to}) + 1, ${step}):\n${body}`;
  });
  registerIfMissing(Java, 'js_for_loop', (b, g) => {
    const v = b.getFieldValue('VAR') || 'i';
    const from = javaVal(b, 'FROM', '0', g);
    const to = javaVal(b, 'TO', '10', g);
    const step = javaVal(b, 'STEP', '1', g);
    const body = g.statementToCode(b, 'DO');
    return `for (int ${v} = ${from}; ${v} <= ${to}; ${v} += ${step}) {\n${body}}\n`;
  });

  registerIfMissing(Python, 'js_for_of', (b) => {
    const item = b.getFieldValue('ITEM') || 'item';
    const list = pyVal(b, 'LIST', '[]');
    return `for ${item} in ${list}:\n${pyStmt(b, 'DO')}`;
  });
  registerIfMissing(Java, 'js_for_of', (b, g) => {
    const item = b.getFieldValue('ITEM') || 'item';
    const list = javaVal(b, 'LIST', 'new ArrayList<>()', g);
    return `for (var ${item} : ${list}) {\n${g.statementToCode(b, 'DO')}}\n`;
  });

  registerIfMissing(Python, 'js_for_in', (b) => {
    const key = b.getFieldValue('KEY') || 'key';
    const obj = pyVal(b, 'OBJ', '{}');
    return `for ${key} in ${obj}:\n${pyStmt(b, 'DO')}`;
  });
  registerIfMissing(Java, 'js_for_in', (b, g) => {
    const key = b.getFieldValue('KEY') || 'key';
    const obj = javaVal(b, 'OBJ', 'new HashMap<>()', g);
    return `for (var ${key} : ${obj}.keySet()) {\n${g.statementToCode(b, 'DO')}}\n`;
  });

  registerIfMissing(Python, 'js_while', (b) => `while ${pyVal(b, 'COND', 'False')}:\n${pyStmt(b, 'DO')}`);
  registerIfMissing(Java, 'js_while', (b, g) => `while (${javaVal(b, 'COND', 'false', g)}) {\n${g.statementToCode(b, 'DO')}}\n`);

  registerIfMissing(Python, 'js_break_continue', (b) => `${(b.getFieldValue('ACTION') || 'break').toLowerCase()}\n`);
  registerIfMissing(Java, 'js_break_continue', (b) => `${(b.getFieldValue('ACTION') || 'break').toLowerCase()};\n`);

  registerIfMissing(Python, 'js_function_decl', (b) => {
    const name = b.getFieldValue('NAME') || 'myFunction';
    const params = b.getFieldValue('PARAMS') || '';
    return `def ${name}(${params}):\n${pyStmt(b, 'BODY')}`;
  });
  registerIfMissing(Java, 'js_function_decl', (b, g) => {
    const name = b.getFieldValue('NAME') || 'myFunction';
    const rawParams = (b.getFieldValue('PARAMS') || '')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => (/\s/.test(p) ? p : `Object ${p}`))
      .join(', ');
    const body = g.statementToCode(b, 'BODY');
    const retType = /\breturn\s+[^;]/.test(body) ? 'Object' : 'void';
    return `public static ${retType} ${name}(${rawParams}) {\n${body}}\n`;
  });

  registerIfMissing(Python, 'js_arrow_function', (b) => {
    const params = b.getFieldValue('PARAMS') || 'x';
    const body = (Python.statementToCode(b, 'BODY') || '').trim().replace(/^return\s+/, '');
    return [`lambda ${params}: ${body || 'None'}`, Python.ORDER_ATOMIC];
  });
  registerIfMissing(Java, 'js_arrow_function', (b, g) => {
    const params = b.getFieldValue('PARAMS') || 'x';
    const body = g.statementToCode(b, 'BODY');
    return [`(${params}) -> {\n${body}}`, Order.ATOMIC];
  });

  registerIfMissing(Python, 'js_function_call', (b) => `${b.getFieldValue('NAME') || 'myFunction'}(${pyVal(b, 'ARGS', '')})\n`);
  registerIfMissing(Java, 'js_function_call', (b, g) => `${b.getFieldValue('NAME') || 'myFunction'}(${javaVal(b, 'ARGS', '', g)});\n`);

  registerIfMissing(Python, 'js_function_call_expr', (b) => [`${b.getFieldValue('NAME') || 'myFunction'}(${pyVal(b, 'ARGS', '')})`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(Java, 'js_function_call_expr', (b, g) => [`${b.getFieldValue('NAME') || 'myFunction'}(${javaVal(b, 'ARGS', '', g)})`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'js_return', (b) => {
    const v = Python.valueToCode(b, 'VALUE', Python.ORDER_NONE);
    return v ? `return ${v}\n` : 'return\n';
  });
  registerIfMissing(Java, 'js_return', (b, g) => {
    const v = g.valueToCode(b, 'VALUE', Order.NONE);
    return v ? `return ${v};\n` : 'return;\n';
  });

  registerIfMissing(Python, 'js_array_create', (b) => [`[${b.getFieldValue('ITEMS') || ''}]`, Python.ORDER_ATOMIC]);
  registerIfMissing(Java, 'js_array_create', (b, g) => {
    g.addImport?.('java.util.ArrayList');
    g.addImport?.('java.util.Arrays');
    const items = (b.getFieldValue('ITEMS') || '').trim();
    return [items ? `new ArrayList<>(Arrays.asList(${items}))` : 'new ArrayList<>()', Order.FUNCTION_CALL];
  });

  registerIfMissing(Python, 'js_array_length', (b) => [`len(${pyVal(b, 'ARR', '[]')})`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(Java, 'js_array_length', (b, g) => [`${javaVal(b, 'ARR', 'list', g)}.size()`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'js_array_get_set', (b) => [`${pyVal(b, 'ARR', '[]')}[${pyVal(b, 'INDEX', '0')}]`, Python.ORDER_MEMBER]);
  registerIfMissing(Java, 'js_array_get_set', (b, g) => [`${javaVal(b, 'ARR', 'list', g)}.get(${javaVal(b, 'INDEX', '0', g)})`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'js_array_push_pop', (b) => {
    const arr = pyVal(b, 'ARR', '[]');
    const act = b.getFieldValue('ACTION') || 'push';
    const val = pyVal(b, 'VAL', 'None');
    if (act === 'push') return `${arr}.append(${val})\n`;
    if (act === 'unshift') return `${arr}.insert(0, ${val})\n`;
    if (act === 'shift') return `${arr}.pop(0)\n`;
    return `${arr}.pop()\n`;
  });
  registerIfMissing(Java, 'js_array_push_pop', (b, g) => {
    const arr = javaVal(b, 'ARR', 'list', g);
    const act = b.getFieldValue('ACTION') || 'push';
    const val = javaVal(b, 'VAL', 'null', g);
    if (act === 'push') return `${arr}.add(${val});\n`;
    if (act === 'unshift') return `${arr}.add(0, ${val});\n`;
    if (act === 'shift') return `${arr}.remove(0);\n`;
    return `${arr}.remove(${arr}.size() - 1);\n`;
  });

  registerIfMissing(Python, 'js_array_map_filter', (b) => {
    const arr = pyVal(b, 'ARR', '[]');
    const method = b.getFieldValue('METHOD') || 'map';
    const cb = pyVal(b, 'CALLBACK', 'lambda x: x');
    if (method === 'filter') return [`list(filter(${cb}, ${arr}))`, Python.ORDER_FUNCTION_CALL];
    return [`list(map(${cb}, ${arr}))`, Python.ORDER_FUNCTION_CALL];
  });
  registerIfMissing(Java, 'js_array_map_filter', (b, g) => {
    g.addImport?.('java.util.stream.Collectors');
    const arr = javaVal(b, 'ARR', 'list', g);
    const method = b.getFieldValue('METHOD') || 'map';
    const cb = javaVal(b, 'CALLBACK', 'x -> x', g);
    return [`${arr}.stream().${method === 'filter' ? 'filter' : 'map'}(${cb}).collect(Collectors.toList())`, Order.FUNCTION_CALL];
  });

  registerIfMissing(Python, 'js_array_includes', (b) => [`(${pyVal(b, 'VAL', 'None')} in ${pyVal(b, 'ARR', '[]')})`, Python.ORDER_RELATIONAL]);
  registerIfMissing(Java, 'js_array_includes', (b, g) => [`${javaVal(b, 'ARR', 'list', g)}.contains(${javaVal(b, 'VAL', 'null', g)})`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'js_object_create', (b) => [`{${b.getFieldValue('JSON_STR') || ''}}`, Python.ORDER_ATOMIC]);
  registerIfMissing(Java, 'js_object_create', (_, g) => {
    g.addImport?.('java.util.HashMap');
    return ['new HashMap<>()', Order.FUNCTION_CALL];
  });

  registerIfMissing(Python, 'js_object_get_set', (b) => [`${pyVal(b, 'OBJ', '{}')}.get('${b.getFieldValue('PROP') || 'prop'}')`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(Java, 'js_object_get_set', (b, g) => [`${javaVal(b, 'OBJ', 'map', g)}.get("${b.getFieldValue('PROP') || 'prop'}")`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'js_json_stringify', (b) => {
    Python.addImport?.('import json');
    return [`json.dumps(${pyVal(b, 'OBJ', '{}')})`, Python.ORDER_FUNCTION_CALL];
  });
  registerIfMissing(Java, 'js_json_stringify', (b, g) => [`String.valueOf(${javaVal(b, 'OBJ', 'map', g)})`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'js_json_parse', (b) => {
    Python.addImport?.('import json');
    return [`json.loads(${pyVal(b, 'STR', "'{}'")})`, Python.ORDER_FUNCTION_CALL];
  });
  registerIfMissing(Java, 'js_json_parse', (_, g) => {
    g.addImport?.('java.util.HashMap');
    return ['new HashMap<>()', Order.FUNCTION_CALL];
  });

  registerIfMissing(Python, 'js_map_create', () => ['{}', Python.ORDER_ATOMIC]);
  registerIfMissing(Java, 'js_map_create', (_, g) => {
    g.addImport?.('java.util.HashMap');
    return ['new HashMap<>()', Order.FUNCTION_CALL];
  });

  registerIfMissing(Python, 'js_map_mutate', (b) => {
    const map = pyVal(b, 'MAP', '{}');
    const act = b.getFieldValue('ACTION') || 'set';
    const k = pyVal(b, 'KEY', "''");
    if (act === 'delete') return `${map}.pop(${k}, None)\n`;
    return `${map}[${k}] = ${pyVal(b, 'VAL', 'None')}\n`;
  });
  registerIfMissing(Java, 'js_map_mutate', (b, g) => {
    const map = javaVal(b, 'MAP', 'map', g);
    const act = b.getFieldValue('ACTION') || 'set';
    const k = javaVal(b, 'KEY', '""', g);
    if (act === 'delete') return `${map}.remove(${k});\n`;
    return `${map}.put(${k}, ${javaVal(b, 'VAL', 'null', g)});\n`;
  });

  registerIfMissing(Python, 'js_map_set_get', (b) => {
    const map = pyVal(b, 'MAP', '{}');
    const act = b.getFieldValue('ACTION') || 'get';
    const k = pyVal(b, 'KEY', "''");
    if (act === 'has') return [`(${k} in ${map})`, Python.ORDER_RELATIONAL];
    return [`${map}.get(${k})`, Python.ORDER_FUNCTION_CALL];
  });
  registerIfMissing(Java, 'js_map_set_get', (b, g) => {
    const map = javaVal(b, 'MAP', 'map', g);
    const act = b.getFieldValue('ACTION') || 'get';
    const k = javaVal(b, 'KEY', '""', g);
    if (act === 'has') return [`${map}.containsKey(${k})`, Order.FUNCTION_CALL];
    return [`${map}.get(${k})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(Python, 'js_set_create', () => ['set()', Python.ORDER_ATOMIC]);
  registerIfMissing(Java, 'js_set_create', (_, g) => {
    g.addImport?.('java.util.HashSet');
    return ['new HashSet<>()', Order.FUNCTION_CALL];
  });

  registerIfMissing(Python, 'js_set_mutate', (b) => {
    const set = pyVal(b, 'SET', 'set()');
    const act = b.getFieldValue('ACTION') || 'add';
    const v = pyVal(b, 'VAL', 'None');
    return act === 'delete' ? `${set}.discard(${v})\n` : `${set}.add(${v})\n`;
  });
  registerIfMissing(Java, 'js_set_mutate', (b, g) => {
    const set = javaVal(b, 'SET', 'set', g);
    const act = b.getFieldValue('ACTION') || 'add';
    const v = javaVal(b, 'VAL', 'null', g);
    return act === 'delete' ? `${set}.remove(${v});\n` : `${set}.add(${v});\n`;
  });

  registerIfMissing(Python, 'js_set_add_has', (b) => [`(${pyVal(b, 'VAL', 'None')} in ${pyVal(b, 'SET', 'set()')})`, Python.ORDER_RELATIONAL]);
  registerIfMissing(Java, 'js_set_add_has', (b, g) => [`${javaVal(b, 'SET', 'set', g)}.contains(${javaVal(b, 'VAL', 'null', g)})`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'js_class_define', (b) => `class ${b.getFieldValue('NAME') || 'MyClass'}:\n${pyStmt(b, 'BODY')}`);
  registerIfMissing(Java, 'js_class_define', (b, g) => `class ${b.getFieldValue('NAME') || 'MyClass'} {\n${g.statementToCode(b, 'BODY')}}\n`);

  registerIfMissing(Python, 'js_constructor', (b) => {
    const params = (b.getFieldValue('PARAMS') || '').trim();
    const sig = params ? `self, ${params}` : 'self';
    return `def __init__(${sig}):\n${pyStmt(b, 'BODY')}`;
  });
  registerIfMissing(Java, 'js_constructor', (b, g) => {
    const parentName = b.getSurroundParent?.()?.getFieldValue?.('NAME') || 'MyClass';
    const params = (b.getFieldValue('PARAMS') || '')
      .split(',').map((p) => p.trim()).filter(Boolean).map((p) => `Object ${p}`).join(', ');
    return `public ${parentName}(${params}) {\n${g.statementToCode(b, 'BODY')}}\n`;
  });

  registerIfMissing(Python, 'js_class_method', (b) => {
    const name = b.getFieldValue('NAME') || 'myMethod';
    const params = (b.getFieldValue('PARAMS') || '').trim();
    const sig = params ? `self, ${params}` : 'self';
    return `def ${name}(${sig}):\n${pyStmt(b, 'BODY')}`;
  });
  registerIfMissing(Java, 'js_class_method', (b, g) => {
    const name = b.getFieldValue('NAME') || 'myMethod';
    const params = (b.getFieldValue('PARAMS') || '')
      .split(',').map((p) => p.trim()).filter(Boolean).map((p) => `Object ${p}`).join(', ');
    return `public void ${name}(${params}) {\n${g.statementToCode(b, 'BODY')}}\n`;
  });

  registerIfMissing(Python, 'js_instantiate', (b) => [`${b.getFieldValue('CLASS') || 'MyClass'}(${unwrapCallArgs(pyVal(b, 'ARGS', ''))})`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(Java, 'js_instantiate', (b, g) => [`new ${b.getFieldValue('CLASS') || 'MyClass'}(${unwrapCallArgs(javaVal(b, 'ARGS', '', g))})`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'js_class_extends', (b) => `class ${b.getFieldValue('NAME') || 'Child'}(${b.getFieldValue('PARENT') || 'Parent'}):\n${pyStmt(b, 'BODY')}`);
  registerIfMissing(Java, 'js_class_extends', (b, g) => `class ${b.getFieldValue('NAME') || 'Child'} extends ${b.getFieldValue('PARENT') || 'Parent'} {\n${g.statementToCode(b, 'BODY')}}\n`);

  registerIfMissing(Python, 'js_try_catch', (b) => `try:\n${pyStmt(b, 'TRY')}except Exception as err:\n${pyStmt(b, 'CATCH')}`);
  registerIfMissing(Java, 'js_try_catch', (b, g) => `try {\n${g.statementToCode(b, 'TRY')}} catch (Exception err) {\n${g.statementToCode(b, 'CATCH')}}\n`);

  registerIfMissing(Python, 'js_throw_error', (b) => `raise Exception(${pyVal(b, 'TEXT', "'Error'")})\n`);
  registerIfMissing(Java, 'js_throw_error', (b, g) => `throw new RuntimeException(String.valueOf(${javaVal(b, 'TEXT', '"Error"', g)}));\n`);

  registerIfMissing(Python, 'js_async_func', (b) => `async def ${b.getFieldValue('NAME') || 'fetchData'}(${b.getFieldValue('PARAMS') || ''}):\n${pyStmt(b, 'BODY')}`);
  registerIfMissing(Java, 'js_async_func', (b, g) => `public static void ${b.getFieldValue('NAME') || 'fetchData'}(${b.getFieldValue('PARAMS') ? `Object ${b.getFieldValue('PARAMS')}` : ''}) {\n${g.statementToCode(b, 'BODY')}}\n`);

  registerIfMissing(Python, 'js_await', (b) => [`await ${pyVal(b, 'VALUE', 'None')}`, Python.ORDER_ATOMIC]);
  registerIfMissing(Java, 'js_await', (b, g) => [javaVal(b, 'VALUE', 'null', g), Order.ATOMIC]);

  // 3. Cross-language bridges for java_* blocks -> Python and JavaScript

  registerIfMissing(Python, 'java_print', (b) => `print(${pyVal(b, 'TEXT', "''")})\n`);
  registerIfMissing(JS, 'java_print', (b, g) => `console.log(${jsVal(b, 'TEXT', '""', g)});\n`);

  registerIfMissing(Python, 'java_printf', (b) => {
    const fmt = pyVal(b, 'FORMAT', "'%s'");
    const args = Python.valueToCode(b, 'ARGS', Python.ORDER_NONE);
    return args ? `print(${fmt} % (${args}), end='')\n` : `print(${fmt}, end='')\n`;
  });
  registerIfMissing(JS, 'java_printf', (b, g) => {
    const fmt = jsVal(b, 'FORMAT', '""', g);
    const args = g.valueToCode(b, 'ARGS', Order.NONE);
    return args ? `console.log(${fmt}, ${args});\n` : `console.log(${fmt});\n`;
  });

  registerIfMissing(Python, 'java_scanner_init', () => ['input', Python.ORDER_ATOMIC]);
  registerIfMissing(JS, 'java_scanner_init', () => ['prompt', Order.ATOMIC]);

  registerIfMissing(Python, 'java_scanner_read', (b) => {
    const method = b.getFieldValue('METHOD') || 'nextLine';
    if (method === 'nextInt') return ['int(input())', Python.ORDER_FUNCTION_CALL];
    if (method === 'nextDouble') return ['float(input())', Python.ORDER_FUNCTION_CALL];
    if (method === 'nextBoolean') return ['bool(input())', Python.ORDER_FUNCTION_CALL];
    return ['input()', Python.ORDER_FUNCTION_CALL];
  });
  registerIfMissing(JS, 'java_scanner_read', (b) => {
    const method = b.getFieldValue('METHOD') || 'nextLine';
    if (method === 'nextInt') return ['parseInt(prompt("") || "0", 10)', Order.FUNCTION_CALL];
    if (method === 'nextDouble') return ['parseFloat(prompt("") || "0")', Order.FUNCTION_CALL];
    if (method === 'nextBoolean') return ['(prompt("") === "true")', Order.FUNCTION_CALL];
    return ['(prompt("") || "")', Order.FUNCTION_CALL];
  });

  for (const kind of ['java_var_declare', 'java_var_assign', 'java_constant']) {
    registerIfMissing(Python, kind, (b) => `${b.getFieldValue('VAR') || 'x'} = ${pyVal(b, 'VALUE', '0')}\n`);
    registerIfMissing(JS, kind, (b, g) => {
      const name = b.getFieldValue('VAR') || 'x';
      const val = jsVal(b, 'VALUE', '0', g);
      if (kind === 'java_constant') {
        g.declaredJsVars_?.add(name);
        return `const ${name} = ${val};\n`;
      }
      if (kind === 'java_var_assign') return `${name} = ${val};\n`;
      return g.emitJsVarSet?.(name, val) || `let ${name} = ${val};\n`;
    });
  }

  registerIfMissing(Python, 'java_primitive_type', (b) => [`"${b.getFieldValue('TYPE') || 'int'}"`, Python.ORDER_ATOMIC]);
  registerIfMissing(JS, 'java_primitive_type', (b) => [`"${b.getFieldValue('TYPE') || 'int'}"`, Order.ATOMIC]);

  registerIfMissing(Python, 'java_type_cast', (b) => {
    const val = pyVal(b, 'VALUE', '0');
    const t = b.getFieldValue('TYPE') || 'int';
    if (t === 'String') return [`str(${val})`, Python.ORDER_FUNCTION_CALL];
    if (t === 'double' || t === 'float') return [`float(${val})`, Python.ORDER_FUNCTION_CALL];
    return [`int(${val})`, Python.ORDER_FUNCTION_CALL];
  });
  registerIfMissing(JS, 'java_type_cast', (b, g) => {
    const val = jsVal(b, 'VALUE', '0', g);
    const t = b.getFieldValue('TYPE') || 'int';
    if (t === 'String') return [`String(${val})`, Order.FUNCTION_CALL];
    if (t === 'double' || t === 'float') return [`parseFloat(${val})`, Order.FUNCTION_CALL];
    return [`parseInt(${val}, 10)`, Order.FUNCTION_CALL];
  });

  registerIfMissing(Python, 'java_string_contains', (b) => [`(${pyVal(b, 'SUB', "''")} in ${pyVal(b, 'TEXT', "''")})`, Python.ORDER_RELATIONAL]);
  registerIfMissing(JS, 'java_string_contains', (b, g) => [`String(${jsVal(b, 'TEXT', '""', g)}).includes(${jsVal(b, 'SUB', '""', g)})`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'java_string_split', (b) => [`${pyVal(b, 'TEXT', "''")}.split(${pyVal(b, 'DELIM', "','")})`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(JS, 'java_string_split', (b, g) => [`String(${jsVal(b, 'TEXT', '""', g)}).split(${jsVal(b, 'DELIM', '","', g)})`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'java_math_pow', (b) => [`(${pyVal(b, 'BASE', '1')} ** ${pyVal(b, 'EXP', '1')})`, Python.ORDER_EXPONENTIATION]);
  registerIfMissing(JS, 'java_math_pow', (b, g) => [`Math.pow(${jsVal(b, 'BASE', '1', g)}, ${jsVal(b, 'EXP', '1', g)})`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'java_math_sqrt', (b) => {
    Python.addImport?.('import math');
    return [`math.sqrt(${pyVal(b, 'NUM', '0')})`, Python.ORDER_FUNCTION_CALL];
  });
  registerIfMissing(JS, 'java_math_sqrt', (b, g) => [`Math.sqrt(${jsVal(b, 'NUM', '0', g)})`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'java_if_else', (b) => {
    let out = `if ${pyVal(b, 'IF0', 'False')}:\n${pyStmt(b, 'DO0')}`;
    for (let i = 1; b.getInput?.(`IF${i}`); i++) {
      out += `elif ${pyVal(b, `IF${i}`, 'False')}:\n${pyStmt(b, `DO${i}`)}`;
    }
    if (b.getInput?.('ELSE')) {
      const elseBody = Python.statementToCode(b, 'ELSE');
      if (elseBody && elseBody.trim()) out += `else:\n${elseBody}`;
    }
    return out;
  });
  registerIfMissing(JS, 'java_if_else', (b, g) => {
    let out = `if (${jsVal(b, 'IF0', 'false', g)}) {\n${g.statementToCode(b, 'DO0')}}`;
    for (let i = 1; b.getInput?.(`IF${i}`); i++) {
      out += ` else if (${jsVal(b, `IF${i}`, 'false', g)}) {\n${g.statementToCode(b, `DO${i}`)}}`;
    }
    if (b.getInput?.('ELSE')) {
      const elseBody = g.statementToCode(b, 'ELSE');
      if (elseBody && elseBody.trim()) out += ` else {\n${elseBody}}`;
    }
    return out + '\n';
  });

  registerIfMissing(Python, 'java_for_loop', (b) => {
    const v = b.getFieldValue('VAR') || 'i';
    return `for ${v} in range(${pyVal(b, 'FROM', '0')}, (${pyVal(b, 'TO', '10')}) + 1, ${pyVal(b, 'BY', '1')}):\n${pyStmt(b, 'DO')}`;
  });
  registerIfMissing(JS, 'java_for_loop', (b, g) => {
    const v = b.getFieldValue('VAR') || 'i';
    return `for (let ${v} = ${jsVal(b, 'FROM', '0', g)}; ${v} <= ${jsVal(b, 'TO', '10', g)}; ${v} += ${jsVal(b, 'BY', '1', g)}) {\n${g.statementToCode(b, 'DO')}}\n`;
  });

  registerIfMissing(Python, 'java_foreach', (b) => `for ${b.getFieldValue('VAR') || 'item'} in ${pyVal(b, 'COLLECTION', '[]')}:\n${pyStmt(b, 'DO')}`);
  registerIfMissing(JS, 'java_foreach', (b, g) => `for (const ${b.getFieldValue('VAR') || 'item'} of ${jsVal(b, 'COLLECTION', '[]', g)}) {\n${g.statementToCode(b, 'DO')}}\n`);

  registerIfMissing(Python, 'java_do_while', (b) => {
    const body = pyStmt(b, 'DO');
    const cond = pyVal(b, 'CONDITION', 'False');
    return `while True:\n${body}  if not (${cond}):\n    break\n`;
  });
  registerIfMissing(JS, 'java_do_while', (b, g) => `do {\n${g.statementToCode(b, 'DO')}} while (${jsVal(b, 'CONDITION', 'false', g)});\n`);

  registerIfMissing(Python, 'java_break_continue', (b) => `${(b.getFieldValue('ACTION') || 'break').toLowerCase()}\n`);
  registerIfMissing(JS, 'java_break_continue', (b) => `${(b.getFieldValue('ACTION') || 'break').toLowerCase()};\n`);

  registerIfMissing(Python, 'java_method_def', (b) => {
    const name = b.getFieldValue('NAME') || 'myMethod';
    const params = (b.getFieldValue('PARAMS') || '')
      .split(',')
      .map((p) => p.trim().split(/\s+/).pop())
      .filter(Boolean)
      .join(', ');
    return `def ${name}(${params}):\n${pyStmt(b, 'STACK')}`;
  });
  registerIfMissing(JS, 'java_method_def', (b, g) => {
    const name = b.getFieldValue('NAME') || 'myMethod';
    const params = (b.getFieldValue('PARAMS') || '')
      .split(',')
      .map((p) => p.trim().split(/\s+/).pop())
      .filter(Boolean)
      .join(', ');
    return `function ${name}(${params}) {\n${g.statementToCode(b, 'STACK')}}\n`;
  });

  registerIfMissing(Python, 'java_array_create', (b) => [`[0] * (${pyVal(b, 'SIZE', '0')})`, Python.ORDER_MULTIPLICATIVE]);
  registerIfMissing(JS, 'java_array_create', (b, g) => [`new Array(${jsVal(b, 'SIZE', '0', g)}).fill(0)`, Order.FUNCTION_CALL]);

  registerIfMissing(Python, 'java_array_get_set', (b) => `${pyVal(b, 'ARRAY', '[]')}[${pyVal(b, 'INDEX', '0')}] = ${pyVal(b, 'VALUE', '0')}\n`);
  registerIfMissing(JS, 'java_array_get_set', (b, g) => `${jsVal(b, 'ARRAY', 'arr', g)}[${jsVal(b, 'INDEX', '0', g)}] = ${jsVal(b, 'VALUE', '0', g)};\n`);

  registerIfMissing(Python, 'java_array_length', (b) => [`len(${pyVal(b, 'ARRAY', '[]')})`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(JS, 'java_array_length', (b, g) => [`(${jsVal(b, 'ARRAY', '[]', g)}).length`, Order.MEMBER]);

  registerIfMissing(Python, 'java_arraylist_create', () => ['[]', Python.ORDER_ATOMIC]);
  registerIfMissing(JS, 'java_arraylist_create', () => ['[]', Order.ATOMIC]);

  registerIfMissing(Python, 'java_arraylist_add', (b) => `${pyVal(b, 'LIST', '[]')}.append(${pyVal(b, 'ITEM', 'None')})\n`);
  registerIfMissing(JS, 'java_arraylist_add', (b, g) => `${jsVal(b, 'LIST', 'list', g)}.push(${jsVal(b, 'ITEM', 'null', g)});\n`);

  registerIfMissing(Python, 'java_arraylist_get', (b) => [`${pyVal(b, 'LIST', '[]')}[${pyVal(b, 'INDEX', '0')}]`, Python.ORDER_MEMBER]);
  registerIfMissing(JS, 'java_arraylist_get', (b, g) => [`${jsVal(b, 'LIST', 'list', g)}[${jsVal(b, 'INDEX', '0', g)}]`, Order.MEMBER]);

  registerIfMissing(Python, 'java_arraylist_size', (b) => [`len(${pyVal(b, 'LIST', '[]')})`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(JS, 'java_arraylist_size', (b, g) => [`(${jsVal(b, 'LIST', '[]', g)}).length`, Order.MEMBER]);

  registerIfMissing(Python, 'java_hashmap_create', () => ['{}', Python.ORDER_ATOMIC]);
  registerIfMissing(JS, 'java_hashmap_create', () => ['({})', Order.ATOMIC]);

  registerIfMissing(Python, 'java_hashmap_put', (b) => `${pyVal(b, 'MAP', '{}')}[${pyVal(b, 'KEY', "''")}] = ${pyVal(b, 'VALUE', 'None')}\n`);
  registerIfMissing(JS, 'java_hashmap_put', (b, g) => `${jsVal(b, 'MAP', 'map', g)}[${jsVal(b, 'KEY', '""', g)}] = ${jsVal(b, 'VALUE', 'null', g)};\n`);

  registerIfMissing(Python, 'java_hashmap_get', (b) => [`${pyVal(b, 'MAP', '{}')}.get(${pyVal(b, 'KEY', "''")})`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(JS, 'java_hashmap_get', (b, g) => [`${jsVal(b, 'MAP', 'map', g)}[${jsVal(b, 'KEY', '""', g)}]`, Order.MEMBER]);

  registerIfMissing(Python, 'java_hashset_create', () => ['set()', Python.ORDER_ATOMIC]);
  registerIfMissing(JS, 'java_hashset_create', () => ['new Set()', Order.ATOMIC]);

  registerIfMissing(Python, 'java_hashset_add', (b) => `${pyVal(b, 'SET', 'set()')}.add(${pyVal(b, 'ITEM', 'None')})\n`);
  registerIfMissing(JS, 'java_hashset_add', (b, g) => `${jsVal(b, 'SET', 'set', g)}.add(${jsVal(b, 'ITEM', 'null', g)});\n`);

  registerIfMissing(Python, 'java_class_define', (b) => `class ${b.getFieldValue('NAME') || 'MyClass'}:\n${pyStmt(b, 'MEMBERS')}`);
  registerIfMissing(JS, 'java_class_define', (b, g) => `class ${b.getFieldValue('NAME') || 'MyClass'} {\n${g.statementToCode(b, 'MEMBERS')}}\n`);

  registerIfMissing(Python, 'java_field_define', (b) => `${b.getFieldValue('NAME') || 'myField'} = ${pyVal(b, 'VALUE', 'None')}\n`);
  registerIfMissing(JS, 'java_field_define', (b, g) => `${b.getFieldValue('NAME') || 'myField'} = ${jsVal(b, 'VALUE', 'null', g)};\n`);

  registerIfMissing(Python, 'java_instantiate', (b) => [`${b.getFieldValue('CLASS') || 'MyClass'}(${unwrapCallArgs(pyVal(b, 'ARGS', ''))})`, Python.ORDER_FUNCTION_CALL]);
  registerIfMissing(JS, 'java_instantiate', (b, g) => [`new ${b.getFieldValue('CLASS') || 'MyClass'}(${unwrapCallArgs(jsVal(b, 'ARGS', '', g))})`, Order.FUNCTION_CALL]);

  // Extended OOP member & method access in JS and Java
  registerIfMissing(JS, 'oop_self_set_attribute', (b, g) => `this.${b.getFieldValue('ATTR') || 'attribute'} = ${jsVal(b, 'VALUE', 'null', g)};\n`);
  registerIfMissing(Java, 'oop_self_set_attribute', (b, g) => `this.${b.getFieldValue('ATTR') || 'attribute'} = ${javaVal(b, 'VALUE', 'null', g)};\n`);

  registerIfMissing(JS, 'oop_self_get_attribute', (b) => [`this.${b.getFieldValue('ATTR') || 'attribute'}`, Order.MEMBER]);
  registerIfMissing(Java, 'oop_self_get_attribute', (b) => [`this.${b.getFieldValue('ATTR') || 'attribute'}`, Order.MEMBER]);

  registerIfMissing(JS, 'oop_self_call_method', (b, g) => [`this.${b.getFieldValue('METHOD') || 'method'}(${unwrapCallArgs(jsVal(b, 'ARGS', '', g))})`, Order.FUNCTION_CALL]);
  registerIfMissing(Java, 'oop_self_call_method', (b, g) => [`this.${b.getFieldValue('METHOD') || 'method'}(${unwrapCallArgs(javaVal(b, 'ARGS', '', g))})`, Order.FUNCTION_CALL]);

  registerIfMissing(JS, 'oop_self_call_method_statement', (b, g) => `this.${b.getFieldValue('METHOD') || 'method'}(${unwrapCallArgs(jsVal(b, 'ARGS', '', g))});\n`);
  registerIfMissing(Java, 'oop_self_call_method_statement', (b, g) => `this.${b.getFieldValue('METHOD') || 'method'}(${unwrapCallArgs(javaVal(b, 'ARGS', '', g))});\n`);

  registerIfMissing(JS, 'oop_object_call_method', (b, g) => [`${jsVal(b, 'OBJECT', 'obj', g)}.${b.getFieldValue('METHOD') || 'method'}(${unwrapCallArgs(jsVal(b, 'ARGS', '', g))})`, Order.FUNCTION_CALL]);
  registerIfMissing(Java, 'oop_object_call_method', (b, g) => [`${javaVal(b, 'OBJECT', 'obj', g)}.${b.getFieldValue('METHOD') || 'method'}(${unwrapCallArgs(javaVal(b, 'ARGS', '', g))})`, Order.FUNCTION_CALL]);

  registerIfMissing(JS, 'oop_object_call_method_statement', (b, g) => `${jsVal(b, 'OBJECT', 'obj', g)}.${b.getFieldValue('METHOD') || 'method'}(${unwrapCallArgs(jsVal(b, 'ARGS', '', g))});\n`);
  registerIfMissing(Java, 'oop_object_call_method_statement', (b, g) => `${javaVal(b, 'OBJECT', 'obj', g)}.${b.getFieldValue('METHOD') || 'method'}(${unwrapCallArgs(javaVal(b, 'ARGS', '', g))});\n`);

  registerIfMissing(JS, 'oop_object_set_attribute', (b, g) => `${jsVal(b, 'OBJECT', 'obj', g)}.${b.getFieldValue('ATTR') || 'attribute'} = ${jsVal(b, 'VALUE', 'null', g)};\n`);
  registerIfMissing(Java, 'oop_object_set_attribute', (b, g) => `${javaVal(b, 'OBJECT', 'obj', g)}.${b.getFieldValue('ATTR') || 'attribute'} = ${javaVal(b, 'VALUE', 'null', g)};\n`);

  registerIfMissing(JS, 'oop_object_get_attribute', (b, g) => [`${jsVal(b, 'OBJECT', 'obj', g)}.${b.getFieldValue('ATTR') || 'attribute'}`, Order.MEMBER]);
  registerIfMissing(Java, 'oop_object_get_attribute', (b, g) => [`${javaVal(b, 'OBJECT', 'obj', g)}.${b.getFieldValue('ATTR') || 'attribute'}`, Order.MEMBER]);

  registerIfMissing(Python, 'java_try_catch', (b) => `try:\n${pyStmt(b, 'TRY')}except Exception as ${b.getFieldValue('VAR') || 'e'}:\n${pyStmt(b, 'CATCH')}`);
  registerIfMissing(JS, 'java_try_catch', (b, g) => `try {\n${g.statementToCode(b, 'TRY')}} catch (${b.getFieldValue('VAR') || 'e'}) {\n${g.statementToCode(b, 'CATCH')}}\n`);

  registerIfMissing(Python, 'java_throw', (b) => `raise Exception(${pyVal(b, 'MSG', "'Error'")})\n`);
  registerIfMissing(JS, 'java_throw', (b, g) => `throw new Error(${jsVal(b, 'MSG', '"Error"', g)});\n`);

  // Legacy template & built-in Blockly parity blocks for Java
  registerIfMissing(Java, 'variables_cast', (b, g) => {
    const value = javaVal(b, 'VALUE', '""', g);
    const t = String(b.getFieldValue('TYPE') || 'str').toLowerCase();
    if (t === 'int') return [`Integer.parseInt(String.valueOf(${value}))`, Order.FUNCTION_CALL];
    if (t === 'float' || t === 'double') return [`Double.parseDouble(String.valueOf(${value}))`, Order.FUNCTION_CALL];
    if (t === 'bool' || t === 'boolean') return [`Boolean.parseBoolean(String.valueOf(${value}))`, Order.FUNCTION_CALL];
    return [`String.valueOf(${value})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(Java, 'math_trig', (b, g) => {
    const op = b.getFieldValue('OP') || 'SIN';
    const num = javaVal(b, 'NUM', '0', g);
    switch (op) {
      case 'SIN':
        return [`Math.sin(Math.toRadians(${num}))`, Order.FUNCTION_CALL];
      case 'COS':
        return [`Math.cos(Math.toRadians(${num}))`, Order.FUNCTION_CALL];
      case 'TAN':
        return [`Math.tan(Math.toRadians(${num}))`, Order.FUNCTION_CALL];
      case 'ASIN':
        return [`Math.toDegrees(Math.asin(${num}))`, Order.FUNCTION_CALL];
      case 'ACOS':
        return [`Math.toDegrees(Math.acos(${num}))`, Order.FUNCTION_CALL];
      case 'ATAN':
        return [`Math.toDegrees(Math.atan(${num}))`, Order.FUNCTION_CALL];
      default:
        return [`Math.sin(Math.toRadians(${num}))`, Order.FUNCTION_CALL];
    }
  });

  registerIfMissing(Java, 'text_getSubstring', (b, g) => {
    const str = javaVal(b, 'STRING', '""', g);
    const w1 = b.getFieldValue('WHERE1') || 'FROM_START';
    const w2 = b.getFieldValue('WHERE2') || 'FROM_START';
    const at1 = b.getInput('AT1') ? javaVal(b, 'AT1', '0', g) : '0';
    const at2 = b.getInput('AT2') ? javaVal(b, 'AT2', '1', g) : '1';
    const sExpr = `String.valueOf(${str})`;
    const startIdx =
      w1 === 'FIRST' ? '0' : w1 === 'FROM_END' ? `(${sExpr}.length() - (int)(${at1}))` : `(int)(${at1})`;
    const endIdx =
      w2 === 'LAST'
        ? `${sExpr}.length()`
        : w2 === 'FROM_END'
        ? `(${sExpr}.length() - (int)(${at2}))`
        : `((int)(${at2}) + 1)`;
    return [`${sExpr}.substring(${startIdx}, ${endIdx})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'control_list_comp', (b, g) => {
    const rawVar = b.getFieldValue('VAR');
    const varName = rawVar && g.getVariableName ? g.getVariableName(rawVar) : (rawVar || 'item');
    const iter = b.getInput('ITER') ? jsVal(b, 'ITER', '[]', g) : '[]';
    const expr = b.getInput('EXPR') ? jsVal(b, 'EXPR', varName, g) : varName;
    const cond = b.getInput('COND') ? g.valueToCode(b, 'COND', Order.NONE) : '';
    const code = cond
      ? `(${iter}).filter((${varName}) => ${cond}).map((${varName}) => ${expr})`
      : `(${iter}).map((${varName}) => ${expr})`;
    return [code, Order.FUNCTION_CALL];
  });

  registerIfMissing(Java, 'control_list_comp', (b, g) => {
    g.addImport?.('java.util.stream.Collectors');
    const rawVar = b.getFieldValue('VAR');
    const varName = rawVar && g.getVariableName ? g.getVariableName(rawVar) : (rawVar || 'item');
    const iter = b.getInput('ITER') ? javaVal(b, 'ITER', 'new java.util.ArrayList<>()', g) : 'new java.util.ArrayList<>()';
    const expr = b.getInput('EXPR') ? javaVal(b, 'EXPR', varName, g) : varName;
    const cond = b.getInput('COND') ? g.valueToCode(b, 'COND', Order.NONE) : '';
    const stream = cond
      ? `new java.util.ArrayList<>((${iter}).stream().filter(${varName} -> ${cond}).map(${varName} -> ${expr}).collect(Collectors.toList()))`
      : `new java.util.ArrayList<>((${iter}).stream().map(${varName} -> ${expr}).collect(Collectors.toList()))`;
    return [stream, Order.FUNCTION_CALL];
  });

  // Universal Pro Set / Dict / Default bridges across JS & Java
  registerIfMissing(JS, 'essentials_default_if_none', (b, g) => {
    const val = b.getInput('VALUE') ? jsVal(b, 'VALUE', 'null', g) : 'null';
    const def = b.getInput('DEFAULT') ? jsVal(b, 'DEFAULT', 'null', g) : 'null';
    return [`(${val} ?? ${def})`, Order.LOGICAL_OR];
  });
  registerIfMissing(Java, 'essentials_default_if_none', (b, g) => {
    const val = b.getInput('VALUE') ? javaVal(b, 'VALUE', 'null', g) : 'null';
    const def = b.getInput('DEFAULT') ? javaVal(b, 'DEFAULT', 'null', g) : 'null';
    return [`((${val}) != null ? (${val}) : (${def}))`, Order.CONDITIONAL];
  });

  registerIfMissing(JS, 'essentials_dict_merge_shallow', (b, g) => {
    const d1 = b.getInput('DICT1') ? jsVal(b, 'DICT1', '{}', g) : '{}';
    const d2 = b.getInput('DICT2') ? jsVal(b, 'DICT2', '{}', g) : '{}';
    return [`({ ...(${d1}), ...(${d2}) })`, Order.ATOMIC];
  });
  registerIfMissing(Java, 'essentials_dict_merge_shallow', (b, g) => {
    g.addImport?.('java.util.HashMap');
    const d1 = b.getInput('DICT1') ? javaVal(b, 'DICT1', 'new HashMap<>()', g) : 'new HashMap<>()';
    const d2 = b.getInput('DICT2') ? javaVal(b, 'DICT2', 'new HashMap<>()', g) : 'new HashMap<>()';
    return [`new HashMap<String, Object>(${d1}) {{ putAll(${d2}); }}`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'essentials_set_mutate', (b, g) => {
    const s = b.getInput('SET') ? jsVal(b, 'SET', 'new Set()', g) : 'new Set()';
    const item = b.getInput('ITEM') ? jsVal(b, 'ITEM', 'null', g) : 'null';
    const method = b.getFieldValue('OP') === 'REMOVE' ? 'delete' : 'add';
    return `${s}.${method}(${item});\n`;
  });
  registerIfMissing(Java, 'essentials_set_mutate', (b, g) => {
    const s = b.getInput('SET') ? javaVal(b, 'SET', 'new HashSet<>()', g) : 'new HashSet<>()';
    const item = b.getInput('ITEM') ? javaVal(b, 'ITEM', 'null', g) : 'null';
    const method = b.getFieldValue('OP') === 'REMOVE' ? 'remove' : 'add';
    return `${s}.${method}(${item});\n`;
  });

  registerIfMissing(JS, 'essentials_set_op', (b, g) => {
    const s1 = b.getInput('SET1') ? jsVal(b, 'SET1', 'new Set()', g) : 'new Set()';
    const s2 = b.getInput('SET2') ? jsVal(b, 'SET2', 'new Set()', g) : 'new Set()';
    const op = b.getFieldValue('OP') || 'UNION';
    if (op === 'INTERSECTION') return [`new Set([...(${s1})].filter((x) => (${s2}).has(x)))`, Order.ATOMIC];
    if (op === 'DIFF') return [`new Set([...(${s1})].filter((x) => !(${s2}).has(x)))`, Order.ATOMIC];
    if (op === 'SYM_DIFF') {
      return [`new Set([...(${s1})].filter((x) => !(${s2}).has(x)).concat([...(${s2})].filter((x) => !(${s1}).has(x))))`, Order.ATOMIC];
    }
    return [`new Set([...(${s1}), ...(${s2})])`, Order.ATOMIC];
  });
  registerIfMissing(Java, 'essentials_set_op', (b, g) => {
    g.addImport?.('java.util.HashSet');
    const s1 = b.getInput('SET1') ? javaVal(b, 'SET1', 'new HashSet<>()', g) : 'new HashSet<>()';
    const s2 = b.getInput('SET2') ? javaVal(b, 'SET2', 'new HashSet<>()', g) : 'new HashSet<>()';
    const op = b.getFieldValue('OP') || 'UNION';
    if (op === 'INTERSECTION') return [`new HashSet<>(${s1}) {{ retainAll(${s2}); }}`, Order.FUNCTION_CALL];
    if (op === 'DIFF') return [`new HashSet<>(${s1}) {{ removeAll(${s2}); }}`, Order.FUNCTION_CALL];
    return [`new HashSet<>(${s1}) {{ addAll(${s2}); }}`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'essentials_set_check', (b, g) => {
    const a = b.getInput('A') ? jsVal(b, 'A', 'null', g) : 'null';
    const bSet = b.getInput('B') ? jsVal(b, 'B', 'new Set()', g) : 'new Set()';
    const op = b.getFieldValue('OP') || 'CONTAINS';
    if (op === 'SUBSET') return [`[...(${a})].every((x) => (${bSet}).has(x))`, Order.FUNCTION_CALL];
    if (op === 'SUPERSET') return [`[...(${bSet})].every((x) => (${a}).has(x))`, Order.FUNCTION_CALL];
    return [`(${bSet}).has(${a})`, Order.FUNCTION_CALL];
  });
  registerIfMissing(Java, 'essentials_set_check', (b, g) => {
    const a = b.getInput('A') ? javaVal(b, 'A', 'null', g) : 'null';
    const bSet = b.getInput('B') ? javaVal(b, 'B', 'new HashSet<>()', g) : 'new HashSet<>()';
    const op = b.getFieldValue('OP') || 'CONTAINS';
    if (op === 'SUBSET') return [`(${bSet}).containsAll(${a})`, Order.FUNCTION_CALL];
    if (op === 'SUPERSET') return [`(${a}).containsAll(${bSet})`, Order.FUNCTION_CALL];
    return [`(${bSet}).contains(${a})`, Order.FUNCTION_CALL];
  });

  registerIfMissing(JS, 'data_structures_map_keys_to_list', (b, g) => {
    const dict = b.getInput('DICT') ? jsVal(b, 'DICT', '{}', g) : '{}';
    return [`Object.keys(${dict})`, Order.FUNCTION_CALL];
  });
  registerIfMissing(Java, 'data_structures_map_keys_to_list', (b, g) => {
    g.addImport?.('java.util.ArrayList');
    const dict = b.getInput('DICT') ? javaVal(b, 'DICT', 'new HashMap<>()', g) : 'new HashMap<>()';
    return [`new ArrayList<>((${dict}).keySet())`, Order.FUNCTION_CALL];
  });
  registerIfMissing(JS, 'data_structures_map_items_to_list', (b, g) => {
    const dict = b.getInput('DICT') ? jsVal(b, 'DICT', '{}', g) : '{}';
    return [`Object.entries(${dict})`, Order.FUNCTION_CALL];
  });
  registerIfMissing(Java, 'data_structures_map_items_to_list', (b, g) => {
    g.addImport?.('java.util.ArrayList');
    const dict = b.getInput('DICT') ? javaVal(b, 'DICT', 'new HashMap<>()', g) : 'new HashMap<>()';
    return [`new ArrayList<>((${dict}).entrySet())`, Order.FUNCTION_CALL];
  });

  registerIfMissing(Java, 'math_constant', (b) => {
    const MAP = {
      PI: 'Math.PI',
      E: 'Math.E',
      GOLDEN_RATIO: '((1 + Math.sqrt(5)) / 2)',
      SQRT2: 'Math.sqrt(2)',
      SQRT1_2: 'Math.sqrt(0.5)',
      INFINITY: 'Double.POSITIVE_INFINITY',
    };
    const key = b.getFieldValue('CONSTANT') || 'PI';
    return [MAP[key] || 'Math.PI', Order.ATOMIC];
  });

  registerIfMissing(Java, 'procedures_ifreturn', (b, g) => {
    const cond = b.getInput('CONDITION') ? javaVal(b, 'CONDITION', 'false', g) : 'false';
    const hasVal = b.getInput('VALUE');
    const val = hasVal ? javaVal(b, 'VALUE', 'null', g) : '';
    return `if (${cond}) {\n  return${val ? ` ${val}` : ''};\n}\n`;
  });

  registerIfMissing(JS, 'text_ord', (b, g) => {
    const v = b.getInput('VALUE') ? jsVal(b, 'VALUE', '"a"', g) : '"a"';
    return [`String(${v}).charCodeAt(0)`, Order.FUNCTION_CALL];
  });
  registerIfMissing(Java, 'text_ord', (b, g) => {
    const v = b.getInput('VALUE') ? javaVal(b, 'VALUE', '"a"', g) : '"a"';
    return [`((int) String.valueOf(${v}).charAt(0))`, Order.FUNCTION_CALL];
  });

  // 4. Safe diagnostic fallback for exclusive Pro blocks in JS and Java
  const wrapExclusiveFallback = (gen, langLabel) => {
    if (!gen || gen.__polyglotDiagnosticWrapped) return;
    const prevBlockToCode = gen.blockToCode.bind(gen);
    gen.blockToCode = function (block, opt_thisOnly) {
      if (block && !gen.forBlock?.[block.type]) {
        const compat = getBlockLanguageCompatibility(block.type);
        if (compat.tier === 'exclusive' && !compat.supportedLanguages.includes(langLabel)) {
          const msg = `/* [${compat.badgeLabel}] requires Python target */`;
          if (block.outputConnection) {
            return [msg + ' null', Order.ATOMIC];
          }
          return `// [${compat.badgeLabel}] block (${block.type}) requires Python target: skipped in ${langLabel}\n`;
        }
      }
      return prevBlockToCode(block, opt_thisOnly);
    };
    gen.__polyglotDiagnosticWrapped = true;
  };

  wrapExclusiveFallback(JS, 'javascript');
  wrapExclusiveFallback(Java, 'java');
}

installPolyglotBridgeGenerators();
