/**
 * Sandboxed offline Python fallback execution engine for CodeAsthram.
 * Runs in an isolated Web Worker (5000ms timeout) when the remote Python backend
 * is unavailable (e.g., offline classrooms or static `vite preview` hosting).
 */

import { escapeHtml } from './sanitizeHtml.js';

const EXECUTION_TIMEOUT_MS = 5000;
const MAX_OUTPUT_LINES = 500;

function formatOfflineValue(val) {
  if (val === null || val === undefined) return 'None';
  if (val === true) return 'True';
  if (val === false) return 'False';
  if (Array.isArray(val)) return `[${val.map((v) => (typeof v === 'string' ? `'${v}'` : formatOfflineValue(v))).join(', ')}]`;
  if (val instanceof Set) {
    const items = [...val].map((v) => (typeof v === 'string' ? `'${v}'` : formatOfflineValue(v)));
    return items.length ? `{${items.join(', ')}}` : 'set()';
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val).map(
      ([k, v]) => `'${k}': ${typeof v === 'string' ? `'${v}'` : formatOfflineValue(v)}`
    );
    return `{${entries.join(', ')}}`;
  }
  return String(val);
}

/**
 * Lightweight, readable Python-to-JavaScript transpiler covering core beginner
 * & intermediate constructs: assignments, f-strings, arithmetic, comparisons,
 * for/range loops, while loops, if/elif/else, def/return, try/except, and lists/dicts.
 */
