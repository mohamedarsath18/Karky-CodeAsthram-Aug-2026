/**
 * Static type & scope inference helper for Java code generation.
 *
 * Scans workspace blocks once before generation so untyped Blockly variables
 * (such as Python/JS `variables_set` or `essentials_var_set`) emit clean,
 * idiomatic Java types (`int`, `double`, `boolean`, `String`, `ArrayList<Object>`,
 * `HashMap<String, Object>`) without duplicate `var` redeclarations.
 */

const TYPE_RANK = {
  unknown: 0,
  int: 1,
  double: 2,
  boolean: 3,
  String: 4,
  'ArrayList<Object>': 5,
  'HashMap<String, Object>': 6,
  'HashSet<Object>': 6,
  Object: 7,
};

function boxJavaType(rawType = 'Object') {
  switch (String(rawType || 'Object').trim()) {
    case 'int':
      return 'Integer';
    case 'double':
    case 'float':
      return 'Double';
    case 'boolean':
      return 'Boolean';
    case 'char':
      return 'Character';
    case 'String':
      return 'String';
    case 'void':
    case 'unknown':
    case '':
      return 'Object';
    default:
      return String(rawType).trim();
  }
}

function unboxJavaType(rawType = 'Object') {
  switch (String(rawType || 'Object').trim()) {
    case 'Integer':
      return 'int';
    case 'Double':
      return 'double';
    case 'Boolean':
      return 'boolean';
    case 'Character':
      return 'char';
    default:
      return String(rawType).trim() || 'Object';
  }
}

function extractArrayListElementType(listType) {
  const m = /^ArrayList<(.+)>$/.exec(String(listType || '').trim());
  return m ? unboxJavaType(m[1]) : 'Object';
}

function mergeJavaTypes(a, b) {
  if (!a || a === 'unknown') return b || 'unknown';
  if (!b || b === 'unknown') return a;
  if (a === b) return a;
  if ((a === 'int' && b === 'double') || (a === 'double' && b === 'int')) {
    return 'double';
  }
  if (a.startsWith('ArrayList<') && b.startsWith('ArrayList<')) {
    if (a === 'ArrayList<Object>') return b;
    if (b === 'ArrayList<Object>') return a;
    return 'ArrayList<Object>';
  }
  if (a.startsWith('HashMap<') && b.startsWith('HashMap<')) {
    return a === b ? a : 'HashMap<String, Object>';
  }
  if (a.startsWith('HashSet<') && b.startsWith('HashSet<')) {
    return a === b ? a : 'HashSet<Object>';
  }
  return 'Object';
}

