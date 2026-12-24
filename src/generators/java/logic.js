import { javaGenerator } from '../java.js';
import { Order } from 'blockly/javascript';

// Boolean literals
javaGenerator.forBlock['essentials_bool_true'] = function (block, generator) {
    return ['true', Order.ATOMIC];
};

javaGenerator.forBlock['essentials_bool_false'] = function (block, generator) {
    return ['false', Order.ATOMIC];
};

// Logical AND
javaGenerator.forBlock['essentials_logic_and'] = function (block, generator) {
    const a = generator.valueToCode(block, 'A', Order.LOGICAL_AND) || 'false';
    const b = generator.valueToCode(block, 'B', Order.LOGICAL_AND) || 'false';
    return [a + ' && ' + b, Order.LOGICAL_AND];
};

// Logical OR
javaGenerator.forBlock['essentials_logic_or'] = function (block, generator) {
    const a = generator.valueToCode(block, 'A', Order.LOGICAL_OR) || 'false';
    const b = generator.valueToCode(block, 'B', Order.LOGICAL_OR) || 'false';
    return [a + ' || ' + b, Order.LOGICAL_OR];
};

// Logical NOT
javaGenerator.forBlock['essentials_logic_not'] = function (block, generator) {
    const bInput = block.getInput('BOOL') ? 'BOOL' : (block.getInput('VALUE') ? 'VALUE' : null);
    const value = bInput ? (generator.valueToCode(block, bInput, Order.LOGICAL_NOT) || 'false') : 'false';
    return ['!' + value, Order.LOGICAL_NOT];
};

// Comparison (equals, not equals, relational)
javaGenerator.forBlock['essentials_compare'] = function (block, generator) {
    const OPERATORS = {
        'EQ': ' == ',
        'NEQ': ' != ',
        'LT': ' < ',
        'LTE': ' <= ',
        'GT': ' > ',
        'GTE': ' >= '
    };
    const opKey = block.getFieldValue('OP') || 'EQ';
    const operator = OPERATORS[opKey] || ' == ';
    const a = generator.valueToCode(block, 'A', Order.EQUALITY) || 'null';
    const b = generator.valueToCode(block, 'B', Order.EQUALITY) || 'null';
    if (opKey === 'EQ' || opKey === 'NEQ') {
        const aType = generator.javaTypeInfo_?.varTypes?.get(a.trim());
        const bType = generator.javaTypeInfo_?.varTypes?.get(b.trim());
        const looksStringOrObj =
            /^"[\s\S]*"$/.test(a.trim()) ||
            /^"[\s\S]*"$/.test(b.trim()) ||
            aType === 'String' ||
            bType === 'String' ||
            aType === 'Object' ||
            bType === 'Object';
        if (looksStringOrObj) {
            generator.addImport?.('java.util.Objects');
            const eqExpr = `Objects.equals(${a}, ${b})`;
            return [opKey === 'NEQ' ? `!${eqExpr}` : eqExpr, Order.FUNCTION_CALL];
        }
    }
    return [a + operator + b, Order.EQUALITY];
};

// In operator (contains)
javaGenerator.forBlock['essentials_in_operator'] = function (block, generator) {
    const itemInput = block.getInput('ITEM') ? 'ITEM' : (block.getInput('MEMBER') ? 'MEMBER' : (block.getInput('ELEMENT') ? 'ELEMENT' : (block.getInput('A') ? 'A' : null)));
    const item = itemInput ? (generator.valueToCode(block, itemInput, Order.NONE) || '""') : '""';
    const collInput = block.getInput('COLLECTION') ? 'COLLECTION' : (block.getInput('LIST') ? 'LIST' : (block.getInput('CONTAINER') ? 'CONTAINER' : (block.getInput('B') ? 'B' : null)));
    const collection = collInput ? (generator.valueToCode(block, collInput, Order.MEMBER) || '""') : '""';

    const code = `${collection}.contains(${item})`;
    return [code, Order.MEMBER];
};

// Not in operator
javaGenerator.forBlock['essentials_not_in_operator'] = function (block, generator) {
    const itemInput = block.getInput('ITEM') ? 'ITEM' : (block.getInput('MEMBER') ? 'MEMBER' : (block.getInput('ELEMENT') ? 'ELEMENT' : (block.getInput('A') ? 'A' : null)));
    const item = itemInput ? (generator.valueToCode(block, itemInput, Order.NONE) || '""') : '""';
    const collInput = block.getInput('COLLECTION') ? 'COLLECTION' : (block.getInput('LIST') ? 'LIST' : (block.getInput('CONTAINER') ? 'CONTAINER' : (block.getInput('B') ? 'B' : null)));
    const collection = collInput ? (generator.valueToCode(block, collInput, Order.MEMBER) || '""') : '""';
    const code = `!${collection}.contains(${item})`;
    return [code, Order.LOGICAL_NOT];
};

