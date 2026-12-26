/**
 * Client-side JavaScript execution engine for CodeAsthram.
 * Executes user code inside an isolated Web Worker (with a strict timeout) when
 * running in a browser, preventing DOM/storage access and infinite-loop freezes.
 * Falls back to a direct AsyncFunction scope in Node.js CLI test environments.
 */

import { escapeHtml } from './sanitizeHtml.js';

const EXECUTION_TIMEOUT_MS = 5000;
const MAX_OUTPUT_LINES = 500;

function formatLogArg(arg) {
  if (arg === null) return 'null';
  if (arg === undefined) return 'undefined';
  if (arg instanceof Set) {
    return `Set(${arg.size}) { ${Array.from(arg).map((v) => formatLogArg(v)).join(', ')} }`;
  }
  if (arg instanceof Map) {
    return `Map(${arg.size}) { ${Array.from(arg.entries()).map(([k, v]) => `${formatLogArg(k)} => ${formatLogArg(v)}`).join(', ')} }`;
  }
  if (typeof arg === 'object') {
    try {
      return JSON.stringify(arg, null, 2);
    } catch {
      return String(arg);
    }
  }
  return String(arg);
}

function outputTextWithLogs(logs, errorText) {
  const formattedError = `<span class="console-fatal">${escapeHtml(errorText)}</span>`;
  if (logs.length > 0) {
    return `${logs.join('<br>')}<br>${formattedError}`;
  }
  return formattedError;
}