function inferExpressionType(block, varTypes, visited = new Set()) {
  if (!block || visited.has(block.id)) return 'unknown';
  visited.add(block.id);

  const type = String(block.type || '');

  if (type === 'math_number' || type === 'essentials_num_literal') {
    const raw = String(block.getFieldValue?.('NUM') ?? '0');
    return raw.includes('.') || /[eE]/.test(raw) ? 'double' : 'int';
  }

  if (
    type === 'math_arithmetic' ||
    type === 'essentials_num_arithmetic' ||
    type === 'js_math_arithmetic'
  ) {
    const op = block.getFieldValue?.('OP') || '';
    if (op === 'DIVIDE' || op === '/' || op === 'POWER' || op === '**') {
      return 'double';
    }
    const left = inferExpressionType(block.getInputTargetBlock?.('A'), varTypes, visited);
    const right = inferExpressionType(block.getInputTargetBlock?.('B'), varTypes, visited);
    if (left === 'double' || right === 'double') return 'double';
    if (left === 'String' || right === 'String') return 'String';
    return 'int';
  }

  if (type === 'essentials_math_unary' || type === 'math_single') {
    const op = block.getFieldValue?.('OP') || '';
    if (op === 'SQRT' || op === 'SIN' || op === 'COS' || op === 'TAN' || op === 'LOG' || op === 'LN' || op === 'EXP') {
      return 'double';
    }
    return inferExpressionType(block.getInputTargetBlock?.('NUM'), varTypes, visited) || 'double';
  }

  if (type === 'essentials_num_random' || type === 'math_random_int') {
    return block.getFieldValue?.('MODE') === 'FLOAT' ? 'double' : 'int';
  }
  if (type === 'math_random_float' || type === 'java_math_pow' || type === 'java_math_sqrt') {
    return 'double';
  }
  if (type === 'essentials_num_minmax' || type === 'essentials_num_clamp' || type === 'math_ops_multi') {
    const aType = inferExpressionType(block.getInputTargetBlock?.('A') || block.getInputTargetBlock?.('NUM'), varTypes, visited);
    const bType = inferExpressionType(block.getInputTargetBlock?.('B'), varTypes, visited);
    return aType === 'double' || bType === 'double' ? 'double' : 'int';
  }

  if (
    type === 'text' ||
    type === 'text_literal' ||
    type === 'text_multiline' ||
    type === 'text_concat' ||
    type === 'text_join' ||
    type === 'text_format' ||
    type === 'text_transform' ||
    type === 'text_replace' ||
    type === 'text_substring' ||
    type === 'text_escape_char' ||
    type === 'text_newline' ||
    type === 'text_tab' ||
    type === 'essentials_safe_input' ||
    type === 'essentials_input_raw' ||
    type === 'js_prompt_input' ||
    type === 'java_scanner_read'
  ) {
    if (type === 'java_scanner_read') {
      const readType = block.getFieldValue?.('TYPE') || 'String';
      if (readType === 'int') return 'int';
      if (readType === 'double') return 'double';
      if (readType === 'boolean') return 'boolean';
    }
    return 'String';
  }

  if (
    type === 'text_length' ||
    type === 'lists_length' ||
    type === 'essentials_list_index_of' ||
    type === 'js_array_length' ||
    type === 'java_array_length' ||
    type === 'java_arraylist_size'
  ) {
    return 'int';
  }

  if (type === 'essentials_list_op') {
    const op = block.getFieldValue?.('OP') || 'LENGTH';
    return op === 'LENGTH' ? 'int' : 'ArrayList<Object>';
  }

  if (
    type === 'logic_boolean' ||
    type === 'essentials_bool_literal' ||
    type === 'essentials_bool_true' ||
    type === 'essentials_bool_false' ||
    type === 'logic_compare' ||
    type === 'essentials_compare' ||
    type === 'js_logic_compare' ||
    type === 'logic_operation' ||
    type === 'control_logical_combine' ||
    type === 'js_logic_operation' ||
    type === 'logic_negate' ||
    type === 'essentials_in_check' ||
    type === 'text_is_empty' ||
    type === 'lists_isEmpty' ||
    type === 'js_array_includes' ||
    type === 'java_string_contains' ||
    type.startsWith('stage_path_check') ||
    type === 'stage_at_goal' ||
    type === 'stage_has_item'
  ) {
    return 'boolean';
  }

  if (
    type === 'essentials_list_create' ||
    type === 'lists_create_with' ||
    type === 'essentials_list_from_range' ||
    type === 'essentials_list_slice' ||
    type === 'js_array_create' ||
    type === 'js_array_map_filter' ||
    type === 'java_arraylist_create' ||
    type === 'text_split_join'
  ) {
    if (type === 'java_arraylist_create') {
      const elem = boxJavaType(block.getFieldValue?.('TYPE') || 'String');
      return `ArrayList<${elem}>`;
    }
    if (type === 'lists_create_with' || type === 'essentials_list_create') {
      const itemCount =
        block.itemCount_ !== undefined ? block.itemCount_ : (block.inputList ? block.inputList.length : 0);
      let commonElem = null;
      for (let i = 0; i < itemCount; i++) {
        const elemBlock = block.getInputTargetBlock?.(`ADD${i}`) || block.getInputTargetBlock?.(`ITEM${i}`);
        if (!elemBlock) continue;
        const elemType = inferExpressionType(elemBlock, varTypes, visited);
        if (!elemType || elemType === 'unknown' || elemType === 'Object') {
          commonElem = 'Object';
          break;
        }
        const boxed = boxJavaType(elemType);
        if (!commonElem) {
          commonElem = boxed;
        } else if (commonElem !== boxed) {
          if ((commonElem === 'Integer' && boxed === 'Double') || (commonElem === 'Double' && boxed === 'Integer')) {
            commonElem = 'Double';
          } else {
            commonElem = 'Object';
            break;
          }
        }
      }
      return `ArrayList<${commonElem || 'Object'}>`;
    }
    if (type === 'essentials_list_from_range') {
      return 'ArrayList<Integer>';
    }
    if (type === 'text_split_join') {
      return block.getFieldValue?.('MODE') === 'JOIN' ? 'String' : 'ArrayList<String>';
    }
    return 'ArrayList<Object>';
  }

  if (type === 'java_arraylist_get' || type === 'essentials_list_get' || type === 'lists_getIndex') {
    const mode = type === 'lists_getIndex' ? block.getFieldValue?.('MODE') || 'GET' : 'GET';
    if (mode === 'REMOVE') return 'unknown';
    const listTarget = block.getInputTargetBlock?.('LIST') || block.getInputTargetBlock?.('VALUE');
    const listType = inferExpressionType(listTarget, varTypes, visited);
    return extractArrayListElementType(listType);
  }

  if (type === 'control_math_stats') {
    const mode = block.getFieldValue?.('OP') || block.getFieldValue?.('MODE') || 'SUM';
    return mode === 'MEAN' || mode === 'AVERAGE' ? 'double' : 'int';
  }

  if (
    type === 'essentials_dict_create' ||
    type === 'dicts_create_with' ||
    type === 'js_object_create' ||
    type === 'js_map_create' ||
    type === 'java_hashmap_create'
  ) {
    if (type === 'java_hashmap_create') {
      const kType = boxJavaType(block.getFieldValue?.('KEY_TYPE') || 'String');
      const vType = boxJavaType(block.getFieldValue?.('VAL_TYPE') || 'String');
      return `HashMap<${kType}, ${vType}>`;
    }
    return 'HashMap<String, Object>';
  }

  if (type === 'java_hashset_create' || type === 'essentials_set_create') {
    if (type === 'java_hashset_create') {
      const sType = boxJavaType(block.getFieldValue?.('TYPE') || 'String');
      return `HashSet<${sType}>`;
    }
    return 'HashSet<Object>';
  }

  if (type === 'java_instantiate' || type === 'js_instantiate') {
    return block.getFieldValue?.('CLASS') || 'Object';
  }

  if (type === 'essentials_cast' || type === 'java_type_cast') {
    const castTo = String(block.getFieldValue?.('TYPE') || '');
    if (castTo === 'INT' || castTo === 'int') return 'int';
    if (castTo === 'FLOAT' || castTo === 'double') return 'double';
    if (castTo === 'BOOL' || castTo === 'boolean') return 'boolean';
    if (castTo === 'STR' || castTo === 'String') return 'String';
  }

  if (type === 'js_type_convert') {
    const conv = block.getFieldValue?.('TYPE') || 'Number';
    if (conv === 'String') return 'String';
    if (conv === 'Boolean') return 'boolean';
    if (conv === 'parseInt') return 'int';
    return 'double';
  }

  if (type === 'variables_get' || type === 'essentials_var_get') {
    const varName = resolveBlockVarName(block);
    return varTypes.get(varName) || 'unknown';
  }

  return 'unknown';
}

