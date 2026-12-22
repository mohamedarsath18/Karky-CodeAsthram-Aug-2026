/**
 * Static runtime capability classifier for CodeAsthram.
 * Determines whether a program executes instantly in an isolated browser Web Worker,
 * runs in-browser via WebAssembly Python (Pyodide) with zero server load,
 * or requires downloading to run in a local desktop IDE (PyTorch, FastAPI, OpenCV, JDK I/O, etc.).
 */

const PYTHON_WORKER_MODULES = new Set(['math', 'random', 'time', 'typing', 'enum', 'copy', 'turtle']);

const PYTHON_PYODIDE_STDLIB = new Set([
  'json',
  're',
  'datetime',
  'collections',
  'itertools',
  'functools',
  'statistics',
  'decimal',
  'fractions',
  'sqlite3',
  'unittest',
  'csv',
  'io',
  'hashlib',
  'base64',
  'string',
  'dataclasses',
  'heapq',
  'bisect',
  'pathlib',
  'asyncio',
  'queue',
]);

const PYTHON_PYODIDE_PACKAGES = {
  numpy: { pyodidePkg: 'numpy', pipPkg: 'numpy', label: 'NumPy' },
  pandas: { pyodidePkg: 'pandas', pipPkg: 'pandas', label: 'Pandas' },
  matplotlib: { pyodidePkg: 'matplotlib', pipPkg: 'matplotlib', label: 'Matplotlib' },
  scipy: { pyodidePkg: 'scipy', pipPkg: 'scipy', label: 'SciPy' },
  sklearn: { pyodidePkg: 'scikit-learn', pipPkg: 'scikit-learn', label: 'Scikit-learn' },
  sympy: { pyodidePkg: 'sympy', pipPkg: 'sympy', label: 'SymPy' },
  statsmodels: { pyodidePkg: 'statsmodels', pipPkg: 'statsmodels', label: 'Statsmodels' },
  networkx: { pyodidePkg: 'networkx', pipPkg: 'networkx', label: 'NetworkX' },
  PIL: { pyodidePkg: 'pillow', pipPkg: 'pillow', label: 'Pillow' },
  bs4: { pyodidePkg: 'beautifulsoup4', pipPkg: 'beautifulsoup4', label: 'BeautifulSoup' },
  seaborn: { pyodidePkg: 'seaborn', pipPkg: 'seaborn', label: 'Seaborn', useMicropip: true },
};

