/**
 * Dedicated Web Worker hosting Pyodide WebAssembly Python execution so infinite
 * loops and heavy computations stay off the UI thread and can be terminated cleanly.
 */

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/';
const PYODIDE_MODULE_URL = `${PYODIDE_INDEX_URL}pyodide.mjs`;
const MAX_OUTPUT_LINES = 500;

let pyodidePromise = null;
const loadedPackages = new Set();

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
            sep = "" if prompt_str.endswith((" ", ":", "\\t")) else " "
            if prompt_str.endswith(":"):
                sep = " "
            print(f"{prompt_str}{sep}{val}")
        else:
            print(val)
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

async function getPyodide() {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      self.postMessage({ type: 'status', message: 'Preparing Python libraries...' });
      const mod = await import(/* @vite-ignore */ PYODIDE_MODULE_URL);
      const loadPyodide = mod.loadPyodide || mod.default?.loadPyodide;
      if (typeof loadPyodide !== 'function') {
        throw new Error('Failed to start Python runner.');
      }
      return await loadPyodide({ indexURL: PYODIDE_INDEX_URL });
    })().catch((err) => {
      pyodidePromise = null;
      throw err;
    });
  }
  return await pyodidePromise;
}

self.onmessage = async (event) => {
  const { runId, code, inputs = [], pyodidePackages = [], micropipPackages = [] } = event.data || {};
  let pyodide;
  try {
    pyodide = await getPyodide();
  } catch (err) {
    self.postMessage({
      type: 'result',
      runId,
      status: 'error',
      cdnUnavailable: true,
      error: err?.message || 'Python runner failed to load.',
    });
    return;
  }

  try {
    const missingBuiltin = pyodidePackages.filter((p) => !loadedPackages.has(p));
    const missingMicropip = micropipPackages.filter((p) => !loadedPackages.has(p));
    if (missingBuiltin.length > 0) {
      self.postMessage({ type: 'status', message: `Loading libraries: ${missingBuiltin.join(', ')}...` });
      await pyodide.loadPackage(missingBuiltin);
      missingBuiltin.forEach((p) => loadedPackages.add(p));
    }
    if (missingMicropip.length > 0) {
      self.postMessage({ type: 'status', message: `Installing packages: ${missingMicropip.join(', ')}...` });
      await pyodide.loadPackage('micropip');
      const micropip = pyodide.pyimport('micropip');
      for (const pkg of missingMicropip) {
        await micropip.install(pkg);
        loadedPackages.add(pkg);
      }
    }
  } catch (pkgErr) {
    self.postMessage({
      type: 'result',
      runId,
      status: 'error',
      cdnUnavailable: true,
      error: pkgErr?.message || 'Could not load libraries.',
    });
    return;
  }

  // Signal main thread that dependency setup is finished and user code timeout starts now
  self.postMessage({ type: 'executing', runId, message: 'Running Python...' });

  const stdoutLines = [];
  const stderrLines = [];
  let truncated = false;

  const pushStdout = (line) => {
    if (stdoutLines.length >= MAX_OUTPUT_LINES) {
      truncated = true;
      return;
    }
    stdoutLines.push(String(line));
  };

  pyodide.setStdout({
    batched: (msg) => {
      String(msg || '')
        .split('\n')
        .forEach((chunk) => pushStdout(chunk));
    },
  });
  pyodide.setStderr({
    batched: (msg) => {
      if (stderrLines.length < 100) stderrLines.push(String(msg));
    },
  });

  try {
    pyodide.globals.set('__ca_js_inputs', Array.isArray(inputs) ? inputs : []);
    await pyodide.runPythonAsync(PRELUDE_PY);

    const wrappedUserRun = `
__ca_error_type = None
__ca_await_prompt = None
__ca_error_msg = None
try:
    exec(${JSON.stringify(String(code || ''))}, {"__name__": "__main__"})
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

    if (truncated) {
      stdoutLines.push(`[Output paused after ${MAX_OUTPUT_LINES} lines to keep your browser responsive.]`);
    }

    self.postMessage({
      type: 'result',
      runId,
      status: errType === 'await_input' ? 'await_input' : errType === 'error' ? 'error' : 'success',
      prompt: awaitPrompt || 'Input required:',
      stdoutLines,
      stderrLines,
      error: errMsg || '',
      plots: Array.isArray(plotList) ? plotList : [],
    });
  } catch (err) {
    self.postMessage({
      type: 'result',
      runId,
      status: 'error',
      stdoutLines,
      stderrLines,
      error: err?.message || 'Python execution failed.',
    });
  }
};
