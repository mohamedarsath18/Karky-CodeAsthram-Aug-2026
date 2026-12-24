import { javaGenerator } from '../java.js';
import { Order } from 'blockly/javascript';

function getStatement(generator, block, ...names) {
    for (const name of names) {
        if (block.getInput(name)) {
            return generator.statementToCode(block, name) || '';
        }
    }
    return '';
}

function getValue(generator, block, order, ...names) {
    for (const name of names) {
        if (block.getInput(name)) {
            return generator.valueToCode(block, name, order) || '';
        }
    }
    return '';
}

// Dedicated Java if/else block
javaGenerator.forBlock['java_if_else'] = function (block, generator) {
    const condition = getValue(generator, block, Order.NONE, 'IF0', 'CONDITION', 'COND', 'IF') || 'false';
    const branch = getStatement(generator, block, 'DO0', 'DO', 'STACK', 'BODY');
    return `if (${condition}) {\n${branch}}\n`;
};

// Dedicated Java do-while loop: do { ... } while (condition);
javaGenerator.forBlock['java_do_while'] = function (block, generator) {
    const branch = getStatement(generator, block, 'DO', 'STACK', 'BODY');
    const condition = getValue(generator, block, Order.NONE, 'CONDITION', 'BOOL', 'COND', 'IF') || 'false';
    return `do {\n${branch}} while (${condition});\n`;
};

// Dedicated Java break / continue
javaGenerator.forBlock['java_break_continue'] = function (block, generator) {
    const action = block.getFieldValue('ACTION') === 'CONTINUE' ? 'continue;' : 'break;';
    return `${action}\n`;
};

// If/Else block (generic if_block)
javaGenerator.forBlock['if_block'] = function (block, generator) {
    let code = '';
    let n = 0;

    let conditionCode = getValue(generator, block, Order.NONE, 'IF' + n, 'CONDITION', 'COND') || 'false';
    let branchCode = getStatement(generator, block, 'DO' + n, 'DO', 'STACK');
    code += `if (${conditionCode}) {\n${branchCode}}`;

    const elseIfTotal = Math.max(block.elseIfCount_ || 0, block.elseifCount_ || 0);
    for (n = 1; n <= elseIfTotal || block.getInput('IF' + n); n++) {
        conditionCode = getValue(generator, block, Order.NONE, 'IF' + n, 'CONDITION', 'COND') || 'false';
        branchCode = getStatement(generator, block, 'DO' + n, 'DO', 'STACK');
        code += ` else if (${conditionCode}) {\n${branchCode}}`;
    }

    if (block.hasElse_ || block.elseCount_ || block.getInput('ELSE')) {
        branchCode = getStatement(generator, block, 'ELSE', 'DO_ELSE');
        code += ` else {\n${branchCode}}`;
    }

    return code + '\n';
};

// Conditional expression (control_condition_expr)
javaGenerator.forBlock['control_condition_expr'] = function (block, generator) {
    const OPERATORS = {
        'EQ': ' == ',
        'NEQ': ' != ',
        'LT': ' < ',
        'LTE': ' <= ',
        'GT': ' > ',
        'GTE': ' >= ',
        'IS': ' == ',
        'IS_NOT': ' != '
    };
    const opKey = block.getFieldValue('OP');
    const a = getValue(generator, block, Order.RELATIONAL, 'A', 'LEFT', 'VALUE') || '0';
    const b = getValue(generator, block, Order.RELATIONAL, 'B', 'RIGHT') || '0';

    if (opKey === 'IN') {
        return [`${b}.contains(${a})`, Order.MEMBER];
    } else if (opKey === 'NOT_IN') {
        return [`!${b}.contains(${a})`, Order.LOGICAL_NOT];
    }

    const op = OPERATORS[opKey] || ' == ';
    return [`${a}${op}${b}`, Order.RELATIONAL];
};

// If main (public static void main)
javaGenerator.forBlock['control_if_main'] = function (block, generator) {
    const branch = getStatement(generator, block, 'DO', 'STACK', 'BODY');
    return branch;
};

// Pass/No-op
javaGenerator.forBlock['control_pass_simple'] = function (block, generator) {
    return '// No operation\n';
};

export { javaGenerator };
