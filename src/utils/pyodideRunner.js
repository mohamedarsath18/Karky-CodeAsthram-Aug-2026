/**
 * Zero-server Python 3 WebAssembly runtime powered by a dedicated Web Worker
 * (`pyodideWorker.js`) so execution can be interrupted with a 5s timeout or Stop button.
 */

import { escapeHtml } from './sanitizeHtml.js';

const EXECUTION_TIMEOUT_MS = 5000;
let activeWorker = null;
let runSeq = 0;

function resetActiveWorker() {
  if (activeWorker) {
    try {
      activeWorker.terminate();
    } catch {
      // Ignore worker termination cleanup errors
    }
    activeWorker = null;
  }
}

export async function executePythonPyodideAsync(code, inputs = [], options = {}) {
  const { pyodidePackages = [], micropipPackages = [], onStatus, signal } = options;
  if (!code || !String(code).trim()) {
    return { status: 'error', output: 'No Python code to execute.', error: 'No Python code to execute.' };
  }

  if (signal?.aborted) {
    return { status: 'stopped', output: 'Execution stopped.', error: '' };
  }

  if (typeof Worker === 'undefined') {
    return {
      status: 'error',
      cdnUnavailable: true,
      output: '<span class="console-fatal">Python WebAssembly worker is unavailable in this environment.</span>',
      error: 'Worker unavailable',
    };
  }

  const runId = ++runSeq;
  if (!activeWorker) {
    activeWorker = new Worker(new URL('./pyodideWorker.js', import.meta.url), { type: 'module' });
  }
  const worker = activeWorker;

  return new Promise((resolve) => {
    let settled = false;
    let execTimer = null;

    const cleanup = () => {
      if (execTimer) clearTimeout(execTimer);
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      if (signal) signal.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resetActiveWorker();
      resolve({ status: 'stopped', output: 'Execution stopped by user.', error: '' });
    };

    const armTimeout = () => {
      if (execTimer) clearTimeout(execTimer);
      execTimer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resetActiveWorker();
        const msg = `Execution timed out after ${EXECUTION_TIMEOUT_MS / 1000}s (possible infinite loop).`;
        resolve({
          status: 'error',
          output: `<span class="console-fatal">${escapeHtml(msg)}</span>`,
          error: msg,
        });
      }, EXECUTION_TIMEOUT_MS);
    };

    const onMessage = (e) => {
      const data = e.data || {};
      if (data.type === 'status') {
        onStatus?.(data.message);
        return;
      }
      if (data.runId !== runId) return;

      if (data.type === 'executing') {
        onStatus?.(data.message);
        armTimeout();
        return;
      }

      if (data.type !== 'result' || settled) return;
      settled = true;
      cleanup();

      if (data.cdnUnavailable) {
        resolve({
          status: 'error',
          cdnUnavailable: true,
          output: `<span class="console-fatal">${escapeHtml(
            `Could not load Python runner (${data.error || 'offline or network blocked'}).`
          )}</span>`,
          error: data.error || 'Python load failed.',
        });
        return;
      }

      const textOutputHtml = (data.stdoutLines || []).map((line) => escapeHtml(line)).join('<br>');

      if (data.status === 'await_input') {
        resolve({
          status: 'await_input',
          prompt: data.prompt || 'Input required:',
          output: textOutputHtml,
        });
        return;
      }

      if (data.status === 'error') {
        const combinedErr = [...(data.stderrLines || []), data.error || 'Python Error'].filter(Boolean).join('\n');
        resolve({
          status: 'error',
          output: textOutputHtml
            ? `${textOutputHtml}<br><span class="console-fatal">${escapeHtml(combinedErr)}</span>`
            : `<span class="console-fatal">${escapeHtml(combinedErr)}</span>`,
          error: combinedErr,
        });
        return;
      }

      const plotsArr = Array.isArray(data.plots) ? data.plots : [];
      const plotsHtml = plotsArr
        .map(
          (b64, idx) =>
            `<div class="output-file-container"><img src="data:image/png;base64,${b64}" alt="Generated chart ${idx + 1}" class="console-plot-img" /></div>`
        )
        .join('');

      const bodyHtml = [
        textOutputHtml,
        plotsHtml,
        !textOutputHtml && !plotsHtml ? 'Program finished with no output.' : '',
      ]
        .filter(Boolean)
        .join('<br>');

      resolve({
        status: 'success',
        output: bodyHtml,
        hasPlots: plotsArr.length > 0,
      });
    };

    const onError = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      resetActiveWorker();
      const msg = err?.message || 'Python worker crashed.';
      resolve({
        status: 'error',
        output: `<span class="console-fatal">${escapeHtml(msg)}</span>`,
        error: msg,
      });
    };

    if (signal) signal.addEventListener('abort', onAbort, { once: true });
    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    worker.postMessage({ runId, code, inputs, pyodidePackages, micropipPackages });
  });
}
