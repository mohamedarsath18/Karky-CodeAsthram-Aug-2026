import { javascriptGenerator as JS, Order } from 'blockly/javascript';

JS.forBlock['stage_move_forward'] = function () {
  return 'stage.moveForward();\n';
};

JS.forBlock['stage_turn'] = function (block) {
  const dir = block.getFieldValue('DIR') || 'LEFT';
  return dir === 'RIGHT' ? 'stage.turnRight();\n' : 'stage.turnLeft();\n';
};

JS.forBlock['stage_path_check'] = function (block) {
  const dir = (block.getFieldValue('DIR') || 'AHEAD').toLowerCase();
  return [`stage.pathClear('${dir}')`, Order.FUNCTION_CALL];
};

JS.forBlock['stage_at_goal'] = function () {
  return ['stage.atGoal()', Order.FUNCTION_CALL];
};

JS.forBlock['stage_heading'] = function (block) {
  const angle = Number(block.getFieldValue('ANGLE') ?? 0);
  return `stage.fly(${angle});\n`;
};

JS.forBlock['stage_has_item'] = function (block) {
  const state = block.getFieldValue('STATE') || 'HAS';
  return [state === 'MISSING' ? '!stage.hasBeacon()' : 'stage.hasBeacon()', Order.LOGICAL_NOT];
};

JS.forBlock['stage_coord'] = function (block) {
  const axis = block.getFieldValue('AXIS') || 'X';
  return [axis === 'Y' ? 'stage.getY()' : 'stage.getX()', Order.FUNCTION_CALL];
};

JS.forBlock['stage_play_note'] = function (block) {
  const note = block.getFieldValue('NOTE') || 'C4';
  const beats = Number(block.getFieldValue('BEATS') || 1);
  return `stage.playNote('${note}', ${beats});\n`;
};

JS.forBlock['stage_rest'] = function (block) {
  const beats = Number(block.getFieldValue('BEATS') || 0.5);
  return `stage.rest(${beats});\n`;
};

JS.forBlock['stage_say'] = function (block) {
  const text = JS.valueToCode(block, 'TEXT', Order.NONE) || "''";
  return `stage.say(${text});\n`;
};

JS.forBlock['stage_metric'] = function (block) {
  const label = JS.valueToCode(block, 'LABEL', Order.NONE) || "'value'";
  const value = JS.valueToCode(block, 'VALUE', Order.NONE) || '0';
  return `stage.metric(${label}, ${value});\n`;
};

// Interactive Turtle JS equivalents so Turtle works identically in JS mode
JS.forBlock['turtle_move_turn'] = function (block) {
  const direction = block.getFieldValue('DIRECTION');
  const value = JS.valueToCode(block, 'VALUE', Order.NONE) || '0';
  switch (direction) {
    case 'FORWARD': return `turtle.forward(${value});\n`;
    case 'BACKWARD': return `turtle.backward(${value});\n`;
    case 'LEFT': return `turtle.left(${value});\n`;
    case 'RIGHT': return `turtle.right(${value});\n`;
    default: return '';
  }
};

JS.forBlock['turtle_goto'] = function (block) {
  const x = JS.valueToCode(block, 'X', Order.NONE) || '0';
  const y = JS.valueToCode(block, 'Y', Order.NONE) || '0';
  return `turtle.goto(${x}, ${y});\n`;
};

JS.forBlock['turtle_home'] = function () {
  return 'turtle.home();\n';
};

JS.forBlock['turtle_pen_control'] = function (block) {
  return block.getFieldValue('STATE') === 'UP' ? 'turtle.penup();\n' : 'turtle.pendown();\n';
};

JS.forBlock['turtle_pen_size'] = function (block) {
  const w = JS.valueToCode(block, 'WIDTH', Order.NONE) || '1';
  return `turtle.pensize(${w});\n`;
};

JS.forBlock['turtle_pen_color'] = function (block) {
  const color = JS.valueToCode(block, 'COLOR', Order.NONE) || "'#3B5BDB'";
  return `turtle.pencolor(${color});\n`;
};

JS.forBlock['turtle_fill_color'] = function (block) {
  const color = JS.valueToCode(block, 'COLOR', Order.NONE) || "'#0F9488'";
  return `turtle.fillcolor(${color});\n`;
};

JS.forBlock['turtle_begin_fill'] = function () {
  return 'turtle.beginFill();\n';
};

JS.forBlock['turtle_end_fill'] = function () {
  return 'turtle.endFill();\n';
};

JS.forBlock['turtle_clearscreen'] = function () {
  return 'turtle.clearscreen();\n';
};
