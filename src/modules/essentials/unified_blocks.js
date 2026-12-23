import { registerDropdownShapeExtension, resolveBlockly } from './dropdownShapeHelper.js';

const Blockly = resolveBlockly();

registerDropdownShapeExtension('essentials_num_random_shape', 'MODE', function (mode) {
  const showBounds = mode !== 'FLOAT';
  const aIn = this.getInput('A');
  const bIn = this.getInput('B');
  if (aIn) aIn.setVisible(showBounds);
  if (bIn) bIn.setVisible(showBounds);
});

registerDropdownShapeExtension('essentials_math_special_shape', 'KIND', function (kind) {
  const valIn = this.getInput('VALUE');
  const numIn = this.getInput('NUM');
  const denIn = this.getInput('DEN');
  const realIn = this.getInput('REAL');
  const imagIn = this.getInput('IMAG');
  if (valIn) valIn.setVisible(kind === 'DECIMAL');
  if (numIn) numIn.setVisible(kind === 'FRACTION');
  if (denIn) denIn.setVisible(kind === 'FRACTION');
  if (realIn) realIn.setVisible(kind === 'COMPLEX');
  if (imagIn) imagIn.setVisible(kind === 'COMPLEX');
});

registerDropdownShapeExtension('js_map_mutate_shape', 'ACTION', function (action) {
  const valIn = this.getInput('VAL');
  if (valIn) valIn.setVisible(action !== 'delete');
});