export function resolveBlockVarName(block, generator = null) {
  if (!block) return 'x';
  const varId = block.getFieldValue?.('VAR');
  if (generator?.getVariableName && varId) {
    return generator.getVariableName(varId);
  }
  const field = block.getField?.('VAR');
  const text = field?.getText?.();
  if (text) return text.replace(/[^\w$]/g, '_') || 'x';
  return String(varId || 'x').replace(/[^\w$]/g, '_') || 'x';
}

const PROC_DEF_TYPES = new Set([
  'procedures_defnoreturn',
  'procedures_defreturn',
  'essentials_function_def',
  'java_method_def',
]);

const CLASS_DEF_TYPES = new Set(['oop_class', 'java_class_define']);

const SET_VAR_TYPES = new Set([
  'variables_set',
  'essentials_var_set',
  'js_var_let',
  'js_var_const',
  'js_var_assign',
  'java_var_declare',
  'java_constant',
  'math_change',
]);

const GET_VAR_TYPES = new Set(['variables_get', 'essentials_var_get']);

function collectProcParamNames(block) {
  if (Array.isArray(block.argumentVarModels_) && block.argumentVarModels_.length > 0) {
    return new Set(block.argumentVarModels_.map((m) => m.name || m.getName?.()).filter(Boolean));
  }
  return new Set(block.getVars ? block.getVars() : (block.arguments_ || []));
}

