import { javaGenerator } from '../java.js';
import { Order } from 'blockly/javascript';

// Dedicated Java class definition
function formatClassBody(className, rawBody, generator) {
    if (!rawBody || !rawBody.trim()) return '';
    const lines = rawBody.split('\n');
    const memberDeclarations = [];
    const bareStatements = [];
    let braceDepth = 0;

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        if (braceDepth > 0) {
            memberDeclarations.push(line);
        } else if (
            /^(?:public|private|protected|static|final|abstract|\s)*(?:class|interface|enum|[\w<>\[\]]+\s+[a-zA-Z_]\w*\s*[\(=;])/.test(trimmed) ||
            trimmed.startsWith('}') ||
            trimmed.startsWith('{')
        ) {
            memberDeclarations.push(line);
        } else {
            bareStatements.push(line);
        }
        braceDepth += (trimmed.match(/\{/g) || []).length - (trimmed.match(/\}/g) || []).length;
        if (braceDepth < 0) braceDepth = 0;
    }

    let result = '';
    if (memberDeclarations.length > 0) {
        result += memberDeclarations.join('\n') + '\n';
    }
    if (bareStatements.length > 0) {
        const stmtCode = bareStatements.join('\n');
        result += `    public ${className}() {\n${generator.prefixLines(stmtCode, '        ')}\n    }\n`;
    }
    return result;
}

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

// Dedicated Java class definition
javaGenerator.forBlock['java_class_define'] = function (block, generator) {
    const access = block.getFieldValue('ACCESS');
    const accessPrefix = access ? `${access} ` : '';
    const name = block.getFieldValue('NAME') || 'MyClass';
    const body = getStatement(generator, block, 'MEMBERS', 'STACK', 'BODY', 'DO');
    const formattedBody = formatClassBody(name, body, generator);
    return `${accessPrefix}class ${name} {\n${formattedBody}}\n`;
};

// Dedicated Java field definition
javaGenerator.forBlock['java_field_define'] = function (block, generator) {
    const access = block.getFieldValue('ACCESS') || 'private';
    const isStatic = block.getFieldValue('STATIC');
    const staticPrefix = isStatic ? ' static' : '';
    const type = block.getFieldValue('TYPE') || 'int';
    const name = block.getFieldValue('NAME') || 'myField';
    const valInput = block.getInput('VALUE') ? 'VALUE' : (block.getInput('VAL') ? 'VAL' : null);
    const connected = valInput ? block.getInput(valInput)?.connection?.targetBlock?.() : null;
    const defaultVal =
        type === 'String' ? '""' : type === 'boolean' ? 'false' : type === 'double' ? '0.0' : type === 'Object' ? 'null' : '0';
    const value = connected ? (generator.valueToCode(block, valInput, Order.ASSIGNMENT) || defaultVal) : defaultVal;
    return `${access}${staticPrefix} ${type} ${name} = ${value};\n`;
};

function unwrapJavaArgsList(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    const asListMatch = trimmed.match(/^new ArrayList<[^>]*>\(Arrays\.asList\(([\s\S]*)\)\)$/);
    if (asListMatch) return asListMatch[1].trim();
    const listOfMatch = trimmed.match(/^List\.of\(([\s\S]*)\)$/);
    if (listOfMatch) return listOfMatch[1].trim();
    return trimmed;
}

// Dedicated Java object instantiation: new MyClass(args)
javaGenerator.forBlock['java_instantiate'] = function (block, generator) {
    const className = block.getFieldValue('CLASS') || 'MyClass';
    const argsInput = block.getInput('ARGS') ? 'ARGS' : (block.getInput('ARG') ? 'ARG' : null);
    const rawArgs = argsInput ? (generator.valueToCode(block, argsInput, Order.NONE) || '') : '';
    const args = unwrapJavaArgsList(rawArgs);
    return [`new ${className}(${args})`, Order.FUNCTION_CALL];
};