const PYTHON_LOCAL_IDE_PACKAGES = {
  torch: { pipPkg: 'torch', label: 'PyTorch', category: 'Deep Learning (C++/CUDA)' },
  torchvision: { pipPkg: 'torchvision', label: 'TorchVision', category: 'Deep Learning (C++/CUDA)' },
  tensorflow: { pipPkg: 'tensorflow', label: 'TensorFlow', category: 'Deep Learning Runtime' },
  keras: { pipPkg: 'keras', label: 'Keras', category: 'Deep Learning Runtime' },
  transformers: { pipPkg: 'transformers', label: 'HuggingFace Transformers', category: 'LLM / Model Weights' },
  cv2: { pipPkg: 'opencv-python', label: 'OpenCV', category: 'Native C++ Computer Vision' },
  mediapipe: { pipPkg: 'mediapipe', label: 'MediaPipe', category: 'Native Vision Runtime' },
  ultralytics: { pipPkg: 'ultralytics', label: 'Ultralytics YOLO', category: 'Vision Model Runtime' },
  xgboost: { pipPkg: 'xgboost', label: 'XGBoost', category: 'Native C++ ML' },
  lightgbm: { pipPkg: 'lightgbm', label: 'LightGBM', category: 'Native C++ ML' },
  spacy: { pipPkg: 'spacy', label: 'spaCy NLP', category: 'NLP Model Weights' },
  fastapi: { pipPkg: 'fastapi', label: 'FastAPI', extraPip: ['uvicorn'], category: 'Local Web Server Port' },
  uvicorn: { pipPkg: 'uvicorn', label: 'Uvicorn', category: 'Local ASGI Server' },
  flask: { pipPkg: 'flask', label: 'Flask', category: 'Local Web Server Port' },
  django: { pipPkg: 'django', label: 'Django', category: 'Web Framework Server' },
  starlette: { pipPkg: 'starlette', label: 'Starlette', category: 'Web Server Framework' },
  pydantic: { pipPkg: 'pydantic', label: 'Pydantic', category: 'Backend Schema Validation' },
  requests: { pipPkg: 'requests', label: 'Requests', category: 'External HTTP (CORS Restricted)' },
  httpx: { pipPkg: 'httpx', label: 'HTTPX', category: 'External HTTP (CORS Restricted)' },
  aiohttp: { pipPkg: 'aiohttp', label: 'aiohttp', category: 'Async Network Client/Server' },
  websockets: { pipPkg: 'websockets', label: 'WebSockets Server/Client', category: 'Network Socket Runtime' },
  socketio: { pipPkg: 'python-socketio', label: 'Socket.IO', category: 'Network Socket Runtime' },
  sqlalchemy: { pipPkg: 'sqlalchemy', label: 'SQLAlchemy', category: 'Database Engine Driver' },
  psycopg2: { pipPkg: 'psycopg2-binary', label: 'PostgreSQL Driver', category: 'External DB Connection' },
  pymysql: { pipPkg: 'pymysql', label: 'MySQL Driver', category: 'External DB Connection' },
  pymongo: { pipPkg: 'pymongo', label: 'PyMongo', category: 'External DB Connection' },
  redis: { pipPkg: 'redis', label: 'Redis Client', category: 'External Cache Server' },
  pika: { pipPkg: 'pika', label: 'RabbitMQ (Pika)', category: 'Message Broker' },
  paramiko: { pipPkg: 'paramiko', label: 'Paramiko SSH', category: 'SSH Network Protocol' },
  docker: { pipPkg: 'docker', label: 'Docker SDK', category: 'Host Container Daemon' },
  kubernetes: { pipPkg: 'kubernetes', label: 'Kubernetes SDK', category: 'Cluster Control Plane' },
  cryptography: { pipPkg: 'cryptography', label: 'Cryptography', category: 'Native OpenSSL Bindings' },
  jwt: { pipPkg: 'PyJWT', label: 'PyJWT', category: 'Auth Token Library' },
  typer: { pipPkg: 'typer', label: 'Typer CLI', category: 'Terminal CLI App' },
  click: { pipPkg: 'click', label: 'Click CLI', category: 'Terminal CLI App' },
  rich: { pipPkg: 'rich', label: 'Rich Terminal', category: 'Terminal UI App' },
  pyaudio: { pipPkg: 'pyaudio', label: 'PyAudio', category: 'Hardware Microphone I/O' },
  sounddevice: { pipPkg: 'sounddevice', label: 'SoundDevice', category: 'Hardware Audio I/O' },
  whisper: { pipPkg: 'openai-whisper', label: 'Whisper', category: 'Audio Model Weights' },
  argparse: { pipPkg: null, label: 'argparse CLI', category: 'Command-Line Arguments (sys.argv)' },
  subprocess: { pipPkg: null, label: 'subprocess Shell', category: 'Host OS Process Execution' },
  socket: { pipPkg: null, label: 'Raw Sockets', category: 'OS TCP/UDP Sockets' },
  threading: { pipPkg: null, label: 'Multi-Threading', category: 'OS Native Threads' },
  multiprocessing: { pipPkg: null, label: 'Multiprocessing', category: 'OS Subprocess Workers' },
  shutil: { pipPkg: null, label: 'shutil File Ops', category: 'Host Filesystem Operations' },
  os: { pipPkg: null, label: 'os System Calls', category: 'Host Operating System APIs' },
  sys: { pipPkg: null, label: 'sys CLI Runtime', category: 'Host CLI & Interpreter State' },
  ctypes: { pipPkg: null, label: 'ctypes FFI', category: 'Native Shared Libraries' },
  urllib: { pipPkg: null, label: 'urllib Network', category: 'External HTTP (CORS Restricted)' },
  logging: { pipPkg: null, label: 'Python logging', category: 'Local Runtime Diagnostics' },
};

const SAFE_JAVA_IMPORT_PREFIXES = ['java.util.', 'java.lang.', 'java.math.'];

