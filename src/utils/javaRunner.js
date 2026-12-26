// src/utils/javaRunner.js

/**
 * Advanced Client-Side Java Transpiler & Execution Engine.
 * Transpiles generated Java code into executable JavaScript, capturing console output
 * (System.out.println/print/printf), evaluating all arithmetic/logical operators,
 * control structures (if/else, for, foreach, while, do-while), native arrays, ArrayList,
 * HashMap, HashSet, OOP Classes/Methods, and Math utilities cleanly.
 */

import { escapeHtml } from './sanitizeHtml.js';
import { validateJavaProgram } from './javaValidator.js';

const EXECUTION_TIMEOUT_MS = 5000;
const MAX_OUTPUT_LINES = 500;

/**
 * Transpiles generated Java code into executable JavaScript code.
 */
export function transpileJavaToJS(javaCode) {
  let js = javaCode;

  // 1. Strip package/import statements
  js = js.replace(/^(?:\s*)import\s+[^;]+;/gm, '');
  js = js.replace(/^(?:\s*)package\s+[^;]+;/gm, '');

  // 2. Strip generic type parameters (including nested generics like ArrayList<ArrayList<Integer>>)
  for (let pass = 0; pass < 4; pass++) {
    const next = js.replace(/\b(new\s+[A-Za-z0-9_.]+|ArrayList|HashMap|HashSet|List|Map|Set|Collection|Iterable)\s*<[^<>]*>/g, '$1');
    if (next === js) break;
    js = next;
  }
  js = js.replace(/Map\.of/g, 'MapHelper.of');

  // 3. Extract main method statements using exact brace matching
  let mainStatements = '';
  const mainHeaderMatch = js.match(/public\s+static\s+void\s+main\s*\(\s*String\s*\[\s*\]\s*\w*\s*\)\s*\{/);
  if (mainHeaderMatch) {
    const headerIndex = js.indexOf(mainHeaderMatch[0]);
    const startBraceIndex = headerIndex + mainHeaderMatch[0].length - 1;
    let depth = 1;
    let endBraceIndex = -1;
    for (let i = startBraceIndex + 1; i < js.length; i++) {
      if (js[i] === '{') depth++;
      else if (js[i] === '}') {
        depth--;
        if (depth === 0) {
          endBraceIndex = i;
          break;
        }
      }
    }
    if (endBraceIndex !== -1) {
      mainStatements = js.slice(startBraceIndex + 1, endBraceIndex);
      js = js.slice(0, headerIndex) + js.slice(endBraceIndex + 1);
    }
  }

  // 4. Remove Main class wrapper: `public class Main {` ... `}`
  const mainClassHeaderMatch = js.match(/(?:public\s+)?class\s+Main\s*\{/);
  if (mainClassHeaderMatch) {
    const classHeaderIdx = js.indexOf(mainClassHeaderMatch[0]);
    const startBraceIdx = classHeaderIdx + mainClassHeaderMatch[0].length - 1;
    let depth = 1;
    let endBraceIdx = -1;
    for (let i = startBraceIdx + 1; i < js.length; i++) {
      if (js[i] === '{') depth++;
      else if (js[i] === '}') {
        depth--;
        if (depth === 0) {
          endBraceIdx = i;
          break;
        }
      }
    }
    if (endBraceIdx !== -1) {
      const classInner = js.slice(startBraceIdx + 1, endBraceIdx);
      js = js.slice(0, classHeaderIdx) + classInner + js.slice(endBraceIdx + 1);
    }
  }

  // 5. Convert outer classes: `public class Calculator` -> `class Calculator`
  js = js.replace(/public\s+class\s+([a-zA-Z_]\w*)/g, 'class $1');

  // 6. Convert standalone top-level methods: `public static int myMethod(int x)` -> `function myMethod(x)`
  js = js.replace(/(?:public|private|protected|static|\s)+(?:[\w<>\[\]]+\s+)+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*\{/g, (match, mName, params) => {
    if (['if', 'while', 'for', 'switch', 'catch', 'class', 'function'].includes(mName)) return match;
    const cleanParams = params.split(',').map(p => p.trim().split(/\s+/).pop()).filter(Boolean).join(', ');
    return `function ${mName}(${cleanParams}) {`;
  });

  // 7. Convert methods & constructors inside outer classes cleanly using balanced braces
  let transformed = '';
  let scanIdx = 0;
  const classRe = /\bclass\s+([a-zA-Z_]\w*)(?:\s+extends\s+[a-zA-Z_]\w*)?\s*\{/g;
  let cm;
  while ((cm = classRe.exec(js)) !== null) {
    transformed += js.slice(scanIdx, cm.index);
    const openBrace = cm.index + cm[0].length - 1;
    const closeBrace = extractBalancedGroup(js, openBrace, '{', '}');
    if (closeBrace === -1) {
      transformed += js.slice(cm.index);
      scanIdx = js.length;
      break;
    }
    const className = cm[1];
    const head = js.slice(cm.index, openBrace + 1);
    let body = js.slice(openBrace + 1, closeBrace - 1);
    const hasExtends = /\bextends\s+[A-Za-z_]\w*\b/.test(head);
    const hasSuperCall = /\bsuper\s*\(/.test(body);
    body = body.replace(/function\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*\{/g, (_, mName, params) => {
      if (mName === className) return `constructor(${params}) {${hasExtends && !hasSuperCall ? ' super();' : ''}`;
      return `${mName}(${params}) {`;
    });
    const ctorRx = new RegExp(`(?:public|private|protected|static|\\s)*\\b${className}\\s*\\(([^)]*)\\)\\s*\\{`, 'g');
    body = body.replace(ctorRx, (_, params) => {
      const cleanParams = params.split(',').map(p => p.trim().split(/\s+/).pop()).filter(Boolean).join(', ');
      return `constructor(${cleanParams}) {${hasExtends && !hasSuperCall ? ' super();' : ''}`;
    });
    // Strip Java access/type modifiers from class field declarations (`private double width = 0.0;` -> `width = 0.0;`)
    body = body.replace(
      /^(\s*)(?:(?:public|private|protected)\s+)?(?:static\s+)?(?:final\s+)?(?:var|int|double|float|long|short|byte|boolean|char|String|Object|ArrayList|HashMap|HashSet|List|Map|Set|[A-Z]\w*)(?:<[^>]+>)?\s+([a-zA-Z_]\w*)\s*(=|;)/gm,
      (match, indent, fName, suffix) => {
        if (['return', 'if', 'while', 'for', 'let', 'const', 'var', 'function', 'class', 'switch', 'break', 'continue'].includes(fName)) return match;
        return `${indent}${fName}${suffix === '=' ? ' =' : ';'}`;
      }
    );
    transformed += `${head}${body}}`;
    scanIdx = closeBrace;
    classRe.lastIndex = closeBrace;
  }
  js = transformed + js.slice(scanIdx);

  // Append main body statements at the bottom of JS script
  js = js + '\n' + mainStatements;

  // 8. Convert Java enhanced foreach loop FIRST: `for (var item : list)` / `for (String item : list)` -> `for (let item of list)`
  js = js.replace(/for\s*\(\s*(?:var|int|double|float|long|short|byte|boolean|char|String|Object|[a-zA-Z_]\w*)\s+([a-zA-Z_]\w*)\s*:\s*([^)]+)\)/g, 'for (let $1 of $2)');

  // 9. Convert Java index-based for loop type FIRST: `for (int i = 0; ...)` -> `for (let i = 0; ...)`
  js = js.replace(/for\s*\(\s*(?:int|double|float|long|var)\s+([a-zA-Z_]\w*)\s*=/g, 'for (let $1 =');

  // 10. Convert Java field/variable declarations (`private static int x = 0;`, `final String s = "a";`, `int x;`)
  js = js.replace(/^(?:\s*)(?:(?:public|private|protected)\s+)?(?:static\s+)?(final\s+)?(?:var|int|double|float|long|short|byte|boolean|char|String|Object|ArrayList|HashMap|HashSet|List|Map|Set|[A-Z]\w*)(?:<[^>]+>)?\s+([a-zA-Z_]\w*)\s*;/gm, (match, isFinal, vName) => {
    if (['return', 'if', 'while', 'for', 'let', 'const', 'var', 'function', 'class', 'switch', 'break', 'continue'].includes(vName)) return match;
    return `let ${vName};`;
  });
  js = js.replace(/^(?:\s*)(?:(?:public|private|protected)\s+)?(?:static\s+)?(final\s+)?(?:var|int|double|float|long|short|byte|boolean|char|String|Object|ArrayList|HashMap|HashSet|List|Map|Set|[A-Z]\w*)(?:<[^>]+>)?\s+([a-zA-Z_]\w*)\s*=/gm, (match, isFinal, vName) => {
    if (['return', 'if', 'while', 'for', 'let', 'const', 'var', 'function', 'class', 'switch', 'break', 'continue'].includes(vName)) return match;
    return `${isFinal ? 'const' : 'let'} ${vName} =`;
  });

  // 10b. Convert Java catch blocks (`catch (Exception e)` -> `catch (e)`) and re-throw interactive Scanner pause signals
  js = js.replace(
    /\bcatch\s*\(\s*[A-Za-z_][\w.<>\s|]*\s+([A-Za-z_]\w*)\s*\)\s*\{/g,
    'catch ($1) { if ($1 && $1.__awaitInput) throw $1;'
  );

  // Bridge Objects.equals(a, b) safely for String/Object equality in Java
  js = js.replace(/\bObjects\.equals\s*\(/g, '__javaObjectsEquals(');
  if (js.includes('__javaObjectsEquals(')) {
    js = 'const __javaObjectsEquals = (a, b) => a === b;\n' + js;
  }

  // Convert Java native array creation: `new int[10]` -> `new Array(10).fill(0)`
  js = js.replace(/new\s+(?:int|double|float|long|short|byte|boolean|char|String)\[([^\]]+)\]/g, 'new Array($1).fill(0)');

  // Convert Java type casting safely across complex expressions like `(float) new Scanner(System.in).nextLine()` or `(int) (a + b)`
  js = replaceJavaCasts(js);

  // Convert Java lambdas (`v -> ...` / `(a, b) -> ...`) without touching `->` inside string literals
  const preservedStrings = [];
  js = js.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (m) => {
    const token = `__JSTR_${preservedStrings.length}__`;
    preservedStrings.push(m);
    return token;
  });
  js = js.replace(/\b([A-Za-z_]\w*)\s*->/g, '$1 =>');
  js = js.replace(/\(([^()]*)\)\s*->/g, '($1) =>');
  js = js.replace(/\.length\(\)/g, '.length');
  js = js.replace(/\.(?:intValue|doubleValue)\(\)/g, '');
  js = js.replace(/__JSTR_(\d+)__/g, (_, i) => preservedStrings[Number(i)]);

  // Bridge String.valueOf(...) safely (avoid JS Function.prototype.valueOf returning [Function: String])
  if (/\bString\.valueOf\s*\(/.test(js)) {
    js =
      "const __javaStringValueOf = (v) => (v === null || v === undefined ? 'null' : String(v));\n" +
      js.replace(/\bString\.valueOf\s*\(/g, '__javaStringValueOf(');
  }

  // Bridge .contains(...) across String, ArrayList, HashSet
  js = replaceJavaContains(js);
  if (js.includes('__javaContains(')) {
    js =
      "const __javaContains = (target, sub) => (target && typeof target.contains === 'function' ? target.contains(sub) : String(target ?? '').includes(String(sub ?? '')));\n" +
      js;
  }

  // Normalize Java Locale.ROOT in toUpperCase(Locale.ROOT) / toLowerCase(Locale.ROOT) and bridge Character.isLetter
  js = js.replace(/\.(toUpperCase|toLowerCase)\(\s*Locale\.ROOT\s*\)/g, '.$1()');
  if (/\bCharacter\.isLetter\s*\(/.test(js)) {
    js =
      'const __javaCharIsLetter = (c) => /^[A-Za-z]$/.test(String(c ?? ""));\n' +
      js.replace(/\bCharacter\.isLetter\s*\(/g, '__javaCharIsLetter(');
  }
  js = js.replace(/\b(\w+)\.charAt\(0\)/g, 'String($1).charAt(0)');

  return js;
}

function extractBalancedGroup(src, openIdx, openCh, closeCh) {
  let depth = 0;
  let inStr = null;
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (ch === '\\') { i++; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; continue; }
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

function replaceJavaCasts(src) {
  let current = src;
  for (let pass = 0; pass < 6; pass++) {
    const castRe = /\((int|long|short|byte|double|float|Number)\)\s*/g;
    let out = '';
    let cursor = 0;
    let changed = false;
    let match;
    while ((match = castRe.exec(current)) !== null) {
      changed = true;
      const start = match.index;
      let pos = castRe.lastIndex;
      if (pos >= current.length) break;

      const newMatch = /^new\s+/.exec(current.slice(pos));
      if (newMatch) pos += newMatch[0].length;

      if (current[pos] === '(') {
        const endParen = extractBalancedGroup(current, pos, '(', ')');
        if (endParen === -1) continue;
        pos = endParen;
      } else {
        const idMatch = /^[A-Za-z0-9_.]+/.exec(current.slice(pos));
        if (!idMatch) continue;
        pos += idMatch[0].length;
      }

      while (pos < current.length) {
        if (current[pos] === '(') {
          const endCall = extractBalancedGroup(current, pos, '(', ')');
          if (endCall === -1) break;
          pos = endCall;
        } else if (current[pos] === '[') {
          const endArr = extractBalancedGroup(current, pos, '[', ']');
          if (endArr === -1) break;
          pos = endArr;
        } else if (current[pos] === '.') {
          const propMatch = /^\.[A-Za-z0-9_]+/.exec(current.slice(pos));
          if (!propMatch) break;
          pos += propMatch[0].length;
        } else {
          break;
        }
      }

      const operand = current.slice(castRe.lastIndex, pos).trim();
      if (!operand) continue;
      const fn = match[1] === 'double' || match[1] === 'float' || match[1] === 'Number' ? 'Number' : 'Math.floor';
      out += current.slice(cursor, start) + `${fn}(${operand})`;
      cursor = pos;
      castRe.lastIndex = pos;
    }
    if (!changed) break;
    current = out + current.slice(cursor);
  }
  return current;
}

function replaceJavaContains(src) {
  let current = src;
  for (let pass = 0; pass < 8; pass++) {
    const idx = current.indexOf('.contains(');
    if (idx === -1) break;
    let inStr = null;
    for (let k = 0; k < idx; k++) {
      const ch = current[k];
      if (inStr) {
        if (ch === '\\') { k++; continue; }
        if (ch === inStr) inStr = null;
      } else if (ch === '"' || ch === "'") {
        inStr = ch;
      }
    }
    if (inStr) break;

    let start = idx - 1;
    while (start >= 0 && /\s/.test(current[start])) start--;
    if (start < 0) break;

    if (current[start] === ')' || current[start] === '"' || current[start] === "'" || current[start] === ']') {
      while (start >= 0) {
        const ch = current[start];
        if (ch === ')') {
          let depth = 0;
          while (start >= 0) {
            if (current[start] === ')') depth++;
            else if (current[start] === '(') { depth--; if (depth === 0) break; }
            start--;
          }
          start--;
          while (start >= 0 && /[A-Za-z0-9_$.]/.test(current[start])) start--;
        } else if (ch === '"' || ch === "'") {
          const quote = ch;
          start--;
          while (start >= 0 && !(current[start] === quote && current[start - 1] !== '\\')) start--;
          start--;
          break;
        } else if (/[A-Za-z0-9_$.]/.test(ch)) {
          while (start >= 0 && /[A-Za-z0-9_$.]/.test(current[start])) start--;
        } else {
          break;
        }
      }
      start++;
    } else {
      while (start >= 0 && /[A-Za-z0-9_$.]/.test(current[start])) start--;
      start++;
    }

    const targetExpr = current.slice(start, idx).trim();
    const openParen = idx + '.contains('.length - 1;
    const closeParen = extractBalancedGroup(current, openParen, '(', ')');
    if (!targetExpr || closeParen === -1) break;
    const argExpr = current.slice(openParen + 1, closeParen - 1).trim();
    current = `${current.slice(0, start)}__javaContains(${targetExpr}, ${argExpr})${current.slice(closeParen)}`;
  }
  return current;
}

export function executeJavaCode(code, inputs = []) {
  const outputLines = [];
  const providedInputs = Array.isArray(inputs) ? inputs : [];
  let inputCursor = 0;

  try {
    if (!code || typeof code !== 'string' || !code.trim()) {
      return { output: 'No code provided for Java execution.', status: 'error' };
    }

    const validation = validateJavaProgram(code);
    if (!validation.valid) {
      const first = validation.errors[0];
      const errLines = validation.errors.slice(0, 4).map(
        (e) => `Line ${e.line}: ${e.message}${e.hint ? ` (${e.hint})` : ''}`
      );
      return {
        status: 'error',
        output: `<span class="console-fatal">${escapeHtml(`Java Compile Check:\n${errLines.join('\n')}`)}</span>`,
        error: first.message,
      };
    }

    // Standard Mock System I/O Console Object
    const System = {
      out: {
        println: (...args) => {
          outputLines.push(args.map(a => a === undefined || a === null ? 'null' : (typeof a === 'object' && a.toString ? a.toString() : String(a))).join(' '));
        },
        print: (...args) => {
          const str = args.map(a => a === undefined || a === null ? 'null' : (typeof a === 'object' && a.toString ? a.toString() : String(a))).join(' ');
          if (outputLines.length > 0) {
            outputLines[outputLines.length - 1] += str;
          } else {
            outputLines.push(str);
          }
        },
        printf: (fmt, ...args) => {
          let str = String(fmt || '');
          args.forEach(arg => {
            str = str.replace(/%[s|d|f|n|b]/, String(arg));
          });
          outputLines.push(str);
        }
      },
      err: {
        println: (...args) => {
          outputLines.push('[ERROR] ' + args.join(' '));
        }
      }
    };

    // Interactive Mock Scanner Class supporting pause/resume prompts across all read methods
    const readScannerRaw = (hint = 'Input required:') => {
      if (inputCursor < providedInputs.length) {
        const val = String(providedInputs[inputCursor++] ?? '');
        outputLines.push(`> ${val}`);
        return val;
      }
      const err = new Error('__AWAIT_INPUT__');
      err.__awaitInput = true;
      err.prompt = outputLines[outputLines.length - 1] || hint;
      throw err;
    };
    class Scanner {
      constructor(src) {}
      nextLine() { return readScannerRaw('Enter line of text:'); }
      nextInt() {
        const raw = readScannerRaw('Enter integer:');
        const n = Number.parseInt(raw.trim(), 10);
        if (Number.isNaN(n)) throw new Error(`InputMismatchException: "${raw}" is not a valid int.`);
        return n;
      }
      nextDouble() {
        const raw = readScannerRaw('Enter decimal number:');
        const n = Number.parseFloat(raw.trim());
        if (Number.isNaN(n)) throw new Error(`InputMismatchException: "${raw}" is not a valid double.`);
        return n;
      }
      nextBoolean() {
        const raw = readScannerRaw('Enter true or false:').trim().toLowerCase();
        if (raw === 'true') return true;
        if (raw === 'false') return false;
        throw new Error(`InputMismatchException: "${raw}" is not a valid boolean.`);
      }
      next() {
        const raw = readScannerRaw('Enter word/token:').trim();
        return raw.split(/\s+/)[0] || '';
      }
    }

    // Java Collection Adaptors
    class ArrayList extends Array {
      constructor(initialArray) {
        super();
        if (Array.isArray(initialArray)) {
          this.push(...initialArray);
        }
      }
      add(item, idx) {
        if (idx !== undefined && typeof item === 'number') {
          this.splice(item, 0, idx);
        } else {
          this.push(item);
        }
        return true;
      }
      get(index) { return this[index]; }
      set(index, item) { this[index] = item; return item; }
      size() { return this.length; }
      contains(item) { return this.includes(item); }
      indexOf(item) { return super.indexOf(item); }
      remove(itemOrIndex) {
        if (typeof itemOrIndex === 'number' && itemOrIndex < this.length) {
          return this.splice(itemOrIndex, 1)[0];
        }
        const idx = this.indexOf(itemOrIndex);
        if (idx !== -1) {
          this.splice(idx, 1);
          return true;
        }
        return false;
      }
      clear() { this.length = 0; }
      isEmpty() { return this.length === 0; }
      stream() { return makeStream(this); }
      toString() {
        return `[${this.map(i => (i === null || i === undefined ? 'null' : String(i))).join(', ')}]`;
      }
    }

    const mapSizeDesc = Object.getOwnPropertyDescriptor(Map.prototype, 'size');
    class HashMap extends Map {
      put(key, value) { this.set(key, value); return value; }
      size() { return mapSizeDesc ? mapSizeDesc.get.call(this) : 0; }
      isEmpty() { return this.size() === 0; }
      containsKey(key) { return this.has(key); }
      containsValue(val) { return Array.from(this.values()).includes(val); }
      keySet() { return new ArrayList(Array.from(this.keys())); }
      values() { return new ArrayList(Array.from(this.values())); }
      putAll(otherMap) {
        if (otherMap && otherMap.forEach) {
          otherMap.forEach((v, k) => this.set(k, v));
        }
      }
      toString() {
        const pairs = [];
        this.forEach((v, k) => pairs.push(`${k}=${v}`));
        return `{${pairs.join(', ')}}`;
      }
    }

    const setSizeDesc = Object.getOwnPropertyDescriptor(Set.prototype, 'size');
    class HashSet extends Set {
      constructor(initialCollection) {
        super();
        if (Array.isArray(initialCollection)) {
          initialCollection.forEach(item => this.add(item));
        }
      }
      add(item) { super.add(item); return true; }
      contains(item) { return this.has(item); }
      remove(item) { return this.delete(item); }
      size() { return setSizeDesc ? setSizeDesc.get.call(this) : 0; }
      isEmpty() { return this.size() === 0; }
      toString() {
        return `[${Array.from(this).join(', ')}]`;
      }
    }

    // Helper Map.of
    const MapHelper = {
      of: (...args) => {
        const m = new HashMap();
        for (let i = 0; i < args.length; i += 2) {
          if (i + 1 < args.length) {
            m.put(args[i], args[i + 1]);
          }
        }
        return m;
      }
    };

    // Helper Arrays & Stream utilities
    const makeStream = (arr) => {
      const items = Array.isArray(arr) ? arr : [];
      return {
        map: (fn) => makeStream(items.map(fn)),
        mapToInt: (fn) => makeStream(items.map(fn)),
        mapToDouble: (fn) => makeStream(items.map(fn)),
        filter: (fn) => makeStream(items.filter(fn)),
        sorted: () => makeStream([...items].sort((a, b) => Number(a) - Number(b))),
        skip: (n) => makeStream(items.slice(Math.max(0, Number(n) || 0))),
        count: () => items.length,
        toArray: () => items,
        sum: () => items.reduce((acc, v) => acc + (Number(v) || 0), 0),
        average: () => ({
          orElse: (fallback = 0) =>
            items.length ? items.reduce((acc, v) => acc + (Number(v) || 0), 0) / items.length : fallback,
        }),
        min: () => ({
          orElse: (fallback = 0) => (items.length ? Math.min(...items.map(Number)) : fallback),
        }),
        max: () => ({
          orElse: (fallback = 0) => (items.length ? Math.max(...items.map(Number)) : fallback),
        }),
        findFirst: () => ({
          orElse: (fallback = 0) => (items.length ? items[0] : fallback),
        }),
        collect: (collectorFn) => (typeof collectorFn === 'function' ? collectorFn(items) : new ArrayList(items)),
      };
    };
    const Arrays = {
      asList: (...elements) => new ArrayList(elements),
      stream: (arr) => makeStream(arr),
    };

    // Helper Collectors
    const Collectors = {
      joining: (delim = "") => (arr) => arr.join(delim),
      toList: () => (arr) => new ArrayList(arr)
    };

    // Helper IntStream
    const IntStream = {
      of: (...args) => makeStream(args.length === 1 && Array.isArray(args[0]) ? args[0] : args),
      rangeClosed: (start, end) => ({
        filter: (fn) => ({
          boxed: () => ({
            collect: () => {
              const res = [];
              for (let i = start; i <= end; i++) {
                if (fn(i)) res.push(i);
              }
              return new ArrayList(res);
            }
          })
        })
      }),
      iterate: (seed, hasNext, next) => ({
        boxed: () => ({
          collect: () => {
            const res = [];
            for (let x = seed, guard = 0; hasNext(x) && guard < 100000; x = next(x), guard++) {
              res.push(x);
            }
            return new ArrayList(res);
          }
        })
      })
    };

    // Random generator
    class Random {
      nextInt(max) {
        if (max === undefined) return Math.floor(Math.random() * 2147483647);
        return Math.floor(Math.random() * max);
      }
      nextDouble() { return Math.random(); }
    }

    const jsCode = transpileJavaToJS(code);

    // Create execution scope function
    const runner = new Function(
      'System', 'Scanner', 'ArrayList', 'HashMap', 'HashSet', 'Arrays', 'Collectors', 'IntStream', 'Random', 'MapHelper',
      jsCode
    );

    // Execute in sandboxed runtime
    runner(System, Scanner, ArrayList, HashMap, HashSet, Arrays, Collectors, IntStream, Random, MapHelper);

    if (outputLines.length === 0) {
      outputLines.push('Program executed successfully with no output.');
    }

    return {
      output: outputLines.map(l => escapeHtml(l)).join('<br>'),
      status: 'success'
    };
  } catch (err) {
    if (err && err.__awaitInput) {
      return {
        status: 'await_input',
        prompt: err.prompt || 'Input required:',
        output: outputLines.map(l => escapeHtml(l)).join('<br>'),
      };
    }
    return {
      output: `Java Execution Exception: ${err.message}`,
      error: `Java Execution Exception: ${err.message}`,
      status: 'error'
    };
  }
}

/**
 * Browser-safe asynchronous Java runner that executes transpiled Java code inside
 * an isolated Web Worker with a strict execution timeout.
 */
export async function executeJavaCodeAsync(code, options = {}) {
  if (!code || typeof code !== 'string' || !code.trim()) {
    return { output: 'No code provided for Java execution.', status: 'error' };
  }

  const validation = validateJavaProgram(code);
  if (!validation.valid) {
    const first = validation.errors[0];
    const errLines = validation.errors.slice(0, 4).map(
      (e) => `Line ${e.line}: ${e.message}${e.hint ? ` (${e.hint})` : ''}`
    );
    return {
      status: 'error',
      output: `<span class="console-fatal">${escapeHtml(`Java Compile Check:\n${errLines.join('\n')}`)}</span>`,
      error: first.message,
    };
  }

  const signal = options?.signal;
  if (signal?.aborted) {
    return { status: 'stopped', output: 'Execution stopped.', error: '' };
  }

  const providedInputs = Array.isArray(options?.inputs) ? options.inputs : [];

  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL?.createObjectURL !== 'function') {
    return executeJavaCode(code, providedInputs);
  }

  let jsCode;
  try {
    jsCode = transpileJavaToJS(code);
  } catch (err) {
    return { output: `Java Transpilation Exception: ${err.message}`, status: 'error' };
  }

  return new Promise((resolve) => {
    const workerSource = `
      "use strict";
      const MAX_LOGS = ${MAX_OUTPUT_LINES};
      self.onmessage = (event) => {
        const jsBody = event.data && typeof event.data.jsCode === "string" ? event.data.jsCode : "";
        const workerInputs = Array.isArray(event.data?.inputs) ? event.data.inputs : [];
        let inputCursor = 0;
        const outputLines = [];
        let truncated = false;
        const pushOut = (line) => {
          if (outputLines.length >= MAX_LOGS) { truncated = true; return; }
          outputLines.push(String(line));
        };
        const System = {
          out: {
            println: (...args) => pushOut(args.map(a => a === undefined || a === null ? "null" : (typeof a === "object" && a.toString ? a.toString() : String(a))).join(" ")),
            print: (...args) => {
              const str = args.map(a => a === undefined || a === null ? "null" : (typeof a === "object" && a.toString ? a.toString() : String(a))).join(" ");
              if (outputLines.length > 0) outputLines[outputLines.length - 1] += str;
              else pushOut(str);
            },
            printf: (fmt, ...args) => {
              let str = String(fmt || "");
              args.forEach(arg => { str = str.replace(/%[sdfnb]/, String(arg)); });
              pushOut(str);
            }
          },
          err: { println: (...args) => pushOut("[ERROR] " + args.join(" ")) }
        };
        const readScannerRaw = (hint = "Input required:") => {
          if (inputCursor < workerInputs.length) {
            const val = String(workerInputs[inputCursor++] ?? "");
            pushOut("> " + val);
            return val;
          }
          const err = new Error("__AWAIT_INPUT__");
          err.__awaitInput = true;
          err.prompt = outputLines[outputLines.length - 1] || hint;
          throw err;
        };
        class Scanner {
          nextLine() { return readScannerRaw("Enter line of text:"); }
          nextInt() {
            const raw = readScannerRaw("Enter integer:");
            const n = Number.parseInt(raw.trim(), 10);
            if (Number.isNaN(n)) throw new Error("InputMismatchException: \\"" + raw + "\\" is not a valid int.");
            return n;
          }
          nextDouble() {
            const raw = readScannerRaw("Enter decimal number:");
            const n = Number.parseFloat(raw.trim());
            if (Number.isNaN(n)) throw new Error("InputMismatchException: \\"" + raw + "\\" is not a valid double.");
            return n;
          }
          nextBoolean() {
            const raw = readScannerRaw("Enter true or false:").trim().toLowerCase();
            if (raw === "true") return true;
            if (raw === "false") return false;
            throw new Error("InputMismatchException: \\"" + raw + "\\" is not a valid boolean.");
          }
          next() { return readScannerRaw("Enter word/token:").trim().split(/\\s+/)[0] || ""; }
        }
        class ArrayList extends Array {
          constructor(initialArray) { super(); if (Array.isArray(initialArray)) this.push(...initialArray); }
          add(item, idx) { if (idx !== undefined && typeof item === "number") this.splice(item, 0, idx); else this.push(item); return true; }
          get(index) {
            if (index < 0 || index >= this.length) throw new RangeError("Index " + index + " out of bounds for length " + this.length);
            return this[index];
          }
          set(index, item) {
            if (index < 0 || index >= this.length) throw new RangeError("Index " + index + " out of bounds for length " + this.length);
            this[index] = item;
            return item;
          }
          size() { return this.length; }
          isEmpty() { return this.length === 0; }
          stream() {
            const items = Array.from(this);
            const makeSubStream = (arr) => ({
              mapToInt: (fn) => makeSubStream(arr.map((v) => Math.trunc(Number(fn ? fn(v) : v) || 0))),
              mapToDouble: (fn) => makeSubStream(arr.map((v) => Number(fn ? fn(v) : v) || 0)),
              sum: () => arr.reduce((a, b) => a + (Number(b) || 0), 0),
              average: () => ({ orElse: (fb = 0) => (arr.length ? arr.reduce((a, b) => a + (Number(b) || 0), 0) / arr.length : fb) }),
              min: () => ({ orElse: (fb = 0) => (arr.length ? Math.min(...arr.map(Number)) : fb) }),
              max: () => ({ orElse: (fb = 0) => (arr.length ? Math.max(...arr.map(Number)) : fb) }),
            });
            return makeSubStream(items);
          }
          contains(item) { return this.includes(item); }
          indexOf(item) { return super.indexOf(item); }
          remove(itemOrIndex) {
            if (typeof itemOrIndex === "number" && itemOrIndex >= 0 && itemOrIndex < this.length) return this.splice(itemOrIndex, 1)[0];
            const idx = this.indexOf(itemOrIndex);
            if (idx !== -1) { this.splice(idx, 1); return true; }
            return false;
          }
          clear() { this.length = 0; }
          toString() { return "[" + this.map(i => (i === null || i === undefined ? "null" : String(i))).join(", ") + "]"; }
        }
        const mapSizeDesc = Object.getOwnPropertyDescriptor(Map.prototype, "size");
        class HashMap extends Map {
          put(key, value) { this.set(key, value); return value; }
          size() { return mapSizeDesc ? mapSizeDesc.get.call(this) : 0; }
          isEmpty() { return this.size() === 0; }
          containsKey(key) { return this.has(key); }
          containsValue(val) { return Array.from(this.values()).includes(val); }
          keySet() { return new ArrayList(Array.from(this.keys())); }
          values() { return new ArrayList(Array.from(this.values())); }
          putAll(otherMap) { if (otherMap && otherMap.forEach) otherMap.forEach((v, k) => this.set(k, v)); }
          toString() { const pairs = []; this.forEach((v, k) => pairs.push(k + "=" + v)); return "{" + pairs.join(", ") + "}"; }
        }
        const setSizeDesc = Object.getOwnPropertyDescriptor(Set.prototype, "size");
        class HashSet extends Set {
          constructor(initialCollection) { super(); if (Array.isArray(initialCollection)) initialCollection.forEach(item => this.add(item)); }
          add(item) { super.add(item); return true; }
          contains(item) { return this.has(item); }
          remove(item) { return this.delete(item); }
          size() { return setSizeDesc ? setSizeDesc.get.call(this) : 0; }
          isEmpty() { return this.size() === 0; }
          toString() { return "[" + Array.from(this).join(", ") + "]"; }
        }
        const MapHelper = {
          of: (...args) => {
            const m = new HashMap();
            for (let i = 0; i < args.length; i += 2) { if (i + 1 < args.length) m.put(args[i], args[i + 1]); }
            return m;
          }
        };
        const makeStream = (arr) => {
          const items = Array.isArray(arr) ? arr : [];
          return {
            map: (fn) => makeStream(items.map(fn)),
            filter: (fn) => makeStream(items.filter(fn)),
            sorted: () => makeStream([...items].sort((a, b) => Number(a) - Number(b))),
            skip: (n) => makeStream(items.slice(Math.max(0, Number(n) || 0))),
            count: () => items.length,
            toArray: () => items,
            sum: () => items.reduce((acc, v) => acc + (Number(v) || 0), 0),
            average: () => ({
              orElse: (fallback = 0) =>
                items.length ? items.reduce((acc, v) => acc + (Number(v) || 0), 0) / items.length : fallback,
            }),
            min: () => ({
              orElse: (fallback = 0) => (items.length ? Math.min(...items.map(Number)) : fallback),
            }),
            max: () => ({
              orElse: (fallback = 0) => (items.length ? Math.max(...items.map(Number)) : fallback),
            }),
            findFirst: () => ({
              orElse: (fallback = 0) => (items.length ? items[0] : fallback),
            }),
            collect: (collectorFn) => (typeof collectorFn === 'function' ? collectorFn(items) : new ArrayList(items)),
          };
        };
        const Arrays = {
          asList: (...elements) => new ArrayList(elements),
          stream: (arr) => makeStream(arr)
        };
        const Collectors = {
          joining: (delim = "") => (arr) => arr.join(delim),
          toList: () => (arr) => new ArrayList(arr)
        };
        const IntStream = {
          of: (...args) => makeStream(args.length === 1 && Array.isArray(args[0]) ? args[0] : args),
          rangeClosed: (start, end) => ({
            filter: (fn) => ({
              boxed: () => ({
                collect: () => {
                  const res = [];
                  for (let i = start; i <= end; i++) { if (fn(i)) res.push(i); }
                  return new ArrayList(res);
                }
              })
            })
          }),
          iterate: (seed, hasNext, next) => ({
            boxed: () => ({
              collect: () => {
                const res = [];
                for (let x = seed, guard = 0; hasNext(x) && guard < 100000; x = next(x), guard++) {
                  res.push(x);
                }
                return new ArrayList(res);
              }
            })
          })
        };
        class Random {
          nextInt(max) { return max === undefined ? Math.floor(Math.random() * 2147483647) : Math.floor(Math.random() * max); }
          nextDouble() { return Math.random(); }
        }
        try {
          const runner = new Function("System", "Scanner", "ArrayList", "HashMap", "HashSet", "Arrays", "Collectors", "IntStream", "Random", "MapHelper", jsBody);
          runner(System, Scanner, ArrayList, HashMap, HashSet, Arrays, Collectors, IntStream, Random, MapHelper);
          if (truncated) outputLines.push("[Output paused after " + MAX_LOGS + " lines to keep your browser responsive.]");
          self.postMessage({ status: "success", outputLines });
        } catch (err) {
          if (err && err.__awaitInput) {
            self.postMessage({ status: "await_input", prompt: err.prompt || "Input required:", outputLines });
            return;
          }
          self.postMessage({ status: "error", message: err && err.message ? String(err.message) : String(err) });
        }
      };
    `;

    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    let worker;
    let settled = false;

    const cleanup = () => {
      if (signal) signal.removeEventListener('abort', onAbort);
      if (worker) {
        worker.terminate();
        worker = null;
      }
      URL.revokeObjectURL(workerUrl);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve({ status: 'stopped', output: 'Execution stopped by user.' });
    };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        status: 'error',
        output: `Java Execution Exception: Execution timed out after ${EXECUTION_TIMEOUT_MS / 1000}s (possible infinite loop).`,
      });
    }, EXECUTION_TIMEOUT_MS);

    try {
      worker = new Worker(workerUrl);
      worker.onmessage = (e) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        const data = e.data || {};
        if (data.status === 'await_input') {
          resolve({
            status: 'await_input',
            prompt: data.prompt || 'Input required:',
            output: (data.outputLines || []).map((l) => escapeHtml(l)).join('<br>'),
          });
        } else if (data.status === 'success') {
          const lines = data.outputLines?.length
            ? data.outputLines
            : ['Program executed successfully with no output.'];
          resolve({
            status: 'success',
            output: lines.map((l) => escapeHtml(l)).join('<br>'),
          });
        } else {
          resolve({
            status: 'error',
            output: `Java Execution Exception: ${data.message || 'Unknown error'}`,
            error: `Java Execution Exception: ${data.message || 'Unknown error'}`,
          });
        }
      };
      worker.onerror = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve({
          status: 'error',
          output: `Java Execution Exception: ${err?.message || 'Worker execution failed'}`,
          error: `Java Execution Exception: ${err?.message || 'Worker execution failed'}`,
        });
      };
      worker.postMessage({ jsCode, inputs: providedInputs });
    } catch (err) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve({
        status: 'error',
        output: `Java Execution Exception: ${err.message}`,
      });
    }
  });
}
