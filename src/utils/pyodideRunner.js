/**
 * Zero-server Python 3 WebAssembly runtime powered by lazy-loaded Pyodide.
 * Executes real CPython, stdlib, NumPy, Pandas, Scikit-learn, SQLite, BeautifulSoup,
 * and Matplotlib (rendering charts inline as base64 PNG images) directly inside the browser.
 */

import { escapeHtml } from './sanitizeHtml.js';

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/';
const PYODIDE_MODULE_URL = `${PYODIDE_INDEX_URL}pyodide.mjs`;

let pyodideSingletonPromise = null;
const loadedPackagesSet = new Set();

async function ensurePyodideInstance(onStatus) {
  if (!pyodideSingletonPromise) {
    pyodideSingletonPromise = (async () => {
      onStatus?.('Loading Python WebAssembly runtime (~12 MB one-time browser cache)...');
      const mod = await import(/* @vite-ignore */ PYODIDE_MODULE_URL);
      const loadPyodide = mod.loadPyodide || mod.default?.loadPyodide;
      if (typeof loadPyodide !== 'function') {
        throw new Error('Failed to initialize Pyodide WASM loader.');
      }
      return await loadPyodide({ indexURL: PYODIDE_INDEX_URL });
    })().catch((err) => {
      pyodideSingletonPromise = null;
      throw err;
    });
  }
  return await pyodideSingletonPromise;
}

const PRELUDE_PY = `
import builtins as __ca_builtins
import io as __ca_io
import sys as __ca_sys
import base64 as __ca_base64

class __CodeAsthramAwaitInput(Exception):
    def __init__(self, prompt_text):
        super().__init__(prompt_text)
        self.prompt_text = prompt_text

__ca_plots = []
__ca_input_cursor = 0
__ca_inputs = list(__ca_js_inputs) if '__ca_js_inputs' in globals() else []

def __ca_input(prompt_text=""):
    global __ca_input_cursor
    prompt_str = str(prompt_text or "")
    if __ca_input_cursor < len(__ca_inputs):
        val = str(__ca_inputs[__ca_input_cursor])
        __ca_input_cursor += 1
        if prompt_str:
            print(f"{prompt_str}{val}")
        return val
    raise __CodeAsthramAwaitInput(prompt_str or "Input required:")

__ca_builtins.input = __ca_input

def __ca_capture_plt_figures():
    try:
        import matplotlib
        matplotlib.use("AGG", force=True)
        import matplotlib.pyplot as plt
        fig_nums = plt.get_fignums()
        for num in list(fig_nums):
            fig = plt.figure(num)
            buf = __ca_io.BytesIO()
            fig.savefig(buf, format="png", dpi=144, bbox_inches="tight")
            buf.seek(0)
            __ca_plots.append(__ca_base64.b64encode(buf.read()).decode("ascii"))
            plt.close(fig)
    except Exception:
        pass

try:
    import matplotlib as __ca_mpl
    __ca_mpl.use("AGG", force=True)
    import matplotlib.pyplot as __ca_plt
    def __ca_patched_show(*args, **kwargs):
        __ca_capture_plt_figures()
    __ca_plt.show = __ca_patched_show
    def __ca_patched_savefig(*args, **kwargs):
        __ca_capture_plt_figures()
    __ca_plt.savefig = __ca_patched_savefig
except Exception:
    pass
`;

/**
 * Executes Python code cleanly in-browser via WebAssembly (Pyodide), loading required
 * scientific packages on demand and capturing stdout, stderr, input() pauses, and plots.
 */
