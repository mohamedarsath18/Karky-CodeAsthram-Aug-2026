import { pythonGenerator as Python } from 'blockly/python';

Python.forBlock['stage_move_forward'] = function () {
  return 'stage.move_forward()\n';
};

Python.forBlock['stage_turn'] = function (block) {
  const dir = block.getFieldValue('DIR') || 'LEFT';
  return dir === 'RIGHT' ? 'stage.turn_right()\n' : 'stage.turn_left()\n';
};

Python.forBlock['stage_path_check'] = function (block) {
  const dir = (block.getFieldValue('DIR') || 'AHEAD').toLowerCase();
  return [`stage.path_clear('${dir}')`, Python.ORDER_FUNCTION_CALL];
};

Python.forBlock['stage_at_goal'] = function () {
  return ['stage.at_goal()', Python.ORDER_FUNCTION_CALL];
};

Python.forBlock['stage_heading'] = function (block) {
  const angle = Number(block.getFieldValue('ANGLE') ?? 0);
  return `stage.fly(${angle})\n`;
};

Python.forBlock['stage_has_item'] = function (block) {
  const state = block.getFieldValue('STATE') || 'HAS';
  return [state === 'MISSING' ? '(not stage.has_beacon())' : 'stage.has_beacon()', Python.ORDER_LOGICAL_NOT];
};

Python.forBlock['stage_coord'] = function (block) {
  const axis = block.getFieldValue('AXIS') || 'X';
  return [axis === 'Y' ? 'stage.get_y()' : 'stage.get_x()', Python.ORDER_FUNCTION_CALL];
};

Python.forBlock['stage_play_note'] = function (block) {
  const note = block.getFieldValue('NOTE') || 'C4';
  const beats = Number(block.getFieldValue('BEATS') || 1);
  return `stage.play_note('${note}', ${beats})\n`;
};

Python.forBlock['stage_rest'] = function (block) {
  const beats = Number(block.getFieldValue('BEATS') || 0.5);
  return `stage.rest(${beats})\n`;
};

Python.forBlock['stage_say'] = function (block) {
  const text = Python.valueToCode(block, 'TEXT', Python.ORDER_NONE) || "''";
  return `stage.say(${text})\n`;
};

Python.forBlock['stage_metric'] = function (block) {
  const label = Python.valueToCode(block, 'LABEL', Python.ORDER_NONE) || "'value'";
  const value = Python.valueToCode(block, 'VALUE', Python.ORDER_NONE) || '0';
  return `stage.metric(${label}, ${value})\n`;
};
