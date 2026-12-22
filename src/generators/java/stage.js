import { javaGenerator } from '../java.js';
import { Order } from 'blockly/javascript';

javaGenerator.forBlock['stage_move_forward'] = () => 'Stage.moveForward();\n';
javaGenerator.forBlock['stage_turn'] = (block) =>
  block.getFieldValue('DIR') === 'RIGHT' ? 'Stage.turnRight();\n' : 'Stage.turnLeft();\n';
javaGenerator.forBlock['stage_path_check'] = (block) => {
  const dir = (block.getFieldValue('DIR') || 'AHEAD').toLowerCase();
  return [`Stage.pathClear("${dir}")`, Order.FUNCTION_CALL];
};
javaGenerator.forBlock['stage_at_goal'] = () => ['Stage.atGoal()', Order.FUNCTION_CALL];
javaGenerator.forBlock['stage_heading'] = (block) =>
  `Stage.fly(${Number(block.getFieldValue('ANGLE') ?? 0)});\n`;
javaGenerator.forBlock['stage_has_item'] = (block) => [
  block.getFieldValue('STATE') === 'MISSING' ? '!Stage.hasBeacon()' : 'Stage.hasBeacon()',
  Order.LOGICAL_NOT,
];
javaGenerator.forBlock['stage_coord'] = (block) => [
  block.getFieldValue('AXIS') === 'Y' ? 'Stage.getY()' : 'Stage.getX()',
  Order.FUNCTION_CALL,
];
javaGenerator.forBlock['stage_play_note'] = (block) =>
  `Stage.playNote("${block.getFieldValue('NOTE') || 'C4'}", ${Number(block.getFieldValue('BEATS') || 1)});\n`;
javaGenerator.forBlock['stage_rest'] = (block) =>
  `Stage.rest(${Number(block.getFieldValue('BEATS') || 0.5)});\n`;
javaGenerator.forBlock['stage_say'] = (block) => {
  const text = javaGenerator.valueToCode(block, 'TEXT', Order.NONE) || '""';
  return `Stage.say(${text});\n`;
};
javaGenerator.forBlock['stage_metric'] = (block) => {
  const label = javaGenerator.valueToCode(block, 'LABEL', Order.NONE) || '"value"';
  const value = javaGenerator.valueToCode(block, 'VALUE', Order.NONE) || '0';
  return `Stage.metric(${label}, ${value});\n`;
};

javaGenerator.forBlock['turtle_move_turn'] = (block) => {
  const dir = block.getFieldValue('DIRECTION');
  const val = javaGenerator.valueToCode(block, 'VALUE', Order.NONE) || '0';
  return `Turtle.${dir.toLowerCase()}(${val});\n`;
};
javaGenerator.forBlock['turtle_goto'] = (block) => {
  const x = javaGenerator.valueToCode(block, 'X', Order.NONE) || '0';
  const y = javaGenerator.valueToCode(block, 'Y', Order.NONE) || '0';
  return `Turtle.goTo(${x}, ${y});\n`;
};
javaGenerator.forBlock['turtle_home'] = () => 'Turtle.home();\n';
javaGenerator.forBlock['turtle_pen_control'] = (block) =>
  block.getFieldValue('STATE') === 'UP' ? 'Turtle.penUp();\n' : 'Turtle.penDown();\n';
javaGenerator.forBlock['turtle_pen_size'] = (block) =>
  `Turtle.penSize(${javaGenerator.valueToCode(block, 'WIDTH', Order.NONE) || '1'});\n`;
javaGenerator.forBlock['turtle_pen_color'] = (block) =>
  `Turtle.penColor(${javaGenerator.valueToCode(block, 'COLOR', Order.NONE) || '"#3B5BDB"'});\n`;
javaGenerator.forBlock['turtle_begin_fill'] = () => 'Turtle.beginFill();\n';
javaGenerator.forBlock['turtle_end_fill'] = () => 'Turtle.endFill();\n';