function walkBlockTree(root, visitor, seen = new Set()) {
  if (!root || seen.has(root.id)) return;
  seen.add(root.id);
  visitor(root);
  for (const input of root.inputList || []) {
    const child = input.connection?.targetBlock?.();
    if (child) walkBlockTree(child, visitor, seen);
  }
  const next = root.getNextBlock?.() || root.nextConnection?.targetBlock?.();
  if (next) walkBlockTree(next, visitor, seen);
}

function walkExprVars(exprRoot, visitor, seen = new Set()) {
  if (!exprRoot || seen.has(exprRoot.id)) return;
  seen.add(exprRoot.id);
  visitor(exprRoot);
  for (const input of exprRoot.inputList || []) {
    const child = input.connection?.targetBlock?.();
    if (child) walkExprVars(child, visitor, seen);
  }
}

/**
 * Analyzes all assignment/mutation blocks in a Blockly workspace and computes
 * stable Java variable types, cross-method shared static fields, call-site parameter types,
 * and branch-hoisted main variables.
 */
export function analyzeWorkspaceForJava(workspace, generator = null) {
  const varTypes = new Map();
  const sharedVars = new Set();
  const branchHoistedVars = new Set();
  const procParamTypes = new Map();

  if (!workspace || typeof workspace.getAllBlocks !== 'function') {
    return { varTypes, sharedVars, branchHoistedVars, procParamTypes, defaultForType };
  }

  const blocks = workspace.getAllBlocks(false) || [];

  // Two refinement passes resolve chained variable dependencies (e.g. a = 5; b = a * 2.5)
  for (let pass = 0; pass < 2; pass++) {
    for (const block of blocks) {
      const t = block?.type || '';
      if (t === 'variables_set' || t === 'essentials_var_set' || t === 'js_var_let' || t === 'js_var_const' || t === 'js_var_assign') {
        const name = resolveBlockVarName(block, generator);
        const valBlock = block.getInputTargetBlock?.('VALUE') || block.getInputTargetBlock?.('VAL');
        const inferred = inferExpressionType(valBlock, varTypes);
        const nextType = mergeJavaTypes(varTypes.get(name), inferred);
        if (nextType !== 'unknown' || !varTypes.has(name)) {
          varTypes.set(name, nextType === 'unknown' ? 'Object' : nextType);
        }
      } else if (t === 'java_var_declare' || t === 'java_constant') {
        const name = resolveBlockVarName(block, generator);
        const declared = block.getFieldValue?.('TYPE') || 'Object';
        varTypes.set(name, declared === 'var' ? 'Object' : declared);
      } else if (t === 'math_change') {
        const name = resolveBlockVarName(block, generator);
        const delta = inferExpressionType(block.getInputTargetBlock?.('DELTA'), varTypes);
        const cur = varTypes.get(name);
        varTypes.set(name, cur === 'double' || delta === 'double' ? 'double' : 'int');
      } else if (t === 'controls_for' || t === 'js_for_loop' || t === 'java_for_loop') {
        const name = resolveBlockVarName(block, generator);
        if (!varTypes.has(name)) varTypes.set(name, 'int');
      }
    }

    // Call-site argument inference for procedures
    for (const block of blocks) {
      if (block?.type === 'procedures_callnoreturn' || block?.type === 'procedures_callreturn') {
        const fnName = block.getFieldValue?.('NAME') || '';
        if (!fnName) continue;
        const pList = procParamTypes.get(fnName) || [];
        const argCount = Array.isArray(block.arguments_) ? block.arguments_.length : 0;
        for (let i = 0; i < argCount; i++) {
          const argBlock = block.getInputTargetBlock?.('ARG' + i);
          const inferred = inferExpressionType(argBlock, varTypes);
          if (inferred && inferred !== 'unknown') {
            pList[i] = mergeJavaTypes(pList[i], inferred);
          }
        }
        procParamTypes.set(fnName, pList);
      }
    }
  }

  for (const [k, v] of varTypes.entries()) {
    if (!v || v === 'unknown') {
      varTypes.set(k, 'Object');
    }
  }

  // Detect shared variables used across main() and procedures (promote to private static fields)
  const topBlocks = workspace.getTopBlocks?.(false) || [];
  const mainRefs = new Set();
  const procNonParamRefs = new Set();
  const rootDeclaredInMain = new Set();
  const branchVarOrigins = new Map(); // varName -> Set(branchOwnerId)
  const outsideBranchReads = new Set();

  for (const root of topBlocks) {
    if (CLASS_DEF_TYPES.has(root?.type)) continue;
    if (PROC_DEF_TYPES.has(root?.type)) {
      const params = collectProcParamNames(root);
      walkBlockTree(root, (b) => {
        if (SET_VAR_TYPES.has(b.type) || GET_VAR_TYPES.has(b.type)) {
          const vName = resolveBlockVarName(b, generator);
          if (!params.has(vName)) procNonParamRefs.add(vName);
        }
      });
      continue;
    }

    // Main top-level statement chain
    let cur = root;
    while (cur) {
      if (SET_VAR_TYPES.has(cur.type)) {
        const vName = resolveBlockVarName(cur, generator);
        rootDeclaredInMain.add(vName);
        mainRefs.add(vName);
        for (const inp of cur.inputList || []) {
          if (inp.type === 1 /* VALUE_INPUT */ || !inp.connection) continue;
        }
      }
      for (const inp of cur.inputList || []) {
        const child = inp.connection?.targetBlock?.();
        if (!child) continue;
        // Value inputs on current statement
        if (child.outputConnection) {
          walkExprVars(child, (eb) => {
            if (GET_VAR_TYPES.has(eb.type)) {
              const vName = resolveBlockVarName(eb, generator);
              mainRefs.add(vName);
              outsideBranchReads.add(vName);
            }
          });
        } else {
          // Statement branch inside if/for/while: track branch-local assignments
          const branchId = `${cur.id}:${inp.name}`;
          walkBlockTree(child, (bb) => {
            if (SET_VAR_TYPES.has(bb.type)) {
              const vName = resolveBlockVarName(bb, generator);
              mainRefs.add(vName);
              if (!branchVarOrigins.has(vName)) branchVarOrigins.set(vName, new Set());
              branchVarOrigins.get(vName).add(branchId);
            } else if (GET_VAR_TYPES.has(bb.type)) {
              const vName = resolveBlockVarName(bb, generator);
              mainRefs.add(vName);
              if (!branchVarOrigins.has(vName)) branchVarOrigins.set(vName, new Set());
              branchVarOrigins.get(vName).add(branchId);
            }
          });
        }
      }
      cur = cur.getNextBlock?.() || cur.nextConnection?.targetBlock?.();
    }
  }

  for (const name of procNonParamRefs) {
    if (mainRefs.has(name) && varTypes.has(name)) {
      sharedVars.add(name);
    }
  }

  for (const [vName, branches] of branchVarOrigins.entries()) {
    if (
      !sharedVars.has(vName) &&
      !rootDeclaredInMain.has(vName) &&
      varTypes.has(vName) &&
      (branches.size > 1 || outsideBranchReads.has(vName))
    ) {
      branchHoistedVars.add(vName);
    }
  }

  return { varTypes, sharedVars, branchHoistedVars, procParamTypes, defaultForType };
}

export function defaultForType(javaType) {
  if (typeof javaType === 'string') {
    if (javaType.startsWith('ArrayList<')) return 'new ArrayList<>()';
    if (javaType.startsWith('HashMap<')) return 'new HashMap<>()';
    if (javaType.startsWith('HashSet<')) return 'new HashSet<>()';
  }
  switch (javaType) {
    case 'int':
      return '0';
    case 'double':
      return '0.0';
    case 'boolean':
      return 'false';
    case 'String':
      return '""';
    default:
      return 'null';
  }
}