export async function executePythonPyodideAsync(code, inputs = [], options = {}) {
  const { pyodidePackages = [], micropipPackages = [], onStatus } = options;
  if (!code || !String(code).trim()) {
    return { status: 'error', output: 'No Python code to execute.', error: 'No Python code to execute.' };
  }

  let pyodide;
  try {
    pyodide = await ensurePyodideInstance(onStatus);
  } catch (err) {
    return {
      status: 'error',
      cdnUnavailable: true,
      output: `<span class="console-fatal">${escapeHtml(
        `Unable to load browser Python WebAssembly runtime (${err?.message || 'offline or CDN blocked'}).`
      )}</span>`,
      error: err?.message || 'Pyodide load failed.',
    };
  }

  const missingBuiltin = pyodidePackages.filter((p) => !loadedPackagesSet.has(p));
  const missingMicropip = micropipPackages.filter((p) => !loadedPackagesSet.has(p));

  try {
    if (missingBuiltin.length > 0) {
      onStatus?.(`Loading browser packages: ${missingBuiltin.join(', ')}...`);
      await pyodide.loadPackage(missingBuiltin);
      missingBuiltin.forEach((p) => loadedPackagesSet.add(p));
    }
    if (missingMicropip.length > 0) {
      onStatus?.(`Installing pure-Python wheel: ${missingMicropip.join(', ')}...`);
      await pyodide.loadPackage('micropip');
      const micropip = pyodide.pyimport('micropip');
      for (const pkg of missingMicropip) {
        await micropip.install(pkg);
        loadedPackagesSet.add(pkg);
      }
    }
  } catch (pkgErr) {
    return {
      status: 'error',
      cdnUnavailable: true,
      output: `<span class="console-fatal">${escapeHtml(
        `Could not load package in browser WASM (${pkgErr?.message || 'network unavailable'}).`
      )}</span>`,
      error: pkgErr?.message || 'Package install failed.',
    };
  }

  onStatus?.('Running Python WebAssembly...');

  const stdoutLines = [];
  const stderrLines = [];
  pyodide.setStdout({ batched: (msg) => stdoutLines.push(String(msg)) });
  pyodide.setStderr({ batched: (msg) => stderrLines.push(String(msg)) });

  try {
    pyodide.globals.set('__ca_js_inputs', Array.isArray(inputs) ? inputs : []);
    await pyodide.runPythonAsync(PRELUDE_PY);

    const wrappedUserRun = `
__ca_error_type = None
__ca_await_prompt = None
__ca_error_msg = None
try:
    exec(${JSON.stringify(String(code))}, {"__name__": "__main__"})
    __ca_capture_plt_figures()
except __CodeAsthramAwaitInput as __e:
    __ca_error_type = "await_input"
    __ca_await_prompt = __e.prompt_text
except Exception as __ex:
    import traceback as __tb
    __ca_error_type = "error"
    __ca_error_msg = __tb.format_exc()
(__ca_error_type, __ca_await_prompt, __ca_error_msg, list(__ca_plots))
`;
    const pyResult = await pyodide.runPythonAsync(wrappedUserRun);
    const [errType, awaitPrompt, errMsg, plotList] = pyResult?.toJs ? pyResult.toJs() : [null, null, null, []];
    pyResult?.destroy?.();

    const textOutputHtml = stdoutLines.map((line) => escapeHtml(line)).join('<br>');

    if (errType === 'await_input') {
      return {
        status: 'await_input',
        prompt: awaitPrompt || 'Input required:',
        output: textOutputHtml,
      };
    }

    if (errType === 'error') {
      const combinedErr = [...stderrLines, errMsg || 'Python WASM Error'].filter(Boolean).join('\n');
      return {
        status: 'error',
        output: textOutputHtml
          ? `${textOutputHtml}<br><span class="console-fatal">${escapeHtml(combinedErr)}</span>`
          : `<span class="console-fatal">${escapeHtml(combinedErr)}</span>`,
        error: combinedErr,
      };
    }

    const plotsArr = Array.isArray(plotList) ? plotList : [];
    const plotsHtml = plotsArr
      .map(
        (b64, idx) =>
          `<div class="output-file-container"><img src="data:image/png;base64,${b64}" alt="Generated chart ${idx + 1}" class="console-plot-img" /></div>`
      )
      .join('');

    const badgeNote =
      '<div class="output-file-note">Executed locally in your browser via Python WebAssembly (zero server load).</div>';
    const bodyHtml = [
      textOutputHtml,
      plotsHtml,
      !textOutputHtml && !plotsHtml ? 'Program executed successfully with no output.' : '',
    ]
      .filter(Boolean)
      .join('<br>');

    return {
      status: 'success',
      output: `${bodyHtml}${badgeNote}`,
      hasPlots: plotsArr.length > 0,
    };
  } catch (err) {
    const msg = err?.message || 'Python WebAssembly execution failed.';
    return {
      status: 'error',
      output: `<span class="console-fatal">${escapeHtml(msg)}</span>`,
      error: msg,
    };
  }
}
