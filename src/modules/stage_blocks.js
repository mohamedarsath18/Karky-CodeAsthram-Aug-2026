import * as BlocklyNs from 'blockly/core';

const defineJsonBlocks =
  BlocklyNs.common?.defineBlocksWithJsonArray ||
  BlocklyNs.defineBlocksWithJsonArray ||
  Object.values(BlocklyNs).find((ns) => typeof ns?.defineBlocksWithJsonArray === 'function')
    ?.defineBlocksWithJsonArray;

defineJsonBlocks([
  {
    type: 'stage_move_forward',
    message0: 'move forward',
    previousStatement: null,
    nextStatement: null,
    colour: '#249E8E',
    tooltip: 'Move the rover or sprite one step forward on the Stage.',
  },
  {
    type: 'stage_turn',
    message0: 'turn %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'DIR',
        options: [
          ['left ↺', 'LEFT'],
          ['right ↻', 'RIGHT'],
        ],
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: '#249E8E',
    tooltip: 'Rotate 90 degrees left or right on the Stage.',
  },
  {
    type: 'stage_path_check',
    message0: 'path clear %1 ?',
    args0: [
      {
        type: 'field_dropdown',
        name: 'DIR',
        options: [
          ['ahead', 'AHEAD'],
          ['to the left', 'LEFT'],
          ['to the right', 'RIGHT'],
        ],
      },
    ],
    output: 'Boolean',
    colour: '#0F9488',
    tooltip: 'True when there is no wall blocking the chosen direction.',
  },
  {
    type: 'stage_at_goal',
    message0: 'reached goal?',
    output: 'Boolean',
    colour: '#0F9488',
    tooltip: 'True once the rover or pilot reaches the target beacon.',
  },
  {
    type: 'stage_heading',
    message0: 'fly heading %1°',
    args0: [
      {
        type: 'field_number',
        name: 'ANGLE',
        value: 45,
        min: 0,
        max: 360,
        precision: 5,
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: '#3B5BDB',
    tooltip: 'Fly or steer toward a compass heading angle in degrees (0° = East, 90° = North).',
  },
  {
    type: 'stage_has_item',
    message0: '%1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'STATE',
        options: [
          ['has beacon?', 'HAS'],
          ['does not have beacon?', 'MISSING'],
        ],
      },
    ],
    output: 'Boolean',
    colour: '#0F9488',
    tooltip: 'Checks whether the pilot has already picked up the mission beacon.',
  },
  {
    type: 'stage_coord',
    message0: 'my %1 position',
    args0: [
      {
        type: 'field_dropdown',
        name: 'AXIS',
        options: [
          ['x', 'X'],
          ['y', 'Y'],
        ],
      },
    ],
    output: 'Number',
    colour: '#3B5BDB',
    tooltip: 'Returns the sprite coordinate (0 to 100) along X or Y.',
  },
  {
    type: 'stage_play_note',
    message0: 'play note %1 for %2 beats',
    args0: [
      {
        type: 'field_dropdown',
        name: 'NOTE',
        options: [
          ['C4', 'C4'],
          ['D4', 'D4'],
          ['E4', 'E4'],
          ['F4', 'F4'],
          ['G4', 'G4'],
          ['A4', 'A4'],
          ['B4', 'B4'],
          ['C5', 'C5'],
        ],
      },
      {
        type: 'field_dropdown',
        name: 'BEATS',
        options: [
          ['1', '1'],
          ['0.5', '0.5'],
          ['0.25', '0.25'],
          ['2', '2'],
        ],
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: '#DC5878',
    tooltip: 'Plays a musical note on the built-in Stage synthesizer.',
  },
  {
    type: 'stage_rest',
    message0: 'rest for %1 beats',
    args0: [
      {
        type: 'field_dropdown',
        name: 'BEATS',
        options: [
          ['0.5', '0.5'],
          ['1', '1'],
          ['0.25', '0.25'],
        ],
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: '#DC5878',
    tooltip: 'Waits silently for the chosen beat duration.',
  },
  {
    type: 'stage_say',
    message0: 'show bubble %1',
    args0: [{ type: 'input_value', name: 'TEXT' }],
    previousStatement: null,
    nextStatement: null,
    colour: '#D98C3E',
    tooltip: 'Displays a live speech bubble above the Stage sprite.',
  },
  {
    type: 'stage_metric',
    message0: 'plot gauge %1 = %2',
    args0: [
      { type: 'input_value', name: 'LABEL' },
      { type: 'input_value', name: 'VALUE' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: '#8666E3',
    tooltip: 'Sends a live numeric metric to the Stage gauge & simulation dashboard.',
  },
]);
