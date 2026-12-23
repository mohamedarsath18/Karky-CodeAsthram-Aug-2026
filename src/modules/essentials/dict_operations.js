import { registerDropdownShapeExtension, resolveBlockly } from "./dropdownShapeHelper.js";

const Blockly = resolveBlockly();

registerDropdownShapeExtension('essentials_dict_expressions_shape', 'OP', function (op) {
  const keyInput = this.getInput('KEY');
  if (keyInput) keyInput.setVisible(op === 'GET' || op === 'POP');
});

Blockly.defineBlocksWithJsonArray([
  {
    "type": "essentials_dict_statements",
    "message0": "in dictionary %1 set key %2 to value %3",
    "args0": [
      {
        "type": "input_value",
        "name": "DICT",
        "check": "Object"
      },
      {
        "type": "input_value",
        "name": "KEY"
      },
      {
        "type": "input_value",
        "name": "VALUE"
      }
    ],
    "inputsInline": true,
    "previousStatement": null,
    "nextStatement": null,
    "style": "dict_blocks",
    "tooltip": "Set a key-value pair in a dictionary."
  },
  {
    "type": "essentials_dict_expressions",
    "message0": "in dictionary %1 %2",
    "args0": [
      {
        "type": "input_value",
        "name": "DICT",
        "check": "Object"
      },
      {
        "type": "field_dropdown",
        "name": "OP",
        "options": [
          ["get", "GET"],
          ["pop", "POP"],
          ["get all keys", "KEYS"],
          ["get all values", "VALUES"],
          ["get all items", "ITEMS"]
        ]
      }
    ],
    "message1": "key %1",
    "args1": [
      {
        "type": "input_value",
        "name": "KEY"
      }
    ],
    "inputsInline": true,
    "output": null,
    "style": "dict_blocks",
    "extensions": ["essentials_dict_expressions_shape"],
    "tooltip": "Get, pop, or retrieve keys/values/items from a dictionary."
  }
]);