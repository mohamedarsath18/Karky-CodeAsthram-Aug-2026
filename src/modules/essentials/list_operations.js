import { registerDropdownShapeExtension, resolveBlockly } from "./dropdownShapeHelper.js";

const Blockly = resolveBlockly();

registerDropdownShapeExtension('essentials_list_statements_shape', 'OP', function (op) {
  const idxInput = this.getInput('INDEX');
  if (idxInput) idxInput.setVisible(op === 'INSERT');
});

Blockly.defineBlocksWithJsonArray([
  {
    "type": "essentials_list_statements",
    "message0": "in list %1 %2 item %3 at index %4",
    "args0": [
      {
        "type": "input_value",
        "name": "LIST",
        "check": "Array"
      },
      {
        "type": "field_dropdown",
        "name": "OP",
        "options": [
          ["append", "APPEND"],
          ["insert", "INSERT"],
          ["remove", "REMOVE"]
        ]
      },
      {
        "type": "input_value",
        "name": "ITEM"
      },
      {
        "type": "input_value",
        "name": "INDEX",
        "check": "Number"
      }
    ],
    "inputsInline": true,
    "previousStatement": null,
    "nextStatement": null,
    "style": "list_blocks",
    "extensions": ["essentials_list_statements_shape"],
    "tooltip": "Append, insert (at index), or remove an item from a list."
  },
  {
    "type": "essentials_list_expressions",
    "message0": "in list %1 pop item at index %2",
    "args0": [
      {
        "type": "input_value",
        "name": "LIST",
        "check": "Array"
      },
      {
        "type": "input_value",
        "name": "INDEX",
        "check": "Number"
      }
    ],
    "inputsInline": true,
    "output": null,
    "style": "list_blocks",
    "tooltip": "Pops an item from a list at the specified index."
  }
]);