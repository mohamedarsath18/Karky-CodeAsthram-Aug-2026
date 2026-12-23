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

  // 2. Remove generic type parameters <...> in new instantiations and declarations
  js = js.replace(/new\s+([a-zA-Z0-9_.]+)\s*<[^>]*>/g, 'new $1');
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

  // 7. Convert methods inside outer classes: inside `class ClassName { ... }`, convert `function methodName(...)` back to `methodName(...)`, and constructors to constructor(...)
  js = js.replace(/(class\s+([a-zA-Z_]\w*)[\s\S]*?\{)([\s\S]*?)(\}\s*$|\}\s*(?=class|function))/g, (match, classHead, className, classBody, classFoot) => {
    let cleanBody = classBody.replace(/function\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*\{/g, (m, mName, params) => {
      if (mName === className) return `constructor(${params}) {`;
      return `${mName}(${params}) {`;
    });
    cleanBody = cleanBody.replace(new RegExp(`(?:public|private|protected|static|\\s)*${className}\\s*\\(([^)]*)\\)\\s*\\{`, 'g'), 'constructor($1) {');
    return `${classHead}${cleanBody}${classFoot}`;
  });

  // Append main body statements at the bottom of JS script
  js = js + '\n' + mainStatements;

  // 8. Convert Java enhanced foreach loop FIRST: `for (var item : list)` / `for (String item : list)` -> `for (let item of list)`
  js = js.replace(/for\s*\(\s*(?:var|int|double|float|long|short|byte|boolean|char|String|Object|[a-zA-Z_]\w*)\s+([a-zA-Z_]\w*)\s*:\s*([^)]+)\)/g, 'for (let $1 of $2)');

  // 9. Convert Java index-based for loop type FIRST: `for (int i = 0; ...)` -> `for (let i = 0; ...)`
  js = js.replace(/for\s*\(\s*(?:int|double|float|long|var)\s+([a-zA-Z_]\w*)\s*=/g, 'for (let $1 =');

  // 10. Convert Java variable declarations: `int x;`, `var a;`, `String s = "val";`, `Calculator calc = ...;`
  js = js.replace(/^(?:\s*)(?:var|int|double|float|long|short|byte|boolean|char|String|Object|ArrayList|HashMap|HashSet|List|Map|Set|[A-Z]\w*)(?:<[^>]+>)?\s+([a-zA-Z_]\w*)\s*;/gm, (match, vName) => {
    if (['return', 'if', 'while', 'for', 'let', 'const', 'var', 'function', 'class', 'switch', 'break', 'continue'].includes(vName)) return match;
    return `let ${vName};`;
  });
  js = js.replace(/^(?:\s*)(?:var|int|double|float|long|short|byte|boolean|char|String|Object|ArrayList|HashMap|HashSet|List|Map|Set|[A-Z]\w*)(?:<[^>]+>)?\s+([a-zA-Z_]\w*)\s*=/gm, (match, vName) => {
    if (['return', 'if', 'while', 'for', 'let', 'const', 'var', 'function', 'class', 'switch', 'break', 'continue'].includes(vName)) return match;
    return `let ${vName} =`;
  });

  // Convert Java native array creation: `new int[10]` -> `new Array(10).fill(0)`
  js = js.replace(/new\s+(?:int|double|float|long|short|byte|boolean|char|String)\[([^\]]+)\]/g, 'new Array($1).fill(0)');

  // Convert Java type casting: `(int) x` -> `Math.floor(x)`
  js = js.replace(/\((?:int|long|short|byte)\)\s*([a-zA-Z0-9_.()]+)/g, 'Math.floor($1)');
  js = js.replace(/\((?:double|float)\)\s*([a-zA-Z0-9_.()]+)/g, 'Number($1)');

  return js;
}

export function executeJavaCode(code) {
  const outputLines = [];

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

    // Standard Mock Scanner Class
    class Scanner {
      constructor(src) {}
      nextLine() { return "InputLine"; }
      nextInt() { return 0; }
      nextDouble() { return 0.0; }
      nextBoolean() { return true; }
      next() { return "Token"; }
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
      toString() {
        return `[${this.map(i => (i === null || i === undefined ? 'null' : String(i))).join(', ')}]`;
      }
    }

    class HashMap extends Map {
      put(key, value) { this.set(key, value); return value; }
      size() { return this.size; }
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
      size() { return this.size; }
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

    // Helper Arrays utilities
    const Arrays = {
      asList: (...elements) => new ArrayList(elements),
      stream: (arr) => ({
        map: (fn) => ({
          collect: () => arr.map(fn)
        })
      })
    };

    // Helper Collectors
    const Collectors = {
      joining: (delim = "") => (arr) => arr.join(delim),
      toList: () => (arr) => new ArrayList(arr)
    };

    // Helper IntStream
    const IntStream = {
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
    return {
      output: `Java Execution Exception: ${err.message}`,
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

  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL?.createObjectURL !== 'function') {
    return executeJavaCode(code);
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
        class Scanner {
          nextLine() { return "InputLine"; }
          nextInt() { return 0; }
          nextDouble() { return 0.0; }
          nextBoolean() { return true; }
          next() { return "Token"; }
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
        class HashMap extends Map {
          put(key, value) { this.set(key, value); return value; }
          size() { return this.size; }
          containsKey(key) { return this.has(key); }
          containsValue(val) { return Array.from(this.values()).includes(val); }
          keySet() { return new ArrayList(Array.from(this.keys())); }
          values() { return new ArrayList(Array.from(this.values())); }
          putAll(otherMap) { if (otherMap && otherMap.forEach) otherMap.forEach((v, k) => this.set(k, v)); }
          toString() { const pairs = []; this.forEach((v, k) => pairs.push(k + "=" + v)); return "{" + pairs.join(", ") + "}"; }
        }
        class HashSet extends Set {
          constructor(initialCollection) { super(); if (Array.isArray(initialCollection)) initialCollection.forEach(item => this.add(item)); }
          add(item) { super.add(item); return true; }
          contains(item) { return this.has(item); }
          remove(item) { return this.delete(item); }
          size() { return this.size; }
          toString() { return "[" + Array.from(this).join(", ") + "]"; }
        }
        const MapHelper = {
          of: (...args) => {
            const m = new HashMap();
            for (let i = 0; i < args.length; i += 2) { if (i + 1 < args.length) m.put(args[i], args[i + 1]); }
            return m;
          }
        };
        const Arrays = {
          asList: (...elements) => new ArrayList(elements),
          stream: (arr) => ({ map: (fn) => ({ collect: () => arr.map(fn) }) })
        };
        const Collectors = {
          joining: (delim = "") => (arr) => arr.join(delim),
          toList: () => (arr) => new ArrayList(arr)
        };
        const IntStream = {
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
        if (data.status === 'success') {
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
        });
      };
      worker.postMessage({ jsCode });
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
