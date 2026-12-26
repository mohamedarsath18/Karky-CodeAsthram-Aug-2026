/**
 * Fast client-side static & semantic validator for generated Java programs (Main.java).
 * Catches undeclared identifiers, parameter count mismatches, raw Object method signatures
 * reading out-of-scope variables, obvious out-of-bounds negative indexes, and brace mismatches
 * before worker execution so invalid Java programs never falsely report `Success`.
 */

const JAVA_BUILTINS = new Set([
  'System', 'out', 'err', 'in', 'println', 'print', 'printf',
  'String', 'Integer', 'Double', 'Boolean', 'Character', 'Math', 'Object', 'Void',
  'Scanner', 'ArrayList', 'HashMap', 'HashSet', 'List', 'Map', 'Set', 'Objects',
  'Arrays', 'Collections', 'Collectors', 'IntStream', 'Random', 'MapHelper', 'Locale', 'ROOT', 'isLetter', 'Number',
  'Exception', 'RuntimeException', 'ArithmeticException', 'NullPointerException', 'IndexOutOfBoundsException',
  'Main', 'args', 'true', 'false', 'null', 'this', 'super', 'extends', 'implements', 'var', 'new', 'return',
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue',
  'try', 'catch', 'finally', 'throw', 'throws', 'class', 'public', 'private', 'protected',
  'static', 'final', 'void', 'int', 'double', 'float', 'long', 'boolean', 'char', 'byte', 'short',
  'length', 'size', 'get', 'set', 'add', 'remove', 'contains', 'containsKey', 'containsValue',
  'keySet', 'values', 'put', 'putAll', 'clear', 'isEmpty', 'indexOf', 'lastIndexOf',
  'toUpperCase', 'toLowerCase', 'trim', 'substring', 'split', 'replace', 'equals', 'valueOf',
  'nextLine', 'nextInt', 'nextDouble', 'nextBoolean', 'next', 'asList', 'stream', 'map', 'mapToInt', 'mapToDouble',
  'intValue', 'doubleValue', 'orElse', 'collect',
  'rangeClosed', 'iterate', 'filter', 'boxed', 'join', 'format', 'pow', 'sqrt', 'abs', 'max', 'min',
  'round', 'floor', 'ceil', 'PI', 'E', 'of', 'reverse', 'sort', 'reverseOrder', 'joining', 'toList',
  'parseInt', 'parseDouble', 'toString', 'charAt',
]);

function stripStringsAndComments(source) {
  return String(source || '')
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/.*$/gm, '')
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])'/g, "''");
}

function collectClassMembers(cleanedCode) {
  const names = new Set();
  const classMatches = cleanedCode.matchAll(/\bclass\s+([A-Za-z_]\w*)\b/g);
  for (const m of classMatches) names.add(m[1]);
  return names;
}

function collectDeclaredMethods(cleanedCode) {
  const methods = new Map();
  const sigRx = /(?:public|private|protected|static|final|\s)+([\w<>\[\]]+)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/g;
  for (const m of cleanedCode.matchAll(sigRx)) {
    const returnType = m[1];
    const name = m[2];
    const rawParams = m[3].trim();
    const params = rawParams
      ? rawParams.split(',').map((p) => {
          const parts = p.trim().split(/\s+/);
          return parts[parts.length - 1];
        })
      : [];
    methods.set(name, { returnType, params, argCount: params.length });
  }
  return methods;
}

/**
 * Validates Java source statically and returns diagnostic hints if compilation would fail.
 */
