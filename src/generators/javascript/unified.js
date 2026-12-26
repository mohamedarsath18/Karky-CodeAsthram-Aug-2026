import { javascriptGenerator as JS } from 'blockly/javascript';

JS.forBlock['essentials_bool_literal'] = function (block) {
  return [block.getFieldValue('BOOL') === 'FALSE' ? 'false' : 'true', JS.ORDER_ATOMIC];
};

JS.forBlock['essentials_in_check'] = function (block) {
  const a = JS.valueToCode(block, 'A', JS.ORDER_NONE) || '""';
  const b = JS.valueToCode(block, 'B', JS.ORDER_MEMBER) || '[]';
  const expr = `((_b, _a) => (_b instanceof Set || _b instanceof Map ? _b.has(_a) : (Array.isArray(_b) || typeof _b === 'string' ? _b.includes(_a) : (_b && typeof _b === 'object' ? (_a in _b) : false))))(${b}, ${a})`;
  if (block.getFieldValue('OP') === 'NOT_IN') {
    return [`!${expr}`, JS.ORDER_LOGICAL_NOT];
  }
  return [expr, JS.ORDER_FUNCTION_CALL];
};

JS.forBlock['essentials_num_minmax'] = function (block) {
  const fn = block.getFieldValue('OP') === 'MAX' ? 'Math.max' : 'Math.min';
  const a = JS.valueToCode(block, 'A', JS.ORDER_NONE) || '0';
  const b = JS.valueToCode(block, 'B', JS.ORDER_NONE) || '0';
  return [`${fn}(${a}, ${b})`, JS.ORDER_FUNCTION_CALL];
};

JS.forBlock['essentials_num_random'] = function (block) {
  if (block.getFieldValue('MODE') === 'FLOAT') {
    return ['Math.random()', JS.ORDER_FUNCTION_CALL];
  }
  const a = JS.valueToCode(block, 'A', JS.ORDER_NONE) || '1';
  const b = JS.valueToCode(block, 'B', JS.ORDER_NONE) || '10';
  return [`(Math.floor(Math.random() * ((${b}) - (${a}) + 1)) + (${a}))`, JS.ORDER_ATOMIC];
};

JS.forBlock['essentials_math_unary'] = function (block) {
  const op = block.getFieldValue('OP') || 'ABS';
  const num = JS.valueToCode(block, 'NUM', JS.ORDER_NONE) || '0';
  if (op === 'NEG') return [`-(${num})`, JS.ORDER_UNARY_NEGATION];
  const fnMap = { ABS: 'Math.abs', ROUND: 'Math.round', FLOOR: 'Math.floor', CEIL: 'Math.ceil', SQRT: 'Math.sqrt' };
  return [`${fnMap[op] || 'Math.abs'}(${num})`, JS.ORDER_FUNCTION_CALL];
};

JS.forBlock['text_escape_char'] = function (block) {
  return [block.getFieldValue('CHAR') === 'TAB' ? '"\\t"' : '"\\n"', JS.ORDER_ATOMIC];
};

JS.forBlock['essentials_log'] = function (block) {
  const level = (block.getFieldValue('LEVEL') || 'INFO').toLowerCase();
  const msg = JS.valueToCode(block, 'MESSAGE', JS.ORDER_NONE) || '""';
  const fn = level === 'warning' ? 'warn' : (['info', 'error', 'debug'].includes(level) ? level : 'log');
  return `console.${fn}(${msg});\n`;
};

JS.forBlock['essentials_list_op'] = function (block) {
  const op = block.getFieldValue('OP') || 'LENGTH';
  const list = JS.valueToCode(block, 'LIST', JS.ORDER_MEMBER) || '[]';
  switch (op) {
    case 'LENGTH':
      return [`(${list}).length`, JS.ORDER_MEMBER];
    case 'REVERSE':
      return [`[...(${list})].reverse()`, JS.ORDER_FUNCTION_CALL];
    case 'UNIQUE':
      return [`[...new Set(${list})]`, JS.ORDER_ATOMIC];
    case 'FLATTEN':
      return [`(${list}).flat()`, JS.ORDER_FUNCTION_CALL];
    default:
      return [`(${list}).length`, JS.ORDER_MEMBER];
  }
};

JS.forBlock['js_map_mutate'] = function (block) {
  const map = JS.valueToCode(block, 'MAP', JS.ORDER_MEMBER) || 'map';
  const action = block.getFieldValue('ACTION') || 'set';
  const key = JS.valueToCode(block, 'KEY', JS.ORDER_NONE) || '""';
  if (action === 'delete') {
    return `${map}.delete(${key});\n`;
  }
  const val = JS.valueToCode(block, 'VAL', JS.ORDER_NONE) || 'null';
  return `${map}.set(${key}, ${val});\n`;
};

JS.forBlock['js_set_mutate'] = function (block) {
  const set = JS.valueToCode(block, 'SET', JS.ORDER_MEMBER) || 'set';
  const action = block.getFieldValue('ACTION') || 'add';
  const val = JS.valueToCode(block, 'VAL', JS.ORDER_NONE) || 'null';
  return `${set}.${action}(${val});\n`;
};