// Class definition (generic)
javaGenerator.forBlock['oop_class'] = function (block, generator) {
    const className = block.getFieldValue('NAME') || 'MyClass';
    let superClass = block.getFieldValue('EXTENDS') || '';
    if (!superClass && block.getInput('BASE')) {
        const rawBase = generator.valueToCode(block, 'BASE', Order.NONE) || '';
        superClass = rawBase.replace(/^["']|["']$/g, '').trim();
    }
    const body = getStatement(generator, block, 'MEMBERS', 'STACK', 'BODY', 'DO');
    const formattedBody = formatClassBody(className, body, generator);

    let code = `class ${className}`;
    if (superClass) {
        code += ` extends ${superClass}`;
    }
    code += ` {\n${formattedBody}}\n`;
    return code;
};

function resolveClassFieldTypes(block) {
    const map = new Map();
    const owner = block?.getSurroundParent?.();
    if (!owner) return map;
    const stack = [owner];
    const seen = new Set();
    while (stack.length) {
        const cur = stack.pop();
        if (!cur || seen.has(cur.id)) continue;
        seen.add(cur.id);
        if (cur.type === 'java_field_define') {
            const fName = cur.getFieldValue?.('NAME');
            const fType = cur.getFieldValue?.('TYPE');
            if (fName && fType) map.set(fName, fType);
        }
        if (cur.type === 'oop_self_set_attribute') {
            const attrName = cur.getFieldValue?.('ATTR');
            const valBlk = cur.getInputTargetBlock?.('VALUE');
            if (attrName && valBlk?.type === 'variables_get') {
                const vName = valBlk.getField?.('VAR')?.getText?.() || valBlk.getFieldValue?.('VAR');
                if (vName && map.has(attrName)) {
                    map.set(vName, map.get(attrName));
                }
            }
        }
        for (const inp of cur.inputList || []) {
            const child = inp.connection?.targetBlock?.();
            if (child) stack.push(child);
        }
        const nxt = cur.getNextBlock?.();
        if (nxt) stack.push(nxt);
    }
    return map;
}

function getParams(block, generator) {
    const fieldTypes = resolveClassFieldTypes(block);
    const args = [];
    let i = 0;
    while (block.getFieldValue('P' + i) || block.getFieldValue('ARG' + i)) {
        const val = block.getFieldValue('P' + i) || block.getFieldValue('ARG' + i);
        if (val) {
            const clean = generator.nameDB_.getName(val, 'VARIABLE');
            const fType = fieldTypes.get(val) || fieldTypes.get(clean) || 'Object';
            args.push(`${fType} ${clean}`);
        }
        i++;
    }
    if (args.length === 0 && block.arguments_ && Array.isArray(block.arguments_)) {
        for (let j = 0; j < block.arguments_.length; j++) {
            const raw = block.arguments_[j];
            const clean = generator.nameDB_.getName(raw, 'VARIABLE');
            const fType = fieldTypes.get(raw) || fieldTypes.get(clean) || 'Object';
            args.push(`${fType} ${clean}`);
        }
    }
    return args;
}

// Constructor
javaGenerator.forBlock['oop_constructor'] = function (block, generator) {
    const parentName = block.getSurroundParent?.()?.getFieldValue?.('NAME');
    const className = block.getFieldValue('CLASS') || parentName || 'MyClass';
    const args = getParams(block, generator);
    const body = getStatement(generator, block, 'STACK', 'BODY', 'DO', 'MEMBERS');
    const code = `    public ${className}(${args.join(', ')}) {\n${generator.prefixLines(body, '    ')}    }\n`;
    return code;
};

// Method definition
javaGenerator.forBlock['oop_method'] = function (block, generator) {
    const methodName = block.getFieldValue('NAME') || 'myMethod';
    const args = getParams(block, generator);
    const body = getStatement(generator, block, 'STACK', 'BODY', 'DO', 'MEMBERS');
    let returnType = block.getFieldValue('RETURN_TYPE') || '';
    if (!returnType) {
        const retMatch = body.match(/\breturn\s+([^;]+);/);
        if (!retMatch) {
            returnType = block.hasReturn_ ? 'Object' : 'void';
        } else {
            const retExpr = retMatch[1].trim();
            if (/^"/.test(retExpr) || /\+\s*"|"[^"]*"\s*\+/.test(retExpr) || /String\.valueOf/.test(retExpr)) {
                returnType = 'String';
            } else if (/^(?:true|false)$/.test(retExpr)) {
                returnType = 'boolean';
            } else if (/[*\/.]|\b(?:Math\.|width|height|gpa|area|radius)\b/.test(retExpr) || /\b(?:area|perimeter)\b/.test(methodName)) {
                returnType = 'double';
            } else if (/[+-]/.test(retExpr)) {
                returnType = 'int';
            } else {
                returnType = 'Object';
            }
        }
    }

    const code = `    public ${returnType} ${methodName}(${args.join(', ')}) {\n${generator.prefixLines(body, '    ')}    }\n`;
    return code;
};

// Super init call
javaGenerator.forBlock['oop_super_init'] = function (block, generator) {
    const args = [];
    let i = 0;
    while (block.getInput('ARG' + i) || block.getInput('ADD' + i)) {
        const inp = block.getInput('ARG' + i) ? ('ARG' + i) : ('ADD' + i);
        args.push(generator.valueToCode(block, inp, Order.NONE) || 'null');
        i++;
    }
    return `super(${args.join(', ')});\n`;
};

// Super method call
javaGenerator.forBlock['oop_super_call'] = function (block, generator) {
    const method = block.getFieldValue('METHOD') || 'method';
    const args = [];
    let i = 0;
    while (block.getInput('ARG' + i) || block.getInput('ADD' + i)) {
        const inp = block.getInput('ARG' + i) ? ('ARG' + i) : ('ADD' + i);
        args.push(generator.valueToCode(block, inp, Order.NONE) || 'null');
        i++;
    }
    if (block.outputConnection) {
        return [`super.${method}(${args.join(', ')})`, Order.MEMBER];
    }
    return `super.${method}(${args.join(', ')});\n`;
};

// Dedicated System.out.println
javaGenerator.forBlock['java_print'] = function (block, generator) {
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
    return `System.out.println(${text});\n`;
};

// Dedicated System.out.printf
javaGenerator.forBlock['java_printf'] = function (block, generator) {
    const format = generator.valueToCode(block, 'FORMAT', Order.NONE) || '""';
    const args = generator.valueToCode(block, 'ARGS', Order.NONE) || '';
    const argsCode = args ? `, ${args}` : '';
    return `System.out.printf(${format}${argsCode});\n`;
};

// Dedicated Scanner init
javaGenerator.forBlock['java_scanner_init'] = function (block, generator) {
    generator.addImport('java.util.Scanner');
    return ['new Scanner(System.in)', Order.FUNCTION_CALL];
};

// Dedicated Scanner read
javaGenerator.forBlock['java_scanner_read'] = function (block, generator) {
    generator.addImport('java.util.Scanner');
    const scanner = generator.valueToCode(block, 'SCANNER', Order.MEMBER) || 'scanner';
    const method = block.getFieldValue('METHOD') || 'nextLine';
    return [`${scanner}.${method}()`, Order.MEMBER];
};

// File I/O - Log statements
javaGenerator.forBlock['essentials_log_info'] = function (block, generator) {
    const msg = generator.valueToCode(block, 'MESSAGE', Order.NONE) || '""';
    return `System.out.println("[INFO] " + ${msg});\n`;
};

javaGenerator.forBlock['essentials_log_warn'] = function (block, generator) {
    const msg = generator.valueToCode(block, 'MESSAGE', Order.NONE) || '""';
    return `System.out.println("[WARN] " + ${msg});\n`;
};

javaGenerator.forBlock['essentials_log_error'] = function (block, generator) {
    const msg = generator.valueToCode(block, 'MESSAGE', Order.NONE) || '""';
    return `System.err.println("[ERROR] " + ${msg});\n`;
};

// Input (Scanner)
javaGenerator.forBlock['essentials_safe_input'] = function (block, generator) {
    const prompt = generator.valueToCode(block, 'PROMPT', Order.NONE) || '""';
    generator.addImport('java.util.Scanner');

    const code = `new Scanner(System.in).nextLine()`;
    return [code, Order.FUNCTION_CALL];
};

javaGenerator.forBlock['essentials_input_raw'] = function (block, generator) {
    generator.addImport('java.util.Scanner');
    return [`new Scanner(System.in).nextLine()`, Order.FUNCTION_CALL];
};

// Error handling - Try/Catch
javaGenerator.forBlock['control_try_except'] = function (block, generator) {
    const tryBranch = (block.getInput('TRY') ? generator.statementToCode(block, 'TRY') : '') ||
      (block.getInput('DO') ? generator.statementToCode(block, 'DO') : '');
    const catchBranch = (block.getInput('EXCEPT') ? generator.statementToCode(block, 'EXCEPT') : '') ||
      (block.getInput('CATCH') ? generator.statementToCode(block, 'CATCH') : '');
    const exceptionType = block.getFieldValue('EXCEPTION') || 'Exception';
    const exceptionVar = generator.nameDB_.getDistinctName('e', 'VARIABLE');

    const code = `try {\n${tryBranch}} catch (${exceptionType} ${exceptionVar}) {\n${catchBranch}}\n`;
    return code;
};

javaGenerator.forBlock['control_try_except_finally'] = function (block, generator) {
    const tryBranch = (block.getInput('TRY') ? generator.statementToCode(block, 'TRY') : '') ||
      (block.getInput('DO') ? generator.statementToCode(block, 'DO') : '');
    const catchBranch = (block.getInput('EXCEPT') ? generator.statementToCode(block, 'EXCEPT') : '') ||
      (block.getInput('CATCH') ? generator.statementToCode(block, 'CATCH') : '');
    const finallyBranch = block.getInput('FINALLY') ? generator.statementToCode(block, 'FINALLY') : '';
    const exceptionType = block.getFieldValue('EXCEPTION') || 'Exception';
    const exceptionVar = generator.nameDB_.getDistinctName('e', 'VARIABLE');

    const code = `try {\n${tryBranch}} catch (${exceptionType} ${exceptionVar}) {\n${catchBranch}} finally {\n${finallyBranch}}\n`;
    return code;
};

javaGenerator.forBlock['control_raise_exception'] = function (block, generator) {
    const exceptionType = block.getFieldValue('EXCEPTION') || 'Exception';
    const message = generator.valueToCode(block, 'MESSAGE', Order.NONE) || '""';
    return `throw new ${exceptionType}(${message});\n`;
};

export { javaGenerator };
