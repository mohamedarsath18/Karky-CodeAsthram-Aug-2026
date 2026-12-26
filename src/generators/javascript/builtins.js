import { javascriptGenerator } from 'blockly/javascript';

// Safe helper to extract input values
function getValue(generator, block, order, ...names) {
  for (const name of names) {
    if (block.getInput(name)) {
      return generator.valueToCode(block, name, order) || '';
    }
  }
  return '';
}

// Text & Built-in Utilities Generators for JavaScript

javascriptGenerator.forBlock['text'] = function(block) {
  const textValue = block.getFieldValue('TEXT') || '';
  return [JSON.stringify(textValue), javascriptGenerator.ORDER_ATOMIC];
};

javascriptGenerator.forBlock['text_literal'] = function(block) {
  const val = block.getFieldValue('TEXT') || '';
  return [JSON.stringify(val), javascriptGenerator.ORDER_ATOMIC];
};

javascriptGenerator.forBlock['text_multiline'] = function(block) {
  const val = block.getFieldValue('TEXT') || '';
  return [JSON.stringify(val), javascriptGenerator.ORDER_ATOMIC];
};

javascriptGenerator.forBlock['text_print'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const msg = getValue(gen, block, gen.ORDER_NONE, 'TEXT', 'MESSAGE', 'VALUE') || '""';
  return `console.log(${msg});\n`;
};

javascriptGenerator.forBlock['text_print_fstring'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const msg = getValue(gen, block, gen.ORDER_NONE, 'TEXT', 'MESSAGE', 'VALUE') || '""';
  return `console.log(${msg});\n`;
};

javascriptGenerator.forBlock['text_concat'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  if (block.getInput('A') || block.getInput('B')) {
    const a = gen.valueToCode(block, 'A', gen.ORDER_NONE) || '""';
    const b = gen.valueToCode(block, 'B', gen.ORDER_NONE) || '""';
    return [`String(${a}) + String(${b})`, gen.ORDER_ADDITION];
  }
  const elements = [];
  const itemCount = block.itemCount_ !== undefined ? block.itemCount_ : 2;
  for (let i = 0; i < itemCount || block.getInput('ADD' + i); i++) {
    if (!block.getInput('ADD' + i)) break;
    const val = gen.valueToCode(block, 'ADD' + i, gen.ORDER_NONE);
    if (val) {
      elements.push(`String(${val})`);
    }
  }
  if (elements.length === 0) {
    return ['""', gen.ORDER_ATOMIC];
  }
  return [elements.join(' + '), gen.ORDER_ADDITION];
};

javascriptGenerator.forBlock['text_length'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const str = getValue(gen, block, gen.ORDER_MEMBER, 'VALUE', 'STRING', 'TEXT') || '""';
  return [`String(${str}).length`, gen.ORDER_MEMBER];
};