export function validateJavaProgram(source) {
  const raw = String(source || '');
  if (!raw.trim()) {
    return {
      valid: false,
      errors: [{ line: 1, message: 'Program is empty.', hint: 'Snap blocks onto the workspace before clicking Run.' }],
    };
  }

  const errors = [];
  const cleaned = stripStringsAndComments(raw);
  const lines = cleaned.split('\n');

  // 1. Check balanced braces and parentheses
  let braceDepth = 0;
  let parenDepth = 0;
  for (let i = 0; i < lines.length; i++) {
    for (const ch of lines[i]) {
      if (ch === '{') braceDepth++;
      else if (ch === '}') braceDepth--;
      else if (ch === '(') parenDepth++;
      else if (ch === ')') parenDepth--;
      if (braceDepth < 0) {
        errors.push({ line: i + 1, message: 'Unexpected closing brace `}`.', hint: 'Check for an extra `}` or missing `{`.' });
        braceDepth = 0;
      }
      if (parenDepth < 0) {
        errors.push({ line: i + 1, message: 'Unexpected closing parenthesis `)`.', hint: 'Check expression parentheses on this line.' });
        parenDepth = 0;
      }
    }
  }
  if (braceDepth > 0) {
    errors.push({ line: lines.length, message: 'Missing closing brace `}`.', hint: 'A block or method body was not closed properly.' });
  }
  if (parenDepth > 0) {
    errors.push({ line: lines.length, message: 'Missing closing parenthesis `)`.', hint: 'Check condition or method call parentheses.' });
  }

  const declaredClasses = collectClassMembers(cleaned);
  const declaredMethods = collectDeclaredMethods(cleaned);

  // Track scoped declarations stack
  const scopeStack = [new Set([...JAVA_BUILTINS, ...declaredClasses, ...declaredMethods.keys()])];
  const currentScope = () => scopeStack[scopeStack.length - 1];
  const isDeclared = (ident) => {
    for (let s = scopeStack.length - 1; s >= 0; s--) {
      if (scopeStack[s].has(ident)) return true;
    }
    return false;
  };

  // Pre-collect all field declarations inside outer classes
  for (const fieldMatch of cleaned.matchAll(/\b(?:public|private|protected)\s+(?:static\s+)?(?:final\s+)?[\w\[\]]+(?:<[^;{}()]+>)?\s+([A-Za-z_]\w*)\s*(?:=|;)/g)) {
    scopeStack[0].add(fieldMatch[1]);
  }

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('import ') || trimmed.startsWith('package ')) continue;

    // Check negative list/array literal index `.get(-1)` or `[-1]`
    if (/\.get\(\s*-\d+\s*\)|\[\s*-\d+\s*\]/.test(trimmed)) {
      errors.push({
        line: lineNum,
        message: 'Negative index used on Java list or array.',
        hint: 'Java indexes start at 0 up to size - 1 (for the last item, use FROM_END or size - 1).',
      });
    }

    // Open block scope on `{` and bind method/for/catch parameters
    const opens = (trimmed.match(/\{/g) || []).length;
    const closes = (trimmed.match(/\}/g) || []).length;

    const methodHdr = trimmed.match(/^(?:public|private|protected|static|final|\s)+([\w<>\[\]]+)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/);
    if (methodHdr) {
      const mScope = new Set();
      const paramsRaw = methodHdr[3].trim();
      if (paramsRaw) {
        paramsRaw.split(',').forEach((p) => {
          const parts = p.trim().split(/\s+/);
          const pName = parts[parts.length - 1]?.replace(/[\[\]]/g, '');
          if (pName) mScope.add(pName);
        });
      }
      scopeStack.push(mScope);
      continue;
    }

    // Constructor declaration: ClassName(Type param, ...) {
    const ctorHdr = trimmed.match(/^(?:public|private|protected|\s)*([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/);
    if (ctorHdr && declaredClasses.has(ctorHdr[1])) {
      const cScope = new Set();
      if (ctorHdr[2].trim()) {
        ctorHdr[2].split(',').forEach((p) => {
          const parts = p.trim().split(/\s+/);
          const pName = parts[parts.length - 1]?.replace(/[\[\]]/g, '');
          if (pName) cScope.add(pName);
        });
      }
      scopeStack.push(cScope);
      continue;
    }

    // New loop / catch scope
    const forMatch = trimmed.match(/^for\s*\(\s*(?:var|int|double|float|long|String|boolean|Object)\s+([A-Za-z_]\w*)\s*(?:=|:)/);
    const catchMatch = trimmed.match(/\bcatch\s*\(\s*[\w.<>]+\s+([A-Za-z_]\w*)\s*\)/);

    // Typed variable declarations on this line (handles nested generics such as ArrayList<ArrayList<Integer>>)
    const declMatches = [...trimmed.matchAll(/\b(?:var|int|double|float|long|boolean|char|String|Object|ArrayList(?:<[^;=()]+>)?|HashMap(?:<[^;=()]+>)?|HashSet(?:<[^;=()]+>)?|[A-Z][A-Za-z0-9_]*(?:<[^;=()]+>)?)\s+([A-Za-z_]\w*)\b/g)];
    for (const dm of declMatches) {
      currentScope().add(dm[1]);
    }
    const bareVarMatch = trimmed.match(/^var\s+([A-Za-z_]\w*)\s*=/);
    if (bareVarMatch) currentScope().add(bareVarMatch[1]);
    const lambdaParams = [...trimmed.matchAll(/\b([A-Za-z_]\w*)\s*->/g)].map((m) => m[1]);

    // Check right-hand side expressions for undeclared identifiers & method call arity
    if (!/^(?:public\s+)?class\s+/.test(trimmed)) {
      // Check standalone method calls (exclude method declarations & object dot-method calls)
      for (const callM of trimmed.matchAll(/\b([A-Za-z_]\w*)\s*\(([^()]*)\)/g)) {
        const fnName = callM[1];
        const prevCh = callM.index > 0 ? trimmed[callM.index - 1] : '';
        if (prevCh === '.') continue;
        if (declaredMethods.has(fnName) && !trimmed.includes(`${fnName}(${callM[2]}) {`)) {
          const expected = declaredMethods.get(fnName).argCount;
          const rawArgs = callM[2].trim();
          const actual = rawArgs ? rawArgs.split(',').length : 0;
          if (actual !== expected) {
            errors.push({
              line: lineNum,
              message: `Method "${fnName}" expects ${expected} argument${expected === 1 ? '' : 's'}, got ${actual}.`,
              hint: `Pass ${expected} input value${expected === 1 ? '' : 's'} into "${fnName}".`,
            });
          }
        }
      }

      // Check identifier reads: remove property accesses `.prop`, declarations, and literals
      const rhsOnly = trimmed.includes('=')
        ? trimmed.replace(/^(?:(?:[\w\[\]]+(?:<[^;=()]+>)?)\s+)?(?:this\.)?[A-Za-z_]\w*\s*(?:\+|-|\*|\/)?=\s*/, '')
        : trimmed;
      const withoutMembers = rhsOnly.replace(/\.[A-Za-z_]\w*/g, '');
      for (const idM of withoutMembers.matchAll(/\b([A-Za-z_]\w*)\b/g)) {
        const ident = idM[1];
        if (forMatch && forMatch[1] === ident) continue;
        if (catchMatch && catchMatch[1] === ident) continue;
        if (lambdaParams.includes(ident)) continue;
        if (declMatches.some((d) => d[1] === ident)) continue;
        if (!isDeclared(ident)) {
          errors.push({
            line: lineNum,
            message: `Cannot find symbol "${ident}" before it is defined.`,
            hint: `Define "${ident}" above line ${lineNum} or pass it as a method parameter.`,
          });
        }
      }
    }

    for (let o = 0; o < opens; o++) {
      const nextScope = new Set();
      if (forMatch && o === 0) nextScope.add(forMatch[1]);
      if (catchMatch && o === 0) nextScope.add(catchMatch[1]);
      scopeStack.push(nextScope);
    }
    for (let c = 0; c < closes; c++) {
      if (scopeStack.length > 1) scopeStack.pop();
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