function stripQuotedStringsAndComments(source = '', language = 'python') {
  const src = String(source || '');
  if (language === 'python') {
    return src
      .split('\n')
      .map((line) => {
        const trimmed = line.trim();
        if (/^(?:import|from)\s+/.test(trimmed)) return trimmed;
        return trimmed
          .replace(/#.*$/, '')
          .replace(/(?:f|r|b|u)?"""[\s\S]*?"""/gi, '""')
          .replace(/(?:f|r|b|u)?'''[\s\S]*?'''/gi, "''")
          .replace(/(?:f|r|b|u)?"(?:\\.|[^"\\])*"/gi, '""')
          .replace(/(?:f|r|b|u)?'(?:\\.|[^'\\])*'/gi, "''");
      })
      .join('\n');
  }
  return src
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/`(?:\\.|[^`\\])*`/g, '""')
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''");
}

function extractPythonImportRoots(code = '') {
  const roots = new Set();
  const lines = String(code || '').replace(/\r\n/g, '\n').split('\n');
  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;

    const fromMatch = line.match(/^from\s+([A-Za-z_][A-Za-z0-9_.]*)\s+import\s+/);
    if (fromMatch) {
      roots.add(fromMatch[1].split('.')[0]);
      continue;
    }

    const importMatch = line.match(/^import\s+(.+)$/);
    if (importMatch) {
      const specs = importMatch[1].split(',');
      for (const spec of specs) {
        const clean = spec.trim().split(/\s+as\s+/i)[0]?.trim();
        if (clean) {
          roots.add(clean.split('.')[0]);
        }
      }
    }
  }
  return [...roots];
}

function analyzePythonRuntime(code = '') {
  const roots = extractPythonImportRoots(code);
  const scrubbed = stripQuotedStringsAndComments(code, 'python');

  // Catch unimported alias/module invocations emitted by any custom block
  if (/\b(?:requests|httpx|aiohttp)\s*\./.test(scrubbed) && !roots.includes('requests')) roots.push('requests');
  if (/\b(?:torch|nn|optim)\s*\./.test(scrubbed) && !roots.includes('torch')) roots.push('torch');
  if (/\btf\s*\./.test(scrubbed) && !roots.includes('tensorflow')) roots.push('tensorflow');
  if (/\bcv2\s*\./.test(scrubbed) && !roots.includes('cv2')) roots.push('cv2');
  if (/\bFastAPI\s*\(/.test(scrubbed) && !roots.includes('fastapi')) roots.push('fastapi');
  if (/\bsubprocess\s*\./.test(scrubbed) && !roots.includes('subprocess')) roots.push('subprocess');
  if (/\bnp\s*\./.test(scrubbed) && !roots.includes('numpy')) roots.push('numpy');
  if (/\bpd\s*\./.test(scrubbed) && !roots.includes('pandas')) roots.push('pandas');
  if (/\bplt\s*\./.test(scrubbed) && !roots.includes('matplotlib')) roots.push('matplotlib');

  const localReasons = [];
  const pipPackages = new Set();
  const pyodidePackages = new Set();
  const micropipPackages = new Set();
  const pyodideLabels = [];
  let needsPyodideStdlib = false;

  for (const root of roots) {
    if (PYTHON_WORKER_MODULES.has(root)) {
      continue;
    }

    if (PYTHON_PYODIDE_STDLIB.has(root)) {
      needsPyodideStdlib = true;
      if (root === 'sqlite3') pyodidePackages.add('sqlite3');
      pyodideLabels.push(root);
      continue;
    }

    const wasmPkg = PYTHON_PYODIDE_PACKAGES[root];
    if (wasmPkg) {
      needsPyodideStdlib = true;
      if (wasmPkg.useMicropip) {
        micropipPackages.add(wasmPkg.pyodidePkg);
      } else {
        pyodidePackages.add(wasmPkg.pyodidePkg);
      }
      if (wasmPkg.pipPkg) pipPackages.add(wasmPkg.pipPkg);
      pyodideLabels.push(wasmPkg.label);
      continue;
    }

    const localMeta = PYTHON_LOCAL_IDE_PACKAGES[root];
    if (localMeta) {
      if (localMeta.pipPkg) pipPackages.add(localMeta.pipPkg);
      (localMeta.extraPip || []).forEach((p) => pipPackages.add(p));
      localReasons.push(`${localMeta.label} (${localMeta.category})`);
      continue;
    }

    // Any unrecognized external module is routed safely to Local IDE rather than failing blindly
    pipPackages.add(root);
    localReasons.push(`${root} (External Python Package)`);
  }

  // Also check explicit comprehension syntax or lambda syntax which lightweight worker subset cannot execute
  const usesAdvancedSyntax =
    /\[[^\]]+\s+for\s+[A-Za-z_]\w*\s+in\s+[^\]]+\]/.test(scrubbed) ||
    /\{[^}]+\s+for\s+[A-Za-z_]\w*\s+in\s+[^}]+\}/.test(scrubbed) ||
    /\blambda\s+[A-Za-z_0-9,\s]*:/.test(scrubbed) ||
    /\byield\b/.test(scrubbed) ||
    /^\s*class\s+[A-Za-z_]/m.test(scrubbed);

  if (localReasons.length > 0) {
    const pipList = [...pipPackages];
    const installCmd = pipList.length > 0 ? `pip install ${pipList.join(' ')}` : null;
    const runCmd = installCmd ? `${installCmd} && python script.py` : 'python script.py';

    return {
      tier: 'local-ide',
      language: 'python',
      canRunInBrowser: false,
      canStepDebug: false,
      badgeLabel: 'Local IDE Required',
      engineLabel: 'Desktop Python 3',
      detectedModules: roots,
      pipPackages: pipList,
      pyodidePackages: [],
      micropipPackages: [],
      reasons: localReasons,
      reason: `Uses ${localReasons.slice(0, 3).join(', ')} — download to run safely in a local IDE (VS Code / PyCharm).`,
      ideCommands: installCmd ? ['python -m venv .venv', installCmd, 'python script.py'] : ['python script.py'],
      primaryCommand: runCmd,
      sourceFilename: 'script.py',
    };
  }

  if (needsPyodideStdlib || pyodidePackages.size > 0 || micropipPackages.size > 0 || usesAdvancedSyntax) {
    const summaryList = [...new Set([...pyodideLabels, ...(usesAdvancedSyntax ? ['CPython Syntax'] : [])])];
    return {
      tier: 'pyodide',
      language: 'python',
      canRunInBrowser: true,
      canStepDebug: false,
      badgeLabel: 'Python WASM',
      engineLabel: 'Browser CPython (Pyodide)',
      detectedModules: roots,
      pipPackages: [...pipPackages],
      pyodidePackages: [...pyodidePackages],
      micropipPackages: [...micropipPackages],
      reasons: summaryList,
      reason:
        summaryList.length > 0
          ? `Runs in your browser using Python WebAssembly (${summaryList.slice(0, 3).join(', ')}) — zero server load.`
          : 'Runs directly in your browser using Python WebAssembly — zero server load.',
      ideCommands:
        pipPackages.size > 0
          ? [`pip install ${[...pipPackages].join(' ')}`, 'python script.py']
          : ['python script.py'],
      primaryCommand:
        pipPackages.size > 0 ? `pip install ${[...pipPackages].join(' ')} && python script.py` : 'python script.py',
      sourceFilename: 'script.py',
    };
  }

  return {
    tier: 'worker',
    language: 'python',
    canRunInBrowser: true,
    canStepDebug: true,
    badgeLabel: 'Browser Sandbox',
    engineLabel: 'Instant Python Worker',
    detectedModules: roots,
    pipPackages: [],
    pyodidePackages: [],
    micropipPackages: [],
    reasons: [],
    reason: 'Runs instantaneously inside an isolated browser Web Worker with zero server load.',
    ideCommands: ['python script.py'],
    primaryCommand: 'python script.py',
    sourceFilename: 'script.py',
  };
}

function analyzeJavaRuntime(code = '') {
  const src = String(code || '');
  const scrubbed = stripQuotedStringsAndComments(src, 'java');
  const importMatches = [...src.matchAll(/^\s*import\s+([A-Za-z0-9_.*]+)\s*;/gm)].map((m) => m[1]);

  const localReasons = [];
  for (const imp of importMatches) {
    const isSafe = SAFE_JAVA_IMPORT_PREFIXES.some((prefix) => imp.startsWith(prefix));
    if (!isSafe) {
      localReasons.push(`${imp} (JDK / External Library)`);
    }
  }

  if (/\b(?:FileReader|FileWriter|BufferedReader|Files|Socket|ServerSocket|HttpClient|ProcessBuilder|Thread|Executors)\b/.test(scrubbed)) {
    localReasons.push('Desktop JDK I/O / Concurrency APIs');
  }

  if (localReasons.length > 0) {
    return {
      tier: 'local-ide',
      language: 'java',
      canRunInBrowser: false,
      canStepDebug: false,
      badgeLabel: 'Local JDK Required',
      engineLabel: 'Local JDK (javac + java)',
      detectedModules: importMatches,
      pipPackages: [],
      pyodidePackages: [],
      micropipPackages: [],
      reasons: [...new Set(localReasons)],
      reason: `Uses ${[...new Set(localReasons)].slice(0, 2).join(', ')} — download Main.java to compile cleanly with a local JDK.`,
      ideCommands: ['javac Main.java', 'java Main'],
      primaryCommand: 'javac Main.java && java Main',
      sourceFilename: 'Main.java',
    };
  }

  return {
    tier: 'worker',
    language: 'java',
    canRunInBrowser: true,
    canStepDebug: false,
    badgeLabel: 'Browser Java Sandbox',
    engineLabel: 'Instant Java Worker',
    detectedModules: importMatches,
    pipPackages: [],
    pyodidePackages: [],
    micropipPackages: [],
    reasons: [],
    reason: 'Runs instantaneously inside an isolated browser Web Worker with zero server load.',
    ideCommands: ['javac Main.java', 'java Main'],
    primaryCommand: 'javac Main.java && java Main',
    sourceFilename: 'Main.java',
  };
}

function analyzeJsRuntime(code = '') {
  const src = String(code || '');
  const npmImports = [];
  const esmRe = /^\s*import\s+[\s\S]*?from\s+['"]([^'"]+)['"]/gm;
  const reqRe = /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  let m;
  while ((m = esmRe.exec(src)) !== null) {
    if (!m[1].startsWith('.') && !m[1].startsWith('/')) npmImports.push(m[1]);
  }
  while ((m = reqRe.exec(src)) !== null) {
    if (!m[1].startsWith('.') && !m[1].startsWith('/')) npmImports.push(m[1]);
  }

  if (npmImports.length > 0) {
    const pkgList = [...new Set(npmImports)];
    return {
      tier: 'local-ide',
      language: 'javascript',
      canRunInBrowser: false,
      canStepDebug: false,
      badgeLabel: 'Local Node.js Required',
      engineLabel: 'Node.js Runtime',
      detectedModules: pkgList,
      pipPackages: [],
      npmPackages: pkgList,
      pyodidePackages: [],
      micropipPackages: [],
      reasons: pkgList.map((p) => `${p} (Node / npm Package)`),
      reason: `Uses Node/npm packages (${pkgList.join(', ')}) — download to run with Node.js locally.`,
      ideCommands: [`npm install ${pkgList.join(' ')}`, 'node script.js'],
      primaryCommand: `npm install ${pkgList.join(' ')} && node script.js`,
      sourceFilename: 'script.js',
    };
  }

  return {
    tier: 'worker',
    language: 'javascript',
    canRunInBrowser: true,
    canStepDebug: true,
    badgeLabel: 'Browser V8 Worker',
    engineLabel: 'Instant JS Web Worker',
    detectedModules: [],
    pipPackages: [],
    pyodidePackages: [],
    micropipPackages: [],
    reasons: [],
    reason: 'Runs natively inside an isolated browser Web Worker with zero server load.',
    ideCommands: ['node script.js'],
    primaryCommand: 'node script.js',
    sourceFilename: 'script.js',
  };
}

/**
 * Classifies generated source code into 'worker', 'pyodide', or 'local-ide'.
 * @param {string} code
 * @param {'python'|'javascript'|'java'} [language='python']
 */
export function analyzeProgramRuntime(code = '', language = 'python') {
  const lang = String(language || 'python').toLowerCase();
  if (lang === 'java') return analyzeJavaRuntime(code);
  if (lang === 'javascript') return analyzeJsRuntime(code);
  return analyzePythonRuntime(code);
}