javascriptGenerator.forBlock['text_substring'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const str = getValue(gen, block, gen.ORDER_MEMBER, 'STRING', 'TEXT', 'VALUE') || '""';
  const start = getValue(gen, block, gen.ORDER_NONE, 'START', 'AT1', 'FROM') || '0';
  const end = getValue(gen, block, gen.ORDER_NONE, 'END', 'AT2', 'TO') || '0';
  return [`String(${str}).substring(${start}, ${end})`, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['text_replace'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const str = getValue(gen, block, gen.ORDER_MEMBER, 'STRING', 'TEXT', 'VALUE') || '""';
  const from = getValue(gen, block, gen.ORDER_NONE, 'FROM', 'FIND') || '""';
  const to = getValue(gen, block, gen.ORDER_NONE, 'TO', 'REPLACE') || '""';
  return [`String(${str}).replaceAll(${from}, ${to})`, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['text_is_empty'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const str = getValue(gen, block, gen.ORDER_MEMBER, 'VALUE', 'STRING', 'TEXT') || '""';
  return [`!String(${str}).length`, gen.ORDER_LOGICAL_NOT];
};

javascriptGenerator.forBlock['text_search'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const str = getValue(gen, block, gen.ORDER_MEMBER, 'HAYSTACK', 'STRING', 'TEXT', 'VALUE') || '""';
  const find = getValue(gen, block, gen.ORDER_NONE, 'NEEDLE', 'FIND', 'SUBSTRING', 'SUB', 'SEARCH') || '""';
  const op = block.getFieldValue('OPERATION') || block.getFieldValue('MODE') || 'FIRST';
  switch (op) {
    case 'CONTAINS':
      return [`String(${str}).includes(${find})`, gen.ORDER_FUNCTION_CALL];
    case 'STARTSWITH':
    case 'STARTS_WITH':
      return [`String(${str}).startsWith(${find})`, gen.ORDER_FUNCTION_CALL];
    case 'ENDSWITH':
    case 'ENDS_WITH':
      return [`String(${str}).endsWith(${find})`, gen.ORDER_FUNCTION_CALL];
    case 'LAST':
      return [`(String(${str}).lastIndexOf(${find}) + 1)`, gen.ORDER_ADDITION];
    case 'INDEX_OF':
      return [`String(${str}).indexOf(${find})`, gen.ORDER_FUNCTION_CALL];
    case 'FIRST':
    default:
      return [`(String(${str}).indexOf(${find}) + 1)`, gen.ORDER_ADDITION];
  }
};

javascriptGenerator.forBlock['text_transform'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const str = getValue(gen, block, gen.ORDER_MEMBER, 'STRING', 'TEXT', 'VALUE') || '""';
  const op = block.getFieldValue('OPERATION') || block.getFieldValue('OP') || block.getFieldValue('MODE') || 'UPPERCASE';
  if (op === 'TITLECASE') {
    return [`String(${str}).replace(/\\b\\w/g, (c) => c.toUpperCase())`, gen.ORDER_FUNCTION_CALL];
  }
  const methodMap = {
    UPPERCASE: 'toUpperCase',
    LOWERCASE: 'toLowerCase',
    STRIP: 'trim',
    LSTRIP: 'trimStart',
    RSTRIP: 'trimEnd',
  };
  const method = methodMap[op] || 'toUpperCase';
  return [`String(${str}).${method}()`, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['lists_length'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const col = getValue(gen, block, gen.ORDER_NONE, 'VALUE', 'LIST', 'ARRAY') || '[]';
  const lenExpr = `((_c) => (_c instanceof Set || _c instanceof Map ? _c.size : Array.isArray(_c) || typeof _c === 'string' ? _c.length : (_c && typeof _c === 'object' ? Object.keys(_c).length : 0)))(${col})`;
  return [lenExpr, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['lists_isEmpty'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const col = getValue(gen, block, gen.ORDER_NONE, 'VALUE', 'LIST', 'ARRAY') || '[]';
  const emptyExpr = `((_c) => (_c instanceof Set || _c instanceof Map ? _c.size === 0 : Array.isArray(_c) || typeof _c === 'string' ? _c.length === 0 : (_c && typeof _c === 'object' ? Object.keys(_c).length === 0 : true)))(${col})`;
  return [emptyExpr, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['text_split_join'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const str = getValue(gen, block, gen.ORDER_MEMBER, 'STRING', 'TEXT', 'LIST') || '""';
  const delim = getValue(gen, block, gen.ORDER_NONE, 'DELIM') || '","';
  const mode = block.getFieldValue('MODE') || 'SPLIT';
  if (mode === 'SPLIT') {
    return [`String(${str}).split(${delim})`, gen.ORDER_FUNCTION_CALL];
  }
  return [`${str}.join(${delim})`, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['text_newline'] = function() {
  return ['"\\n"', javascriptGenerator.ORDER_ATOMIC];
};

javascriptGenerator.forBlock['text_tab'] = function() {
  return ['"\\t"', javascriptGenerator.ORDER_ATOMIC];
};

javascriptGenerator.forBlock['essentials_safe_input'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const promptText = getValue(gen, block, gen.ORDER_NONE, 'PROMPT', 'TEXT') || '"Enter input:"';
  return [`prompt(${promptText})`, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['essentials_input_raw'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const promptText = getValue(gen, block, gen.ORDER_NONE, 'PROMPT', 'TEXT') || '"Enter input:"';
  return [`prompt(${promptText})`, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['essentials_log_info'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const msg = getValue(gen, block, gen.ORDER_NONE, 'TEXT', 'MESSAGE', 'VALUE') || '""';
  return `console.info(${msg});\n`;
};

javascriptGenerator.forBlock['essentials_num_min'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const a = getValue(gen, block, gen.ORDER_NONE, 'A', 'NUM1') || '0';
  const b = getValue(gen, block, gen.ORDER_NONE, 'B', 'NUM2') || '0';
  return [`Math.min(${a}, ${b})`, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['essentials_num_max'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const a = getValue(gen, block, gen.ORDER_NONE, 'A', 'NUM1') || '0';
  const b = getValue(gen, block, gen.ORDER_NONE, 'B', 'NUM2') || '0';
  return [`Math.max(${a}, ${b})`, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['essentials_num_rand_int'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const from = getValue(gen, block, gen.ORDER_NONE, 'FROM', 'MIN') || '0';
  const to = getValue(gen, block, gen.ORDER_NONE, 'TO', 'MAX') || '100';
  return [`Math.floor(Math.random() * (${to} - ${from} + 1)) + ${from}`, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['essentials_num_rand_float'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const from = getValue(gen, block, gen.ORDER_NONE, 'FROM', 'MIN') || '0';
  const to = getValue(gen, block, gen.ORDER_NONE, 'TO', 'MAX') || '1';
  return [`Math.random() * (${to} - ${from}) + ${from}`, gen.ORDER_FUNCTION_CALL];
};

javascriptGenerator.forBlock['essentials_expr_group'] = function(block, generator) {
  const gen = generator || javascriptGenerator;
  const expr = getValue(gen, block, gen.ORDER_NONE, 'EXPR', 'VALUE', 'NUM') || '0';
  return [`(${expr})`, gen.ORDER_ATOMIC];
};