function runInIsolatedWorker(code, inputs = [], options = {}) {
  const timeoutMs = options.timeoutMs ?? EXECUTION_TIMEOUT_MS;
  const signal = options.signal;
  if (signal?.aborted) {
    return Promise.resolve({ status: 'stopped', output: 'Execution stopped.', error: '' });
  }
  return new Promise((resolve) => {
    const workerSource = `
      "use strict";
      const MAX_LOGS = ${MAX_OUTPUT_LINES};
      function formatArg(arg) {
        if (arg === null) return "null";
        if (arg === undefined) return "undefined";
        if (arg instanceof Set) {
          return "Set(" + arg.size + ") { " + Array.from(arg).map(formatArg).join(", ") + " }";
        }
        if (arg instanceof Map) {
          return "Map(" + arg.size + ") { " + Array.from(arg.entries()).map(function(e) { return formatArg(e[0]) + " => " + formatArg(e[1]); }).join(", ") + " }";
        }
        if (typeof arg === "object") {
          try { return JSON.stringify(arg, null, 2); } catch (_) { return String(arg); }
        }
        return String(arg);
      }
      self.onmessage = async (event) => {
        const userCode = event.data && typeof event.data.code === "string" ? event.data.code : "";
        const providedInputs = Array.isArray(event.data?.inputs) ? event.data.inputs : [];
        let inputCursor = 0;
        const logs = [];
        let truncated = false;
        const pushLog = (type, text) => {
          if (logs.length >= MAX_LOGS) {
            truncated = true;
            return;
          }
          logs.push({ type, text });
        };
        const safeConsole = {
          log: (...args) => pushLog("log", args.map(formatArg).join(" ")),
          error: (...args) => pushLog("error", args.map(formatArg).join(" ")),
          warn: (...args) => pushLog("warn", args.map(formatArg).join(" ")),
          info: (...args) => pushLog("info", args.map(formatArg).join(" ")),
        };
        const safePrompt = (msg = "Input required:") => {
          if (inputCursor < providedInputs.length) {
            const val = String(providedInputs[inputCursor++] ?? "");
            const p = String(msg || "Input:");
            const sep = /\\s$/.test(p) ? "" : " ";
            pushLog("info", p + sep + val);
            return val;
          }
          const err = new Error("__AWAIT_INPUT__");
          err.__awaitInput = true;
          err.prompt = String(msg || "Input required:");
          throw err;
        };
        const safeAlert = (msg) => pushLog("alert", String(msg ?? ""));
        try {
          const AsyncFunction = Object.getPrototypeOf(async function() {}).constructor;
          const runner = new AsyncFunction("console", "prompt", "alert", '"use strict";\\n' + userCode);
          const start = performance.now();
          await runner(safeConsole, safePrompt, safeAlert);
          const end = performance.now();
          if (truncated) {
            logs.push({ type: "warn", text: "[Output paused after " + MAX_LOGS + " lines to keep your browser responsive.]" });
          }
          self.postMessage({ status: "success", logs, executionTime: (end - start).toFixed(2) });
        } catch (err) {
          if (truncated) {
            logs.push({ type: "warn", text: "[Output paused after " + MAX_LOGS + " lines to keep your browser responsive.]" });
          }
          if (err && err.__awaitInput) {
            self.postMessage({ status: "await_input", logs, prompt: err.prompt || "Input required:" });
            return;
          }
          self.postMessage({
            status: "error",
            logs,
            errorName: err && err.name ? String(err.name) : "Error",
            errorMessage: err && err.message ? String(err.message) : String(err),
          });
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
      resolve({ status: 'stopped', output: 'Execution stopped by user.', error: '' });
    };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        status: 'error',
        output: outputTextWithLogs([], `JavaScript Execution Error: Execution timed out after ${timeoutMs / 1000}s (possible infinite loop).`),
        error: 'TimeoutError: Execution timed out',
      });
    }, timeoutMs);

    try {
      worker = new Worker(workerUrl);
      worker.onmessage = (e) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();

        const data = e.data || {};
        const htmlLogs = (data.logs || []).map((entry) => {
          const safe = escapeHtml(entry.text);
          switch (entry.type) {
            case 'error':
              return `<span class="console-error">[ERROR] ${safe}</span>`;
            case 'warn':
              return `<span class="console-warn">[WARN] ${safe}</span>`;
            case 'info':
              return `<span class="console-info">[INFO] ${safe}</span>`;
            case 'alert':
              return `<span class="console-alert">[ALERT] ${safe}</span>`;
            default:
              return safe;
          }
        });

        if (data.status === 'await_input') {
          resolve({
            status: 'await_input',
            output: htmlLogs.join('<br>'),
            prompt: data.prompt || 'Input required:',
          });
        } else if (data.status === 'success') {
          resolve({
            status: 'success',
            output: htmlLogs.length > 0 ? htmlLogs.join('<br>') : 'Program executed successfully with no output.',
            executionTime: data.executionTime,
          });
        } else {
          const errorText = `JavaScript Execution Error: ${data.errorName || 'Error'}: ${data.errorMessage || 'Unknown error'}`;
          resolve({
            status: 'error',
            output: outputTextWithLogs(htmlLogs, errorText),
            error: `${data.errorName || 'Error'}: ${data.errorMessage || 'Unknown error'}`,
          });
        }
      };

      worker.onerror = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        const msg = err?.message || 'Worker execution failed';
        resolve({
          status: 'error',
          output: outputTextWithLogs([], `JavaScript Execution Error: ${msg}`),
          error: msg,
        });
      };

      worker.postMessage({ code, inputs });
    } catch (err) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve({
        status: 'error',
        output: outputTextWithLogs([], `JavaScript Execution Error: ${err.message}`),
        error: err.message,
      });
    }
  });
}

export async function executeJSCode(code, inputs = [], options = {}) {
  if (!code || typeof code !== 'string' || !code.trim()) {
    return {
      status: 'error',
      output: 'No JavaScript code to execute.',
    };
  }

  // Prefer isolated Web Worker in browser environments
  if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL?.createObjectURL === 'function') {
    return runInIsolatedWorker(code, inputs, options);
  }

  // Direct AsyncFunction fallback for non-browser CLI test scripts
  const outputLogs = [];
  let inputCursor = 0;
  const customConsole = {
    log: (...args) => outputLogs.push(escapeHtml(args.map(formatLogArg).join(' '))),
    error: (...args) => outputLogs.push(`<span class="console-error">[ERROR] ${escapeHtml(args.map(formatLogArg).join(' '))}</span>`),
    warn: (...args) => outputLogs.push(`<span class="console-warn">[WARN] ${escapeHtml(args.map(formatLogArg).join(' '))}</span>`),
    info: (...args) => outputLogs.push(`<span class="console-info">[INFO] ${escapeHtml(args.map(formatLogArg).join(' '))}</span>`),
  };

  const customPrompt = (msg = 'Input required:') => {
    if (inputCursor < inputs.length) {
      const val = String(inputs[inputCursor++] ?? '');
      outputLogs.push(`<span class="console-info">[INFO] ${escapeHtml(String(msg || 'Input:'))} ${escapeHtml(val)}</span>`);
      return val;
    }
    const err = new Error('__AWAIT_INPUT__');
    err.__awaitInput = true;
    err.prompt = String(msg || 'Input required:');
    throw err;
  };
  const customAlert = (msg) => {
    outputLogs.push(`<span class="console-alert">[ALERT] ${escapeHtml(String(msg ?? ''))}</span>`);
  };

  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    const runner = new AsyncFunction('console', 'prompt', 'alert', `"use strict";\n${code}`);

    const startTime = performance.now();
    await runner(customConsole, customPrompt, customAlert);
    const endTime = performance.now();

    return {
      status: 'success',
      output: outputLogs.length > 0 ? outputLogs.join('<br>') : 'Program executed successfully with no output.',
      executionTime: (endTime - startTime).toFixed(2),
    };
  } catch (err) {
    if (err && err.__awaitInput) {
      return {
        status: 'await_input',
        output: outputLogs.join('<br>'),
        prompt: err.prompt || 'Input required:',
      };
    }
    const errorText = `JavaScript Execution Error: ${err.name}: ${err.message}`;
    return {
      status: 'error',
      output: outputTextWithLogs(outputLogs, errorText),
      error: `${err.name}: ${err.message}`,
    };
  }
}

const MAX_JS_TRACE_STEPS = 200;

function instrumentJsForTrace(code) {
  const lines = String(code || '').replace(/\r\n/g, '\n').split('\n');
  const declared = new Set();
  const out = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    out.push(raw);

    const declMatch = trimmed.match(/^(?:let|const|var)\s+([A-Za-z_$][\w$]*)/);
    if (declMatch) declared.add(declMatch[1]);
    const fnMatch = trimmed.match(/^for\s*\(\s*(?:let|var)\s+([A-Za-z_$][\w$]*)/);
    if (fnMatch) declared.add(fnMatch[1]);

    if (
      !trimmed ||
      trimmed.startsWith('//') ||
      trimmed.startsWith('/*') ||
      trimmed === '{' ||
      trimmed === '}' ||
      trimmed.endsWith('{') ||
      trimmed.startsWith('function ') ||
      trimmed.startsWith('class ')
    ) {
      continue;
    }

    const varChecks = [...declared]
      .map((v) => `try{if(typeof ${v}!=='undefined'&&typeof ${v}!=='function')__snap[${JSON.stringify(v)}]=__formatJs(${v});}catch{}`)
      .join('');
    out.push(`__traceStep(${i + 1}, ${JSON.stringify(trimmed)}, ()=>{const __snap={};${varChecks};return __snap;});`);
  }

  return out.join('\n');
}

/**
 * Traces beginner/intermediate JavaScript line-by-line cleanly inside an isolated Worker or CLI fallback.
 */
export async function executeJsTrace(code) {
  if (!code || typeof code !== 'string' || !code.trim()) {
    return { status: 'error', steps: [], output: 'No JavaScript code to trace.' };
  }

  const instrumented = instrumentJsForTrace(code);
  const preamble = `
    const __steps = [];
    const __logs = [];
    const __formatJs = (v) => {
      if (v === null) return 'null';
      if (v === undefined) return 'undefined';
      if (typeof v === 'object') {
        try { return JSON.stringify(v); } catch { return String(v); }
      }
      return String(v);
    };
    const __traceStep = (line, codeLine, getVars) => {
      if (__steps.length >= ${MAX_JS_TRACE_STEPS}) return;
      let variables = {};
      try { variables = getVars() || {}; } catch {}
      __steps.push({ stepIndex: __steps.length, line, codeLine, variables, logs: [...__logs] });
    };
    const console = {
      log: (...args) => __logs.push(args.map(__formatJs).join(' ')),
      info: (...args) => __logs.push(args.map(__formatJs).join(' ')),
      warn: (...args) => __logs.push(args.map(__formatJs).join(' ')),
      error: (...args) => __logs.push(args.map(__formatJs).join(' ')),
    };
    const prompt = () => '';
    const alert = (msg) => __logs.push(String(msg ?? ''));
  `;

  if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL?.createObjectURL === 'function') {
    const preambleLit = JSON.stringify(preamble);
    return new Promise((resolve) => {
      const workerSrc = `
        const __PREAMBLE = ${preambleLit};
        self.onmessage = async (event) => {
          try {
            const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
            const fn = new AsyncFunction('"use strict";\\n' + __PREAMBLE + '\\n' + event.data.code + '\\nreturn { logs: __logs, steps: __steps };');
            const res = await fn();
            self.postMessage({ status: 'success', logs: res.logs || [], steps: res.steps || [] });
          } catch (err) {
            self.postMessage({ status: 'error', error: err?.message || String(err), steps: [] });
          }
        };
      `;
      let worker;
      let settled = false;
      const url = URL.createObjectURL(new Blob([workerSrc], { type: 'application/javascript' }));
      const cleanup = () => {
        clearTimeout(timer);
        if (worker) worker.terminate();
        URL.revokeObjectURL(url);
      };
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({ status: 'error', steps: [], output: 'Trace timed out after 5s.', error: 'Timeout' });
      }, EXECUTION_TIMEOUT_MS);

      try {
        worker = new Worker(url);
        worker.onmessage = (e) => {
          if (settled) return;
          settled = true;
          cleanup();
          const data = e.data || {};
          if (data.status === 'success') {
            resolve({
              status: 'success',
              steps: data.steps || [],
              output: (data.logs || []).length ? data.logs.map(escapeHtml).join('<br>') : 'Trace completed cleanly.',
            });
          } else {
            resolve({ status: 'error', steps: [], output: escapeHtml(data.error || 'Trace failed'), error: data.error });
          }
        };
        worker.onerror = (err) => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve({ status: 'error', steps: [], output: escapeHtml(err.message || 'Trace error'), error: err.message });
        };
        worker.postMessage({ code: instrumented });
      } catch (err) {
        if (!settled) {
          settled = true;
          cleanup();
          resolve({ status: 'error', steps: [], output: escapeHtml(err.message), error: err.message });
        }
      }
    });
  }

  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    const runner = new AsyncFunction(`"use strict";\n${preamble}\n${instrumented}\nreturn { logs: __logs, steps: __steps };`);
    const res = await runner();
    return {
      status: 'success',
      steps: res.steps || [],
      output: res.logs.length ? res.logs.map(escapeHtml).join('<br>') : 'Trace completed cleanly.',
    };
  } catch (err) {
    return {
      status: 'error',
      steps: [],
      output: escapeHtml(err?.message || String(err)),
      error: err?.message || String(err),
    };
  }
}