export function transpilePythonSubset(source, options = {}) {
  const { trace = false } = options;
  const rawLines = String(source || '').replace(/\r\n/g, '\n').split('\n');
  const indentStack = [0];
  const declaredVars = [new Set()];
  const hoistedGlobals = new Set();
  const jsLines = [];
  let pendingIndent = false;

  const collectActiveVars = () => {
    const names = new Set(hoistedGlobals);
    for (const scope of declaredVars) {
      for (const n of scope) names.add(n);
    }
    return [...names].filter((n) => /^[A-Za-z_]\w*$/.test(n));
  };

  const emitTrace = (lineNumber, rawLineText) => {
    if (!trace) return;
    const varNames = collectActiveVars();
    const snapParts = varNames.map(
      (v) => `try{if(typeof ${v}!=='undefined'&&typeof ${v}!=='function')__snap[${JSON.stringify(v)}]=__pyStr(${v});}catch{}`
    );
    jsLines.push(
      `__traceStep(${lineNumber}, ${JSON.stringify(rawLineText.trim())}, ()=>{const __snap={};${snapParts.join('')};return __snap;});`
    );
  };

  const splitTopLevel = (str, sep = ',') => {
    const parts = [];
    let current = '';
    let depth = 0;
    let quote = null;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (quote) {
        current += ch;
        if (ch === quote && str[i - 1] !== '\\') quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        current += ch;
      } else if ('([{'.includes(ch)) {
        depth++;
        current += ch;
      } else if (')]}'.includes(ch)) {
        depth = Math.max(0, depth - 1);
        current += ch;
      } else if (ch === sep && depth === 0) {
        parts.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim() || parts.length > 0) parts.push(current.trim());
    return parts;
  };

  const stripComment = (line) => {
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) {
        if (ch === quote && line[i - 1] !== '\\') quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '#') return line.slice(0, i);
    }
    return line;
  };

  const convertExpr = (expr) => {
    let out = '';
    let quote = null;
    let i = 0;

    // Preserve strings & convert Python f-strings (`f"..."` / `f'...'`) safely
    while (i < expr.length) {
      const ch = expr[i];
      if ((ch === 'f' || ch === 'F') && (expr[i + 1] === '"' || expr[i + 1] === "'")) {
        const q = expr[i + 1];
        i += 2;
        let inner = '';
        while (i < expr.length && !(expr[i] === q && expr[i - 1] !== '\\')) {
          if (expr[i] === '{') {
            let depth = 1;
            let tpl = '';
            i++;
            while (i < expr.length && depth > 0) {
              if (expr[i] === '{') depth++;
              else if (expr[i] === '}') depth--;
              if (depth > 0) tpl += expr[i];
              i++;
            }
            inner += `\${__pyStr(${convertExpr(tpl)})}`;
          } else {
            inner += expr[i] === '`' ? '\\`' : expr[i];
            i++;
          }
        }
        i++; // skip closing quote
        out += `\`${inner}\``;
        continue;
      }

      if (ch === '"' || ch === "'") {
        quote = ch;
        let strTok = ch;
        i++;
        while (i < expr.length) {
          strTok += expr[i];
          if (expr[i] === quote && expr[i - 1] !== '\\') break;
          i++;
        }
        i++;
        out += strTok;
        continue;
      }

      // Skip Python syntax transformations inside quotes handled above
      out += ch;
      i++;
    }

    const findOperandLeft = (text, opIndex) => {
      let end = opIndex - 1;
      while (end >= 0 && /\s/.test(text[end])) end--;
      if (end < 0) return null;
      if (text[end] === ')' || text[end] === ']') {
        const closeCh = text[end];
        const openCh = closeCh === ')' ? '(' : '[';
        let depth = 0;
        let start = end;
        for (; start >= 0; start--) {
          if (text[start] === closeCh) depth++;
          else if (text[start] === openCh) {
            depth--;
            if (depth === 0) break;
          }
        }
        while (start > 0 && /[A-Za-z0-9_.]/.test(text[start - 1])) start--;
        return { start, raw: text.slice(start, end + 1) };
      }
      let start = end;
      while (start > 0 && /[A-Za-z0-9_.]/.test(text[start - 1])) start--;
      return { start, raw: text.slice(start, end + 1) };
    };

    const findOperandRight = (text, afterOpIndex) => {
      let start = afterOpIndex;
      while (start < text.length && /\s/.test(text[start])) start++;
      if (start >= text.length) return null;
      if (text[start] === '(' || text[start] === '[') {
        const openCh = text[start];
        const closeCh = openCh === '(' ? ')' : ']';
        let depth = 0;
        let end = start;
        for (; end < text.length; end++) {
          if (text[end] === openCh) depth++;
          else if (text[end] === closeCh) {
            depth--;
            if (depth === 0) {
              end++;
              break;
            }
          }
        }
        return { end, raw: text.slice(start, end) };
      }
      let end = start;
      if (text[end] === '-') end++;
      while (end < text.length && /[A-Za-z0-9_.]/.test(text[end])) end++;
      if (text[end] === '(') {
        let depth = 0;
        for (; end < text.length; end++) {
          if (text[end] === '(') depth++;
          else if (text[end] === ')') {
            depth--;
            if (depth === 0) {
              end++;
              break;
            }
          }
        }
      }
      return { end, raw: text.slice(start, end) };
    };

    const replaceFloorDivide = (segment) => {
      let text = segment;
      let idx = text.indexOf('//');
      while (idx !== -1) {
        const left = findOperandLeft(text, idx);
        const right = findOperandRight(text, idx + 2);
        if (!left || !right || !left.raw || !right.raw) break;
        const replacement = `Math.trunc((${left.raw}) / (${right.raw}))`;
        text = `${text.slice(0, left.start)}${replacement}${text.slice(right.end)}`;
        idx = text.indexOf('//');
      }
      return text;
    };

    // Apply Python operator/literal replacements outside quotes
    const parts = out.split(/(`[^`]*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g);
    return parts
      .map((seg, idx) => {
        if (idx % 2 === 1) return seg;
        const floored = replaceFloorDivide(seg);
        return floored
          .replace(/\bTrue\b/g, 'true')
          .replace(/\bFalse\b/g, 'false')
          .replace(/\bNone\b/g, 'null')
          .replace(/\band\b/g, '&&')
          .replace(/\bor\b/g, '||')
          .replace(/\bnot\s+in\b/g, '/*notin*/')
          .replace(/\bnot\b/g, '!')
          .replace(/(\S+)\s+\/\*\s*notin\s*\*\/\s+(\S+)/g, '!__pyIn($1, $2)')
          .replace(/(\b[A-Za-z0-9_.\])"']+)\s+\bin\b\s+([A-Za-z0-9_.\[(\s)]+)/g, '__pyIn($1, $2)')
          .replace(/\*\*/g, '**')
          .replace(/\blen\(/g, '__pyLen(')
          .replace(/\brange\(/g, '__pyRange(')
          .replace(/\bprint\(/g, '__pyPrint(')
          .replace(/\binput\(/g, '__pyInput(')
          .replace(/\bint\(/g, '__pyInt(')
          .replace(/\bfloat\(/g, '__pyFloat(')
          .replace(/\bbool\(/g, '__pyBool(')
          .replace(/\bstr\(/g, '__pyStr(')
          .replace(/\babs\(/g, 'Math.abs(')
          .replace(/\bround\(/g, 'Math.round(')
          .replace(/\bmin\(/g, '__pyMin(')
          .replace(/\bmax\(/g, '__pyMax(')
          .replace(/\bsum\(/g, '__pySum(')
          .replace(/\bsorted\(/g, '__pySorted(')
          .replace(/\.append\(/g, '.push(')
          .replace(/\.upper\(/g, '.toUpperCase(')
          .replace(/\.lower\(/g, '.toLowerCase(')
          .replace(/\.strip\(/g, '.trim(')
          .replace(/\.format\(/g, '.__pyFormat(');
      })
      .join('');
  };

  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    const clean = stripComment(rawLines[lineIdx]).replace(/\s+$/, '');
    if (!clean.trim()) continue;

    const indent = clean.match(/^\s*/)[0].length;
    const trimmed = clean.trim();

    if (pendingIndent) {
      const parentIndent = indentStack[indentStack.length - 2] ?? 0;
      if (indent > parentIndent) {
        indentStack[indentStack.length - 1] = indent;
      }
      pendingIndent = false;
    }

    while (indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      declaredVars.pop();
      jsLines.push('}');
    }

    if (/^(?:import|from)\s+/.test(trimmed)) {
      // Ignore standard harmless module imports already bridged (`math`, `random`, `time`, etc.)
      continue;
    }

    if (/^(?:global|nonlocal)\s+/.test(trimmed)) {
      const names = trimmed
        .replace(/^(?:global|nonlocal)\s+/, '')
        .split(',')
        .map((n) => n.trim())
        .filter((n) => /^[A-Za-z_]\w*$/.test(n));
      const fnScope = declaredVars[declaredVars.length - 1];
      names.forEach((n) => {
        hoistedGlobals.add(n);
        fnScope.add(n);
      });
      continue;
    }

    if (trimmed === 'pass') continue;
    if (trimmed === 'break') {
      emitTrace(lineIdx + 1, clean);
      jsLines.push('break;');
      continue;
    }
    if (trimmed === 'continue') {
      emitTrace(lineIdx + 1, clean);
      jsLines.push('continue;');
      continue;
    }

    if (trimmed.startsWith('def ') && trimmed.endsWith(':')) {
      const m = trimmed.match(/^def\s+([A-Za-z_]\w*)\s*\(([^)]*)\):$/);
      if (!m) throw new Error(`Unsupported function definition on line ${lineIdx + 1}`);
      const fnName = m[1];
      const params = splitTopLevel(m[2]).filter(Boolean).map((p) => p.split('=')[0].trim());
      jsLines.push(`function ${fnName}(${params.join(', ')}) {`);
      indentStack.push(indent + 1);
      pendingIndent = true;
      declaredVars.push(new Set(params));
      continue;
    }

    if (trimmed.startsWith('for ') && trimmed.endsWith(':')) {
      const m = trimmed.match(/^for\s+([A-Za-z_]\w*)\s+in\s+(.+):$/);
      if (!m) throw new Error(`Unsupported for-loop on line ${lineIdx + 1}`);
      jsLines.push(`for (const ${m[1]} of __pyIter(${convertExpr(m[2])})) {`);
      indentStack.push(indent + 1);
      pendingIndent = true;
      declaredVars.push(new Set([...declaredVars[declaredVars.length - 1], m[1]]));
      continue;
    }

    if (trimmed.startsWith('while ') && trimmed.endsWith(':')) {
      const cond = trimmed.slice(6, -1).trim();
      jsLines.push(`while (${convertExpr(cond)}) {`);
      indentStack.push(indent + 1);
      pendingIndent = true;
      declaredVars.push(declaredVars[declaredVars.length - 1]);
      continue;
    }

    if (trimmed.startsWith('if ') && trimmed.endsWith(':')) {
      const cond = trimmed.slice(3, -1).trim();
      jsLines.push(`if (${convertExpr(cond)}) {`);
      indentStack.push(indent + 1);
      pendingIndent = true;
      declaredVars.push(declaredVars[declaredVars.length - 1]);
      continue;
    }

    if (trimmed.startsWith('elif ') && trimmed.endsWith(':')) {
      const cond = trimmed.slice(5, -1).trim();
      jsLines.push(`else if (${convertExpr(cond)}) {`);
      indentStack.push(indent + 1);
      pendingIndent = true;
      declaredVars.push(declaredVars[declaredVars.length - 1]);
      continue;
    }

    if (trimmed === 'else:') {
      jsLines.push('else {');
      indentStack.push(indent + 1);
      pendingIndent = true;
      declaredVars.push(declaredVars[declaredVars.length - 1]);
      continue;
    }

    if (trimmed === 'try:') {
      jsLines.push('try {');
      indentStack.push(indent + 1);
      pendingIndent = true;
      declaredVars.push(declaredVars[declaredVars.length - 1]);
      continue;
    }

    if (trimmed.startsWith('except') && trimmed.endsWith(':')) {
      const asMatch = trimmed.match(/as\s+([A-Za-z_]\w*)/);
      jsLines.push(`catch (${asMatch ? asMatch[1] : '__err'}) {`);
      indentStack.push(indent + 1);
      pendingIndent = true;
      declaredVars.push(declaredVars[declaredVars.length - 1]);
      continue;
    }

    if (trimmed === 'finally:') {
      jsLines.push('finally {');
      indentStack.push(indent + 1);
      pendingIndent = true;
      declaredVars.push(declaredVars[declaredVars.length - 1]);
      continue;
    }

    if (trimmed.startsWith('return')) {
      emitTrace(lineIdx + 1, clean);
      const rest = trimmed.slice(6).trim();
      jsLines.push(rest ? `return ${convertExpr(rest)};` : 'return;');
      continue;
    }

    const augMatch = trimmed.match(/^([A-Za-z_]\w*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/);
    if (augMatch) {
      jsLines.push(`${augMatch[1]} ${augMatch[2]} ${convertExpr(augMatch[3])};`);
      emitTrace(lineIdx + 1, clean);
      continue;
    }

    const assignMatch = trimmed.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch) {
      const varName = assignMatch[1];
      const scope = declaredVars[declaredVars.length - 1];
      // Use `var` for non-parameter assignments so Python module & function scoping matches across if/for/try blocks
      const prefix = scope.has(varName) ? '' : 'var ';
      scope.add(varName);
      jsLines.push(`${prefix}${varName} = ${convertExpr(assignMatch[2])};`);
      emitTrace(lineIdx + 1, clean);
      continue;
    }

    jsLines.push(`${convertExpr(trimmed)};`);
    emitTrace(lineIdx + 1, clean);
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    declaredVars.pop();
    jsLines.push('}');
  }

  if (hoistedGlobals.size > 0) {
    const undeclared = [...hoistedGlobals].filter((name) => !declaredVars[0].has(name));
    if (undeclared.length > 0) {
      return `var ${undeclared.join(', ')};\n${jsLines.join('\n')}`;
    }
  }

  return jsLines.join('\n');
}

const RUNTIME_PREAMBLE = `
const __logs = [];
let __logsTruncated = false;
let __inputCursor = 0;
const __pushLog = (line) => {
  if (__logs.length >= ${MAX_OUTPUT_LINES}) {
    __logsTruncated = true;
    return;
  }
  __logs.push(String(line));
};
const __pyPrint = (...args) => {
  __pushLog(args.map((a) => __pyStr(a)).join(' '));
};
const __pyStr = (val) => {
  if (val === null || val === undefined) return 'None';
  if (val === true) return 'True';
  if (val === false) return 'False';
  if (Array.isArray(val)) return '[' + val.map((v) => typeof v === 'string' ? ("'" + v + "'") : __pyStr(v)).join(', ') + ']';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
};
const __pyInt = (v) => { const n = parseInt(v, 10); if (Number.isNaN(n)) throw new Error('ValueError: invalid int literal'); return n; };
const __pyFloat = (v) => { const n = parseFloat(v); if (Number.isNaN(n)) throw new Error('ValueError: invalid float literal'); return n; };
const __pyBool = (v) => Boolean(v);
const __pyLen = (v) => (typeof v === 'string' || Array.isArray(v)) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : 0);
const __pyIn = (needle, hay) => Array.isArray(hay) ? hay.includes(needle) : (typeof hay === 'string' ? hay.includes(needle) : (hay && typeof hay === 'object' ? Object.prototype.hasOwnProperty.call(hay, needle) : false));
const __pyIter = (v) => Array.isArray(v) || typeof v === 'string' ? v : (v && typeof v[Symbol.iterator] === 'function' ? v : Object.keys(v || {}));
const __pyRange = (a, b, step = 1) => {
  let start = 0, stop = a;
  if (b !== undefined) { start = a; stop = b; }
  const out = [];
  if (step === 0) throw new Error('ValueError: range() step must not be zero');
  if (step > 0) { for (let i = start; i < stop; i += step) out.push(i); }
  else { for (let i = start; i > stop; i += step) out.push(i); }
  return out;
};
const __pyMin = (a, ...rest) => rest.length ? Math.min(a, ...rest) : Math.min(...a);
const __pyMax = (a, ...rest) => rest.length ? Math.max(a, ...rest) : Math.max(...a);
const __pySum = (arr) => arr.reduce((acc, v) => acc + v, 0);
const __pySorted = (arr) => [...arr].sort((x, y) => (typeof x === 'number' && typeof y === 'number') ? x - y : String(x).localeCompare(String(y)));
if (!String.prototype.__pyFormat) {
  Object.defineProperty(String.prototype, '__pyFormat', {
    configurable: true,
    enumerable: false,
    writable: true,
    value: function (...args) {
      let autoIdx = 0;
      return String(this).replace(/\\{\\{|\\}\\}|\\{(\\d*)\\}/g, (match, idx) => {
        if (match === '{{') return '{';
        if (match === '}}') return '}';
        const i = idx === '' ? autoIdx++ : Number(idx);
        return i < args.length ? __pyStr(args[i]) : match;
      });
    },
  });
}
const math = { sqrt: Math.sqrt, pow: Math.pow, floor: Math.floor, ceil: Math.ceil, pi: Math.PI, e: Math.E, sin: Math.sin, cos: Math.cos };
const random = {
  randint: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
  random: () => Math.random(),
  choice: (arr) => arr[Math.floor(Math.random() * arr.length)]
};
const time = { sleep: () => {}, time: () => Date.now() / 1000 };
const __turtleProto = () => ({
  forward: () => {}, backward: () => {}, left: () => {}, right: () => {},
  penup: () => {}, pendown: () => {}, goto: () => {}, setpos: () => {},
  home: () => {}, color: () => {}, pencolor: () => {}, pensize: () => {},
  speed: () => {}, circle: () => {}, begin_fill: () => {}, end_fill: () => {},
  clear: () => {}, reset: () => {}, done: () => {},
});
const turtle = {
  ...__turtleProto(),
  Turtle: () => __turtleProto(),
  Screen: () => ({ bgcolor: () => {}, title: () => {}, exitonclick: () => {} }),
};
const stage = {
  move_forward: () => {}, moveForward: () => {}, turn_left: () => {}, turnLeft: () => {},
  turn_right: () => {}, turnRight: () => {}, path_clear: () => true, pathClear: () => true,
  at_goal: () => false, atGoal: () => false, fly: () => {}, heading: () => 0,
  has_beacon: () => false, hasBeacon: () => false, coord_x: () => 0, coord_y: () => 0,
  play_note: () => {}, playNote: () => {}, rest: () => {}, say: (...a) => __pyPrint(...a), metric: () => {},
};
const __pyInput = (prompt = '') => {
  if (__inputCursor < __inputs.length) {
    const val = __inputs[__inputCursor++];
    if (prompt) {
      const p = String(prompt);
      const sep = /\\s$/.test(p) ? '' : ' ';
      __pushLog(p + sep + String(val));
    }
    return String(val);
  }
  const err = new Error(String(prompt || 'Input required:'));
  err.__awaitInput = true;
  err.__logs = [...__logs];
  err.__logsTruncated = __logsTruncated;
  throw err;
};
`;

function runOfflinePythonInWorker(transpiledCode, inputs = [], options = {}) {
  const signal = options?.signal;
  if (signal?.aborted) {
    return Promise.resolve({ status: 'stopped', output: 'Execution stopped.', error: '' });
  }
  const preambleLiteral = JSON.stringify(RUNTIME_PREAMBLE);
  const workerSource = `
    const __RUNTIME_PREAMBLE = ${preambleLiteral};
    self.onmessage = function(event) {
      const { code, inputs } = event.data;
      const __inputs = Array.isArray(inputs) ? inputs : [];
      const startTime = performance.now();
      try {
        const fn = new Function(
          '__inputs',
          '"use strict";\\n' +
            __RUNTIME_PREAMBLE +
            '\\n(function(){\\n' +
            code +
            '\\n})();\\nif (__logsTruncated) __logs.push("[Output paused after ${MAX_OUTPUT_LINES} lines to keep your browser responsive.]");\\nreturn { logs: __logs };'
        );
        const result = fn(__inputs);
        self.postMessage({
          status: 'success',
          logs: (result && result.logs) ? result.logs : [],
          executionTime: (performance.now() - startTime).toFixed(2)
        });
      } catch (err) {
        if (err?.__logsTruncated && Array.isArray(err?.__logs)) {
          err.__logs.push('[Output paused after ${MAX_OUTPUT_LINES} lines to keep your browser responsive.]');
        }
        if (err && err.__awaitInput) {
          self.postMessage({
            status: 'await_input',
            prompt: err.message,
            logs: Array.isArray(err.__logs) ? err.__logs : []
          });
          return;
        }
        self.postMessage({
          status: 'error',
          logs: [],
          error: (err && err.message) ? err.message : String(err)
        });
      }
    };
  `;

  return new Promise((resolve) => {
    let worker;
    let settled = false;
    const blobUrl = URL.createObjectURL(new Blob([workerSource], { type: 'application/javascript' }));

    const cleanup = () => {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
      if (worker) worker.terminate();
      URL.revokeObjectURL(blobUrl);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({ status: 'stopped', output: 'Execution stopped by user.', error: '' });
    };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        status: 'error',
        output: '<span class="console-fatal">Execution Error: Timed out after 5 seconds (possible infinite loop).</span>',
        error: 'Execution Error: Timed out after 5 seconds (possible infinite loop).',
      });
    }, EXECUTION_TIMEOUT_MS);

    try {
      worker = new Worker(blobUrl);
      worker.onmessage = (e) => {
        if (settled) return;
        settled = true;
        cleanup();
        const data = e.data || {};
        const escapedLogs = (data.logs || []).map((line) => escapeHtml(line));
        if (data.status === 'await_input') {
          resolve({
            status: 'await_input',
            prompt: data.prompt || 'Input required:',
            output: escapedLogs.join('<br>'),
          });
          return;
        }
        if (data.status === 'success') {
          const outBody = escapedLogs.length > 0 ? escapedLogs.join('<br>') : 'Program finished with no output.';
          resolve({
            status: 'success',
            output: outBody,
            executionTime: data.executionTime,
          });
          return;
        }
        const plainError = `Error: ${data.error || 'Unknown error'}`;
        const errHtml = `<span class="console-fatal">${escapeHtml(plainError)}</span>`;
        resolve({
          status: 'error',
          output: escapedLogs.length > 0 ? `${escapedLogs.join('<br>')}<br>${errHtml}` : errHtml,
          error: plainError,
        });
      };
      worker.onerror = (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        const plainError = `Python Worker Error: ${err.message || 'Execution failed'}`;
        resolve({
          status: 'error',
          output: `<span class="console-fatal">${escapeHtml(plainError)}</span>`,
          error: plainError,
        });
      };
      worker.postMessage({ code: transpiledCode, inputs });
    } catch (err) {
      if (!settled) {
        settled = true;
        cleanup();
        const plainError = err.message || 'Worker creation failed';
        resolve({
          status: 'error',
          output: `<span class="console-fatal">${escapeHtml(plainError)}</span>`,
          error: plainError,
        });
      }
    }
  });
}

/**
 * Runs core Python code in an isolated browser Web Worker (or Node CLI fallback).
 */
export async function executePythonOfflineAsync(code, inputs = [], options = {}) {
  if (!code || !code.trim()) {
    return { status: 'error', output: 'No Python code to execute.', error: 'No Python code to execute.' };
  }

  let transpiled;
  try {
    transpiled = transpilePythonSubset(code);
  } catch (err) {
    const plainError = `Python Syntax Error: ${err.message}`;
    return {
      status: 'error',
      output: `<span class="console-fatal">${escapeHtml(plainError)}</span>`,
      error: plainError,
    };
  }

  if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL?.createObjectURL === 'function') {
    return runOfflinePythonInWorker(transpiled, inputs, options);
  }

  // Node CLI fallback for automated unit tests
  const logs = [];
  const __pyStr = formatOfflineValue;
  const runtimeSrc = `
    const __logs = __outLogs;
    let __inputCursor = 0;
    ${RUNTIME_PREAMBLE.replace('const __logs = [];', '').replace('let __inputCursor = 0;', '')}
    (function() {
      ${transpiled}
    })();
  `;
  try {
    const fn = new Function('__inputs', '__outLogs', runtimeSrc);
    fn(inputs, logs);
    return {
      status: 'success',
      output: logs.length ? logs.map(escapeHtml).join('<br>') : 'Program executed successfully with no output.',
    };
  } catch (err) {
    if (err && err.__awaitInput) {
      return { status: 'await_input', prompt: err.message, output: logs.map(escapeHtml).join('<br>') };
    }
    const plainError = `Python Error: ${err.message}`;
    return {
      status: 'error',
      output: `<span class="console-fatal">${escapeHtml(plainError)}</span>`,
      error: plainError,
    };
  }
}

const MAX_TRACE_STEPS = 200;

/**
 * Executes a Python program in step-trace mode, capturing per-statement variable
 * snapshots and incremental logs (up to 200 frames). Runs synchronously/safely inside Worker or CLI fallback.
 */
export async function executePythonTrace(code, inputs = []) {
  if (!code || !code.trim()) {
    return { status: 'error', steps: [], output: 'No Python code to trace.', error: 'No Python code to trace.' };
  }

  let transpiled;
  try {
    transpiled = transpilePythonSubset(code, { trace: true });
  } catch (err) {
    const plainError = `Python Syntax Error: ${err.message}`;
    return {
      status: 'error',
      steps: [],
      output: `<span class="console-fatal">${escapeHtml(plainError)}</span>`,
      error: plainError,
    };
  }

  const traceHelpers = `
    const __steps = [];
    const __traceStep = (line, codeLine, getVars) => {
      if (__steps.length >= ${MAX_TRACE_STEPS}) return;
      let variables = {};
      try { variables = getVars() || {}; } catch {}
      __steps.push({
        stepIndex: __steps.length,
        line,
        codeLine,
        variables,
        logs: [...__logs],
      });
    };
  `;

  if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL?.createObjectURL === 'function') {
    const preambleLiteral = JSON.stringify(RUNTIME_PREAMBLE + '\n' + traceHelpers);
    return new Promise((resolve) => {
      const workerSource = `
        const __PREAMBLE = ${preambleLiteral};
        self.onmessage = function(event) {
          const { code, inputs } = event.data;
          const __inputs = Array.isArray(inputs) ? inputs : [];
          try {
            const fn = new Function('__inputs', '"use strict";\\n' + __PREAMBLE + '\\n(function(){\\n' + code + '\\n})();\\nreturn { logs: __logs, steps: __steps };');
            const res = fn(__inputs);
            self.postMessage({ status: 'success', logs: res.logs || [], steps: res.steps || [] });
          } catch (err) {
            if (err && err.__awaitInput) {
              self.postMessage({
                status: 'await_input',
                prompt: err.message,
                logs: Array.isArray(err.__logs) ? err.__logs : [],
                steps: []
              });
              return;
            }
            self.postMessage({ status: 'error', error: err?.message || String(err), steps: [] });
          }
        };
      `;
      let worker;
      let settled = false;
      const blobUrl = URL.createObjectURL(new Blob([workerSource], { type: 'application/javascript' }));
      const cleanup = () => {
        clearTimeout(timer);
        if (worker) worker.terminate();
        URL.revokeObjectURL(blobUrl);
      };
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({ status: 'error', steps: [], output: 'Trace timed out after 5s.', error: 'Trace timeout' });
      }, EXECUTION_TIMEOUT_MS);

      try {
        worker = new Worker(blobUrl);
        worker.onmessage = (e) => {
          if (settled) return;
          settled = true;
          cleanup();
          const data = e.data || {};
          if (data.status === 'success') {
            const escapedLogs = (data.logs || []).map((l) => escapeHtml(l));
            resolve({
              status: 'success',
              steps: data.steps || [],
              output: escapedLogs.length ? escapedLogs.join('<br>') : 'Trace completed cleanly.',
            });
          } else {
            resolve({
              status: data.status || 'error',
              prompt: data.prompt,
              steps: data.steps || [],
              output: escapeHtml(data.error || 'Trace failed'),
              error: data.error || 'Trace failed',
            });
          }
        };
        worker.onerror = (err) => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve({ status: 'error', steps: [], output: escapeHtml(err.message || 'Trace worker error'), error: err.message });
        };
        worker.postMessage({ code: transpiled, inputs });
      } catch (err) {
        if (!settled) {
          settled = true;
          cleanup();
          resolve({ status: 'error', steps: [], output: escapeHtml(err.message), error: err.message });
        }
      }
    });
  }

  const logs = [];
  const __pyStr = formatOfflineValue;
  const runtimeSrc = `
    const __logs = __outLogs;
    let __inputCursor = 0;
    ${RUNTIME_PREAMBLE.replace('const __logs = [];', '').replace('let __inputCursor = 0;', '')}
    ${traceHelpers}
    (function() {
      ${transpiled}
    })();
    return __steps;
  `;
  try {
    const fn = new Function('__inputs', '__outLogs', runtimeSrc);
    const steps = fn(inputs, logs);
    return {
      status: 'success',
      steps,
      output: logs.length ? logs.map(escapeHtml).join('<br>') : 'Trace completed cleanly.',
    };
  } catch (err) {
    return {
      status: 'error',
      steps: [],
      output: `<span class="console-fatal">${escapeHtml(err.message)}</span>`,
      error: err.message,
    };
  }
}
