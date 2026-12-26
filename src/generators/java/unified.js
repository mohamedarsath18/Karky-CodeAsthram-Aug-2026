import { javaGenerator as Java } from '../java.js';
import { Order } from 'blockly/javascript';

Java.forBlock['essentials_bool_literal'] = function (block) {
  return [block.getFieldValue('BOOL') === 'FALSE' ? 'false' : 'true', Order.ATOMIC];
};

Java.forBlock['essentials_in_check'] = function (block, generator) {
  const a = generator.valueToCode(block, 'A', Order.NONE) || '""';
  const b = generator.valueToCode(block, 'B', Order.MEMBER) || '""';
  const targetBlock = block.getInputTargetBlock?.('B');
  const varName = targetBlock?.type === 'variables_get'
    ? (generator.nameDB_?.getName?.(targetBlock.getFieldValue('VAR'), 'VARIABLE') || '')
    : '';
  const targetType = varName ? (generator.javaTypeInfo_?.varTypes?.get(varName) || '') : '';
  const method = targetBlock?.type?.includes('hashmap') || targetType.startsWith('HashMap') ? 'containsKey' : 'contains';
  const expr = `${b}.${method}(${a})`;
  if (block.getFieldValue('OP') === 'NOT_IN') {
    return [`!${expr}`, Order.LOGICAL_NOT];
  }
  return [expr, Order.FUNCTION_CALL];
};

Java.forBlock['essentials_num_minmax'] = function (block, generator) {
  const fn = block.getFieldValue('OP') === 'MAX' ? 'Math.max' : 'Math.min';
  const a = generator.valueToCode(block, 'A', Order.NONE) || '0';
  const b = generator.valueToCode(block, 'B', Order.NONE) || '0';
  return [`${fn}(${a}, ${b})`, Order.FUNCTION_CALL];
};

Java.forBlock['essentials_num_random'] = function (block, generator) {
  if (block.getFieldValue('MODE') === 'FLOAT') {
    return ['Math.random()', Order.FUNCTION_CALL];
  }
  const a = generator.valueToCode(block, 'A', Order.NONE) || '1';
  const b = generator.valueToCode(block, 'B', Order.NONE) || '10';
  return [`(int)(Math.random() * ((${b}) - (${a}) + 1)) + (${a})`, Order.ATOMIC];
};

Java.forBlock['essentials_math_unary'] = function (block, generator) {
  const op = block.getFieldValue('OP') || 'ABS';
  const num = generator.valueToCode(block, 'NUM', Order.NONE) || '0';
  if (op === 'NEG') return [`-(${num})`, Order.UNARY_NEGATION];
  const fnMap = { ABS: 'Math.abs', ROUND: 'Math.round', FLOOR: 'Math.floor', CEIL: 'Math.ceil', SQRT: 'Math.sqrt' };
  return [`${fnMap[op] || 'Math.abs'}(${num})`, Order.FUNCTION_CALL];
};

Java.forBlock['text_escape_char'] = function (block) {
  return [block.getFieldValue('CHAR') === 'TAB' ? '"\\t"' : '"\\n"', Order.ATOMIC];
};

Java.forBlock['essentials_log'] = function (block, generator) {
  const level = block.getFieldValue('LEVEL') || 'INFO';
  const msg = generator.valueToCode(block, 'MESSAGE', Order.NONE) || '""';
  const stream = level === 'ERROR' ? 'err' : 'out';
  return `System.${stream}.println("[${level}] " + (${msg}));\n`;
};

Java.forBlock['essentials_list_op'] = function (block, generator) {
  const op = block.getFieldValue('OP') || 'LENGTH';
  const list = generator.valueToCode(block, 'LIST', Order.MEMBER) || 'list';
  if (op === 'LENGTH') return [`${list}.size()`, Order.FUNCTION_CALL];
  return [`${list}`, Order.ATOMIC];
};