// Ternary operator
javaGenerator.forBlock['essentials_ternary'] = function (block, generator) {
    const condInput = block.getInput('CONDITION') ? 'CONDITION' : (block.getInput('IF') ? 'IF' : null);
    const condition = condInput ? (generator.valueToCode(block, condInput, Order.CONDITIONAL) || 'false') : 'false';
    const tInput = block.getInput('TRUE') ? 'TRUE' : (block.getInput('THEN') ? 'THEN' : null);
    const trueValue = tInput ? (generator.valueToCode(block, tInput, Order.CONDITIONAL) || 'null') : 'null';
    const fInput = block.getInput('FALSE') ? 'FALSE' : (block.getInput('ELSE') ? 'ELSE' : null);
    const falseValue = fInput ? (generator.valueToCode(block, fInput, Order.CONDITIONAL) || 'null') : 'null';
    const code = `(${condition}) ? ${trueValue} : ${falseValue}`;
    return [code, Order.CONDITIONAL];
};

// Assert
javaGenerator.forBlock['essentials_assert'] = function (block, generator) {
    const condInput = block.getInput('CONDITION') ? 'CONDITION' : (block.getInput('IF') ? 'IF' : null);
    const condition = condInput ? (generator.valueToCode(block, condInput, Order.NONE) || 'true') : 'true';
    const msgInput = block.getInput('MESSAGE') ? 'MESSAGE' : (block.getInput('MSG') ? 'MSG' : null);
    const message = msgInput ? generator.valueToCode(block, msgInput, Order.NONE) : null;

    if (message) {
        return `assert ${condition} : ${message};\n`;
    }
    return `assert ${condition};\n`;
};

// Additional logic control blocks
javaGenerator.forBlock['control_match'] = function (block, generator) {
    const vInput = block.getInput('VALUE') ? 'VALUE' : (block.getInput('EXPR') ? 'EXPR' : null);
    const val = vInput ? (generator.valueToCode(block, vInput, Order.NONE) || 'null') : 'null';
    if (block.getInput('CASES')) {
        const cases = generator.statementToCode(block, 'CASES') || '';
        return `switch (${val}) {\n${cases}}\n`;
    }
    let code = `switch (${val}) {\n`;
    for (let i = 0; i < (block.caseCount_ || 0); i++) {
        const cIn = block.getInput('CASE' + i) ? 'CASE' + i : (block.getInput('VAL' + i) ? 'VAL' + i : null);
        const sIn = block.getInput('DO' + i) ? 'DO' + i : (block.getInput('STACK' + i) ? 'STACK' + i : null);
        const caseVal = cIn ? (generator.valueToCode(block, cIn, Order.NONE) || '0') : '0';
        const caseBody = sIn ? generator.statementToCode(block, sIn) : '';
        code += `    case ${caseVal}:\n${generator.prefixLines(caseBody, '        ')}        break;\n`;
    }
    if (block.defaultCount_) {
        const dIn = block.getInput('DEFAULT') ? 'DEFAULT' : (block.getInput('ELSE') ? 'ELSE' : null);
        const defBody = dIn ? generator.statementToCode(block, dIn) : '';
        code += `    default:\n${generator.prefixLines(defBody, '        ')}        break;\n`;
    }
    code += '}\n';
    return code;
};

javaGenerator.forBlock['control_logical_combine'] = function (block, generator) {
    const op = block.getFieldValue('LOGICAL_OP') || block.getFieldValue('OP') || 'AND';
    if (block.getInput('LEFT') || block.getInput('A')) {
        const lIn = block.getInput('LEFT') ? 'LEFT' : 'A';
        const left = generator.valueToCode(block, lIn, Order.LOGICAL_AND) || 'false';
        if (op === 'NOT') return [`!(${left})`, Order.LOGICAL_NOT];
        const rIn = block.getInput('RIGHT') ? 'RIGHT' : (block.getInput('B') ? 'B' : null);
        const right = rIn ? (generator.valueToCode(block, rIn, Order.LOGICAL_AND) || 'false') : 'false';
        const sep = op === 'OR' ? ' || ' : ' && ';
        return [`(${left}${sep}${right})`, Order.LOGICAL_AND];
    }
    const elements = [];
    let i = 0;
    while (block.getInput('ITEM' + i) || block.getInput('ADD' + i)) {
        const inp = block.getInput('ITEM' + i) ? ('ITEM' + i) : ('ADD' + i);
        elements.push(generator.valueToCode(block, inp, Order.NONE) || 'false');
        i++;
    }
    const sep = op === 'OR' ? ' || ' : ' && ';
    if (elements.length === 0) return ['true', Order.ATOMIC];
    return [elements.join(sep), Order.LOGICAL_AND];
};

javaGenerator.forBlock['control_if_truthy'] = function (block, generator) {
    const vInput = block.getInput('VALUE') ? 'VALUE' : (block.getInput('VAL') ? 'VAL' : (block.getInput('EXPR') ? 'EXPR' : null));
    const val = vInput ? (generator.valueToCode(block, vInput, Order.NONE) || 'false') : 'false';
    const branch = (block.getInput('DO') ? generator.statementToCode(block, 'DO') : (block.getInput('STACK') ? generator.statementToCode(block, 'STACK') : '')) || '';
    return `if (${val} != null && !Boolean.FALSE.equals(${val})) {\n${branch}}\n`;
};

export { javaGenerator };