Blockly.defineBlocksWithJsonArray([
  {
    type: 'essentials_bool_literal',
    message0: '%1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'BOOL',
        options: [
          ['True', 'TRUE'],
          ['False', 'FALSE'],
        ],
      },
    ],
    output: 'Boolean',
    style: 'logic_blocks',
    tooltip: 'Boolean literal (True or False).',
  },
  {
    type: 'essentials_in_check',
    message0: '%1 %2 %3',
    args0: [
      { type: 'input_value', name: 'A' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['in', 'IN'],
          ['not in', 'NOT_IN'],
        ],
      },
      { type: 'input_value', name: 'B' },
    ],
    inputsInline: true,
    output: 'Boolean',
    style: 'logic_blocks',
    tooltip: 'Checks whether an item is inside or not inside a collection or text.',
  },
  {
    type: 'essentials_num_minmax',
    message0: '%1 of %2 and %3',
    args0: [
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['minimum', 'MIN'],
          ['maximum', 'MAX'],
        ],
      },
      { type: 'input_value', name: 'A', check: 'Number' },
      { type: 'input_value', name: 'B', check: 'Number' },
    ],
    inputsInline: true,
    output: 'Number',
    style: 'math_blocks',
    tooltip: 'Returns the smaller or larger of two numbers.',
  },
  {
    type: 'essentials_num_random',
    message0: '%1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'MODE',
        options: [
          ['random integer', 'INT'],
          ['random decimal (0..1)', 'FLOAT'],
        ],
      },
    ],
    message1: 'from %1 to %2',
    args1: [
      { type: 'input_value', name: 'A', check: 'Number' },
      { type: 'input_value', name: 'B', check: 'Number' },
    ],
    inputsInline: true,
    output: 'Number',
    style: 'math_blocks',
    extensions: ['essentials_num_random_shape'],
    tooltip: 'Generate a random integer in [a, b] or decimal in [0.0, 1.0).',
  },
  {
    type: 'essentials_math_unary',
    message0: '%1 of %2',
    args0: [
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['abs', 'ABS'],
          ['round', 'ROUND'],
          ['floor', 'FLOOR'],
          ['ceil', 'CEIL'],
          ['square root', 'SQRT'],
          ['negate (-)', 'NEG'],
        ],
      },
      { type: 'input_value', name: 'NUM', check: 'Number' },
    ],
    inputsInline: true,
    output: 'Number',
    style: 'math_blocks',
    tooltip: 'Single-number math operation (absolute value, rounding, square root, or negation).',
  },
  {
    type: 'essentials_math_special',
    message0: '%1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'KIND',
        options: [
          ['Decimal', 'DECIMAL'],
          ['Fraction', 'FRACTION'],
          ['Complex', 'COMPLEX'],
        ],
      },
    ],
    message1: '%1 %2 / %3 %4 + %5i',
    args1: [
      { type: 'input_value', name: 'VALUE' },
      { type: 'input_value', name: 'NUM', check: 'Number' },
      { type: 'input_value', name: 'DEN', check: 'Number' },
      { type: 'input_value', name: 'REAL', check: 'Number' },
      { type: 'input_value', name: 'IMAG', check: 'Number' },
    ],
    inputsInline: true,
    output: 'Number',
    style: 'math_blocks',
    extensions: ['essentials_math_special_shape'],
    tooltip: 'Create a high-precision Decimal, rational Fraction, or Complex number.',
  },
  {
    type: 'text_escape_char',
    message0: '%1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'CHAR',
        options: [
          ['newline (\\n)', 'NEWLINE'],
          ['tab (\\t)', 'TAB'],
        ],
      },
    ],
    output: 'String',
    style: 'text_blocks',
    tooltip: 'Insert a special whitespace character (newline or tab).',
  },
  {
    type: 'essentials_log',
    message0: 'log %1 %2',
    args0: [
      {
        type: 'field_dropdown',
        name: 'LEVEL',
        options: [
          ['info', 'INFO'],
          ['warning', 'WARNING'],
          ['error', 'ERROR'],
          ['debug', 'DEBUG'],
        ],
      },
      { type: 'input_value', name: 'MESSAGE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: 'io_blocks',
    tooltip: 'Log a structured diagnostic message to console.',
  },
  {
    type: 'essentials_list_op',
    message0: '%1 %2',
    args0: [
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['length of', 'LENGTH'],
          ['reverse', 'REVERSE'],
          ['unique items in', 'UNIQUE'],
          ['flatten', 'FLATTEN'],
        ],
      },
      { type: 'input_value', name: 'LIST', check: 'Array' },
    ],
    inputsInline: true,
    output: null,
    style: 'list_blocks',
    tooltip: 'Inspect length or return a transformed list.',
  },
  {
    type: 'essentials_set_op',
    message0: '%1 %2 %3',
    args0: [
      { type: 'input_value', name: 'SET1', check: 'Set' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['union |', 'UNION'],
          ['intersection &', 'INTERSECTION'],
          ['difference -', 'DIFF'],
          ['symmetric diff ^', 'SYM_DIFF'],
        ],
      },
      { type: 'input_value', name: 'SET2', check: 'Set' },
    ],
    inputsInline: true,
    output: 'Set',
    style: 'dict_blocks',
    tooltip: 'Combine two sets with union, intersection, difference, or symmetric difference.',
  },
  {
    type: 'essentials_set_check',
    message0: '%1 %2 %3',
    args0: [
      { type: 'input_value', name: 'A' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['is in set', 'CONTAINS'],
          ['is subset of', 'SUBSET'],
          ['is superset of', 'SUPERSET'],
        ],
      },
      { type: 'input_value', name: 'B', check: 'Set' },
    ],
    inputsInline: true,
    output: 'Boolean',
    style: 'dict_blocks',
    tooltip: 'Test membership, subset, or superset relationship.',
  },
  {
    type: 'essentials_set_mutate',
    message0: 'in set %1 %2 %3',
    args0: [
      { type: 'input_value', name: 'SET', check: 'Set' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['add', 'ADD'],
          ['remove', 'REMOVE'],
        ],
      },
      { type: 'input_value', name: 'ITEM' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: 'dict_blocks',
    tooltip: 'Add or remove an element in a set.',
  },
  {
    type: 'js_map_mutate',
    message0: 'in map %1 %2 key %3 value %4',
    args0: [
      { type: 'input_value', name: 'MAP' },
      {
        type: 'field_dropdown',
        name: 'ACTION',
        options: [
          ['set', 'set'],
          ['delete', 'delete'],
        ],
      },
      { type: 'input_value', name: 'KEY' },
      { type: 'input_value', name: 'VAL' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: 'dict_blocks',
    extensions: ['js_map_mutate_shape'],
    tooltip: 'Set or delete a key inside a JavaScript Map.',
  },
  {
    type: 'js_set_mutate',
    message0: 'in set %1 %2 %3',
    args0: [
      { type: 'input_value', name: 'SET' },
      {
        type: 'field_dropdown',
        name: 'ACTION',
        options: [
          ['add', 'add'],
          ['delete', 'delete'],
        ],
      },
      { type: 'input_value', name: 'VAL' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: 'dict_blocks',
    tooltip: 'Add or delete a value in a JavaScript Set.',
  },
]);
