// src/components/CodePanel.jsx
import React, { Suspense, forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import EditorModule from 'react-simple-code-editor';

const Editor = EditorModule?.default || EditorModule;
import { highlightCode, usePrismGrammars } from '../utils/prismHighlight';
import { safeSetHtml } from '../utils/sanitizeHtml';
import { useToolbarRoving } from '../utils/useToolbarRoving';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { getStudentErrorHint } from '../utils/studentErrorHints';
import {
  CheckIcon,
  CodeIcon,
  ConsoleIcon,
  CopyIcon,
  DownloadIcon,
  EnterKeyIcon,
  ExpandModalIcon,
  HeroRunPlayIcon,
  HidePanelIcon,
  LangBadgeIcon,
  LineNumberIcon,
  PauseIcon,
  RunIcon,
  ShowPanelIcon,
  SplitViewIcon,
  StepOverIcon,
} from './icons/StudioIcons';
import '../CodePanel.css';
import { executeJavaCodeAsync } from '../utils/javaRunner';
import { executeJSCode, executeJsTrace } from '../utils/jsRunner';
import { executePythonOfflineAsync, executePythonTrace } from '../utils/pythonFallbackRunner';
import { executePythonPyodideAsync } from '../utils/pyodideRunner';
import { analyzeProgramRuntime } from '../utils/runtimeClassifier';
import { downloadLocalIdeBundle, downloadPolyglotBundle } from '../utils/projectBundler';
import { classifyStageApplicability, executeStageProgram } from '../engine/stageEngine';
import VisualStage from './stage/VisualStage';
import MemoryBoard from './debugger/MemoryBoard';
import ChallengeBanner from '../games/ChallengeBanner';

const CodeExecutionModal = lazyWithRetry(() => import('./modals/CodeExecutionModal'), 'CodeExecutionModal');
const InputPromptModal = lazyWithRetry(() => import('./modals/InputPromptModal'), 'InputPromptModal');

const LANGUAGE_LABELS = {
  python: { name: 'Python', label: 'script.py', colorClass: 'python' },
  javascript: { name: 'JavaScript', label: 'script.js', colorClass: 'javascript' },
  java: { name: 'Java', label: 'Main.java', colorClass: 'java' },
};

const PANEL_WIDTH_STORAGE_KEY = 'codeasthram-panel-width-v1';
const DEFAULT_PANEL_WIDTH = 452;
const MIN_PANEL_WIDTH = 310;
const MAX_PANEL_WIDTH = 780;

function stripHtmlForParity(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(div|p|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\r\n/g, '\n')
    .trim();
}

function readInitialPanelWidth() {
  try {
    const stored = Number(window.localStorage.getItem(PANEL_WIDTH_STORAGE_KEY));
    if (Number.isFinite(stored) && stored >= MIN_PANEL_WIDTH && stored <= MAX_PANEL_WIDTH) {
      return stored;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_PANEL_WIDTH;
}

const CodePanel = forwardRef(function CodePanel(
  {
    code,
    allCodes = null,
    compatibility = null,
    activeCodeLines = null,
    compareMode: controlledCompareMode,
    onCompareModeChange = null,
    getWorkspaceXml = null,
    isCollapsed,
    onToggleCollapse,
    onDownload,
    currentLanguage = 'python',
    onSelectLanguage = null,
    runtimeCapability = null,
    onLocateCodeLine,
    activeCodeLine = null,
    isSplitView = false,
    onToggleSplitView,
    activeChallenge = null,
    externalStageSession = null,
    challengeBlockCount = 0,
    challengeResult = null,
    hasNextChallenge = false,
    onRunChallenge,
    onResetChallenge,
    onClearChallenge,
    onNextChallenge,
    onExitChallenge,
    pendingRunStamp = 0,
    onExecutingChange,
  },
  ref
) {
  const [activeTab, setActiveTab] = useState('code');
  const [internalCompareMode, setInternalCompareMode] = useState(false);
  const isControlledCompare = typeof controlledCompareMode === 'boolean';
  const compareMode = isControlledCompare ? controlledCompareMode : internalCompareMode;
  const [copiedCompareLang, setCopiedCompareLang] = useState(null);
  const [parityResult, setParityResult] = useState(null);
  const [isParityRunning, setIsParityRunning] = useState(false);
  const [zipExported, setZipExported] = useState(false);
  const [isOutputStale, setIsOutputStale] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showExecutionModal, setShowExecutionModal] = useState(false);
  const [executionOutput, setExecutionOutput] = useState('');
  const [executionError, setExecutionError] = useState('');
  const [hasExecuted, setHasExecuted] = useState(false);
  const [executionStatusMsg, setExecutionStatusMsg] = useState('');
  const [clearOnRun, setClearOnRun] = useState(true);
  const [cdnFallbackPrompt, setCdnFallbackPrompt] = useState(false);
  const [cmdCopied, setCmdCopied] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [awaitingPrompt, setAwaitingPrompt] = useState('');
  const [isSubmittingInput, setIsSubmittingInput] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [panelWidth, setPanelWidth] = useState(readInitialPanelWidth);
  const [isResizing, setIsResizing] = useState(false);
  const [inlineInputVal, setInlineInputVal] = useState('');
  const [debugSession, setDebugSession] = useState(null);
  const [stageSession, setStageSession] = useState(null);
  const [stageActiveLine, setStageActiveLine] = useState(null);
  const [collectedStageInputs, setCollectedStageInputs] = useState(null);

  const copyTimerRef = useRef(null);
  const offlineInputsRef = useRef([]);
  const pendingDebugTraceRef = useRef(false);
  const runTokenRef = useRef(0);
  const parityTokenRef = useRef(0);
  const abortCtrlRef = useRef(null);
  const lastProcessedRunStampRef = useRef(0);
  const tablistRef = useRef(null);
  const runCacheRef = useRef({ python: null, javascript: null, java: null });
  const widthBeforeCompareRef = useRef(null);

  const updateRunCache = (lang, sourceCode, patch) => {
    const prev = runCacheRef.current[lang] || {
      code: sourceCode,
      executionOutput: '',
      executionError: '',
      stageSession: null,
    };
    runCacheRef.current[lang] = { ...prev, code: sourceCode, ...patch };
  };

  useEffect(() => {
    onExecutingChange?.(isExecuting);
  }, [isExecuting, onExecutingChange]);

  const handleStopExecution = () => {
    runTokenRef.current += 1;
    if (abortCtrlRef.current) {
      abortCtrlRef.current.abort();
      abortCtrlRef.current = null;
    }
    setIsExecuting(false);
    setExecutionStatusMsg('');
    setAwaitingPrompt('');
    setOfflineMode(false);
    setExecutionOutput((prev) =>
      prev ? `${prev}<br><span class="console-warn">[Stopped by student]</span>` : 'Execution stopped.'
    );
  };
  const inlineOutputRef = useRef(null);
  const codeWrapperRef = useRef(null);

  const activeDebugStep = debugSession ? debugSession.steps[debugSession.stepIndex] || null : null;
  const effectiveActiveLine = activeDebugStep?.line || stageActiveLine || activeCodeLine;

  useEffect(() => {
    if (isCollapsed || !effectiveActiveLine || !codeWrapperRef.current) return;
    if (activeTab !== 'code' && !isSplitView) return;
    const wrapper = codeWrapperRef.current;
    const lineHeight = 21;
    const targetTop = 14 + (effectiveActiveLine - 1) * lineHeight;
    const targetBottom = targetTop + lineHeight;
    const viewTop = wrapper.scrollTop;
    const viewBottom = viewTop + wrapper.clientHeight;
    if (targetTop < viewTop + 8) {
      wrapper.scrollTo({ top: Math.max(0, targetTop - 16), behavior: 'smooth' });
    } else if (targetBottom > viewBottom - 8) {
      wrapper.scrollTo({ top: Math.max(0, targetBottom - wrapper.clientHeight + 24), behavior: 'smooth' });
    }
  }, [isCollapsed, activeTab, isSplitView, effectiveActiveLine]);

  useEffect(() => {
    if (!debugSession?.isPlaying) return undefined;
    const timer = setInterval(() => {
      setDebugSession((prev) => {
        if (!prev || !prev.isPlaying) return prev;
        if (prev.stepIndex >= prev.steps.length - 1) {
          return { ...prev, isPlaying: false };
        }
        return { ...prev, stepIndex: prev.stepIndex + 1 };
      });
    }, 550);
    return () => clearInterval(timer);
  }, [debugSession?.isPlaying]);

  useEffect(() => {
    if (activeDebugStep?.codeLine && onLocateCodeLine) {
      onLocateCodeLine(activeDebugStep.codeLine);
    }
  }, [activeDebugStep?.stepIndex, activeDebugStep?.codeLine, onLocateCodeLine]);

  const stageApplicability = useMemo(
    () => classifyStageApplicability(code, currentLanguage, activeChallenge),
    [code, currentLanguage, activeChallenge]
  );

  const effectiveRuntime = useMemo(
    () => runtimeCapability || analyzeProgramRuntime(code, currentLanguage),
    [runtimeCapability, code, currentLanguage]
  );
  const isLocalIdeOnly = !activeChallenge && effectiveRuntime.tier === 'local-ide';
  const isPyodideTier = !activeChallenge && effectiveRuntime.tier === 'pyodide';

  useEffect(() => {
    runTokenRef.current += 1;
    if (abortCtrlRef.current) {
      abortCtrlRef.current.abort();
      abortCtrlRef.current = null;
    }
    setDebugSession(null);
    setStageActiveLine(null);
    setCollectedStageInputs(null);
    setExecutionStatusMsg('');
    setCdnFallbackPrompt(false);
    setAwaitingPrompt('');
    setIsExecuting(false);
    setOfflineMode(false);
    pendingDebugTraceRef.current = false;
    setParityResult(null);

    const cached = runCacheRef.current[currentLanguage];
    if (cached && (cached.executionOutput || cached.executionError || cached.stageSession)) {
      setExecutionOutput(cached.executionOutput || '');
      setExecutionError(cached.executionError || '');
      setHasExecuted(Boolean(cached.executionOutput || cached.executionError));
      setStageSession(cached.stageSession || null);
      setIsOutputStale(cached.code !== code);
    } else {
      setExecutionOutput('');
      setExecutionError('');
      setHasExecuted(false);
      setStageSession(null);
      setIsOutputStale(false);
    }
  }, [code, currentLanguage]);

  useEffect(() => {
    if (!stageApplicability.applicable && activeTab === 'stage') {
      setActiveTab('code');
    }
  }, [stageApplicability.applicable, activeTab]);

  useEffect(() => {
    if (!activeChallenge && activeTab === 'stage' && stageApplicability.applicable && !stageSession && code.trim()) {
      const sim = executeStageProgram(code, currentLanguage, {
        requireExplicitInputs: stageApplicability.requiresInputs,
        userInputs: collectedStageInputs,
      });
      setStageSession(sim);
    }
  }, [
    activeChallenge,
    activeTab,
    stageApplicability.applicable,
    stageApplicability.requiresInputs,
    stageSession,
    collectedStageInputs,
    code,
    currentLanguage,
  ]);

  const startResize = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = panelWidth;
    setIsResizing(true);

    const onPointerMove = (moveEvent) => {
      const delta = startX - moveEvent.clientX;
      const nextWidth = Math.round(Math.min(MAX_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, startWidth + delta)));
      setPanelWidth(nextWidth);
    };

    const onPointerUp = (upEvent) => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      setIsResizing(false);
      const finalWidth = Math.round(
        Math.min(MAX_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, startWidth + (startX - upEvent.clientX)))
      );
      try {
        window.localStorage.setItem(PANEL_WIDTH_STORAGE_KEY, String(finalWidth));
      } catch {
        // Ignore storage errors
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const resetPanelWidth = () => {
    setPanelWidth(DEFAULT_PANEL_WIDTH);
    try {
      window.localStorage.setItem(PANEL_WIDTH_STORAGE_KEY, String(DEFAULT_PANEL_WIDTH));
    } catch {
      // Ignore storage errors
    }
  };

  usePrismGrammars();
  useToolbarRoving(tablistRef, 'button[role="tab"]', [activeTab]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!inlineOutputRef.current) return;
    if (!executionOutput) {
      inlineOutputRef.current.textContent = '';
      return;
    }
    if (activeTab === 'console' || isSplitView) {
      safeSetHtml(inlineOutputRef.current, executionOutput);
    }
  }, [activeTab, isSplitView, executionOutput]);

  const langInfo = LANGUAGE_LABELS[currentLanguage] || LANGUAGE_LABELS.python;

  const handleCopy = () => {
    const content = activeTab === 'console' && (executionError || executionOutput)
      ? executionError || inlineOutputRef.current?.innerText || ''
      : code;
    if (!content) return;
    navigator.clipboard?.writeText(content);
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    setStageSession(null);
  }, [activeChallenge?.id]);

  useEffect(() => {
    if (externalStageSession) {
      setStageSession(externalStageSession);
      setActiveTab('stage');
    }
  }, [externalStageSession]);

  const handleRunStage = () => {
    if (!code.trim()) {
      setStageSession({
        status: 'error',
        frames: [],
        logs: [],
        error: 'Snap blocks onto the workspace first to simulate on Stage.',
        hasStageVisuals: false,
        detectedKind: activeChallenge?.kind || 'turtle',
      });
      setActiveTab('stage');
      return;
    }
    const sim = executeStageProgram(code, currentLanguage, {
      ...(activeChallenge?.stageContext || {}),
      requireExplicitInputs: !activeChallenge && stageApplicability.requiresInputs,
      userInputs: collectedStageInputs,
    });
    setStageSession(sim);
    updateRunCache(currentLanguage, code, { stageSession: sim });
    setActiveTab('stage');
  };

  const handlePreviewSampleStage = () => {
    if (!code.trim()) return;
    const sim = executeStageProgram(code, currentLanguage, {
      ...(activeChallenge?.stageContext || {}),
      requireExplicitInputs: false,
    });
    setStageSession(sim);
    updateRunCache(currentLanguage, code, { stageSession: sim });
    setActiveTab('stage');
  };

  const syncStageAfterConsoleRun = (inputsList) => {
    setCollectedStageInputs(inputsList);
    if (stageApplicability.applicable && currentLanguage !== 'java') {
      const sim = executeStageProgram(code, currentLanguage, {
        ...(activeChallenge?.stageContext || {}),
        userInputs: inputsList,
      });
      setStageSession(sim);
      updateRunCache(currentLanguage, code, { stageSession: sim });
      if (sim?.hasStageVisuals) {
        setActiveTab('stage');
      }
    }
  };

  const handleRunCode = async () => {
    const token = ++runTokenRef.current;
    setActiveTab('console');
    setCdnFallbackPrompt(false);
    setExecutionStatusMsg('');
    if (!code.trim()) {
      setExecutionError('No code to execute. Place blocks on the workspace first.');
      setExecutionOutput('');
      return;
    }

    if (isLocalIdeOnly) {
      setExecutionError('');
      setExecutionOutput('');
      setAwaitingPrompt('');
      setIsExecuting(false);
      return;
    }

    const collectConsoleInputsFirst = !activeChallenge && stageApplicability.requiresInputs;
    if (collectConsoleInputsFirst) {
      setCollectedStageInputs(null);
    }
    const sim =
      stageApplicability.applicable && currentLanguage !== 'java'
        ? executeStageProgram(code, currentLanguage, {
            ...(activeChallenge?.stageContext || {}),
            requireExplicitInputs: collectConsoleInputsFirst,
          })
        : null;
    if (sim) {
      setStageSession(sim);
      updateRunCache(currentLanguage, code, { stageSession: sim });
      if (!collectConsoleInputsFirst && sim.hasStageVisuals) {
        setActiveTab('stage');
      }
    } else {
      setStageSession(null);
      updateRunCache(currentLanguage, code, { stageSession: null });
    }

    if (abortCtrlRef.current) {
      abortCtrlRef.current.abort();
    }
    const ctrl = new AbortController();
    abortCtrlRef.current = ctrl;

    const previousOutputSnapshot = !clearOnRun && executionOutput ? executionOutput : '';
    const stampHeader = `<div class="console-run-divider">── Run ${new Date().toLocaleTimeString()} ──</div>`;
    const formatRunOut = (nextHtml) =>
      previousOutputSnapshot ? `${previousOutputSnapshot}<br>${stampHeader}${nextHtml}` : nextHtml;

    setIsExecuting(true);
    setHasExecuted(false);
    setIsOutputStale(false);
    setDebugSession(null);
    pendingDebugTraceRef.current = false;
    setAwaitingPrompt('');
    setExecutionError('');
    if (clearOnRun) setExecutionOutput('');
    setOfflineMode(false);
    offlineInputsRef.current = [];

    if (currentLanguage === 'java') {
      try {
        const result = await executeJavaCodeAsync(code, { inputs: [], signal: ctrl.signal });
        if (token !== runTokenRef.current || result.status === 'stopped') return;
        if (result.status === 'await_input') {
          setOfflineMode(true);
          const nextOut = formatRunOut(result.output || '');
          setExecutionOutput(nextOut);
          setAwaitingPrompt(result.prompt || 'Input required:');
        } else if (result.status === 'success') {
          const nextOut = formatRunOut(result.output);
          setExecutionOutput(nextOut);
          setHasExecuted(true);
          updateRunCache('java', code, { executionOutput: nextOut, executionError: '' });
        } else {
          const nextErr = result.error || result.output;
          setExecutionError(nextErr);
          updateRunCache('java', code, { executionOutput: '', executionError: nextErr });
        }
      } catch (err) {
        if (token !== runTokenRef.current) return;
        const nextErr = `Java Execution Error: ${err.message}`;
        setExecutionError(nextErr);
        updateRunCache('java', code, { executionOutput: '', executionError: nextErr });
      } finally {
        if (token === runTokenRef.current) setIsExecuting(false);
      }
      return;
    }

    if (currentLanguage === 'javascript') {
      try {
        const result = await executeJSCode(code, [], { signal: ctrl.signal });
        if (token !== runTokenRef.current || result.status === 'stopped') return;
        if (result.status === 'await_input') {
          setOfflineMode(true);
          setExecutionOutput(formatRunOut(result.output || ''));
          setAwaitingPrompt(result.prompt || 'Input required:');
        } else if (result.status === 'success') {
          const nextOut = formatRunOut(result.output);
          setExecutionOutput(nextOut);
          setHasExecuted(true);
          updateRunCache('javascript', code, { executionOutput: nextOut, executionError: '' });
        } else {
          const nextErr = result.error || result.output;
          setExecutionError(nextErr);
          updateRunCache('javascript', code, { executionOutput: '', executionError: nextErr });
        }
      } catch (err) {
        if (token !== runTokenRef.current) return;
        const nextErr = `JavaScript Execution Error: ${err.message}`;
        setExecutionError(nextErr);
        updateRunCache('javascript', code, { executionOutput: '', executionError: nextErr });
      } finally {
        if (token === runTokenRef.current) setIsExecuting(false);
      }
      return;
    }

    // Python Browser-Only Tiered Dispatch (Worker Subset or Lazy Pyodide WebAssembly)
    try {
      if (isPyodideTier) {
        const wasmRes = await executePythonPyodideAsync(code, [], {
          pyodidePackages: effectiveRuntime.pyodidePackages,
          micropipPackages: effectiveRuntime.micropipPackages,
          signal: ctrl.signal,
          onStatus: (msg) => {
            if (token === runTokenRef.current) setExecutionStatusMsg(msg);
          },
        });
        if (token !== runTokenRef.current || wasmRes.status === 'stopped') return;
        if (wasmRes.status === 'await_input') {
          setOfflineMode(true);
          setExecutionOutput(formatRunOut(wasmRes.output || ''));
          setAwaitingPrompt(wasmRes.prompt || 'Input required:');
        } else if (wasmRes.status === 'success') {
          const nextOut = formatRunOut(wasmRes.output);
          setExecutionOutput(nextOut);
          setHasExecuted(true);
          updateRunCache('python', code, { executionOutput: nextOut, executionError: '' });
          if (wasmRes.hasPlots && !isSplitView) {
            setActiveTab('console');
          }
        } else if (wasmRes.cdnUnavailable) {
          setCdnFallbackPrompt(true);
          setExecutionOutput('');
          setExecutionError('');
        } else {
          const nextErr = wasmRes.error || 'Python execution failed.';
          setExecutionError(nextErr);
          updateRunCache('python', code, { executionOutput: '', executionError: nextErr });
        }
      } else {
        const offlineRes = await executePythonOfflineAsync(code, [], { signal: ctrl.signal });
        if (token !== runTokenRef.current || offlineRes.status === 'stopped') return;
        if (offlineRes.status === 'await_input') {
          setOfflineMode(true);
          setExecutionOutput(formatRunOut(offlineRes.output || ''));
          setAwaitingPrompt(offlineRes.prompt || 'Input required:');
        } else if (offlineRes.status === 'success') {
          const nextOut = formatRunOut(offlineRes.output);
          setExecutionOutput(nextOut);
          setHasExecuted(true);
          updateRunCache('python', code, { executionOutput: nextOut, executionError: '' });
        } else {
          const nextErr = offlineRes.error || 'Python execution failed.';
          setExecutionError(nextErr);
          updateRunCache('python', code, { executionOutput: '', executionError: nextErr });
        }
      }
    } finally {
      if (token === runTokenRef.current) {
        setIsExecuting(false);
        setExecutionStatusMsg('');
      }
    }
  };

  const handleStartDebug = async () => {
    if (!code.trim() || !effectiveRuntime.canStepDebug || isLocalIdeOnly) return;
    const token = ++runTokenRef.current;
    if (!isSplitView) setActiveTab('console');
    setExecutionError('');
    setAwaitingPrompt('');
    offlineInputsRef.current = [];
    pendingDebugTraceRef.current = false;
    setIsExecuting(true);
    try {
      const traceRes =
        currentLanguage === 'javascript'
          ? await executeJsTrace(code)
          : await executePythonTrace(code, []);
      if (token !== runTokenRef.current) return;
      if (traceRes.status === 'success' && traceRes.steps?.length > 0) {
        setDebugSession({ steps: traceRes.steps, stepIndex: 0, isPlaying: false });
        setExecutionOutput(traceRes.output || '');
      } else if (traceRes.status === 'await_input') {
        pendingDebugTraceRef.current = true;
        setOfflineMode(true);
        setExecutionOutput(traceRes.output || '');
        setAwaitingPrompt(traceRes.prompt || 'Input required:');
      } else {
        setExecutionError(traceRes.error || 'Could not trace program steps.');
      }
    } catch (err) {
      if (token === runTokenRef.current) {
        setExecutionError(err?.message || 'Debugger trace failed.');
      }
    } finally {
      if (token === runTokenRef.current) setIsExecuting(false);
    }
  };

  const handleDebugStep = () => {
    setDebugSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        isPlaying: false,
        stepIndex: Math.min(prev.steps.length - 1, prev.stepIndex + 1),
      };
    });
  };

  const handleInlineInputSubmit = async (e) => {
    e.preventDefault();
    if (!awaitingPrompt || isSubmittingInput) return;
    const submitted = inlineInputVal;
    setInlineInputVal('');
    await submitUserInput(submitted);
  };

  useImperativeHandle(ref, () => ({
    runCode: handleRunCode,
    stopCode: handleStopExecution,
    startDebug: handleStartDebug,
    openStage: () => setActiveTab('stage'),
    openCode: () => setActiveTab('code'),
    openLocalIdeGuide: () => setActiveTab('console'),
  }));

  useEffect(() => {
    if (!pendingRunStamp || pendingRunStamp === lastProcessedRunStampRef.current) return;
    lastProcessedRunStampRef.current = pendingRunStamp;
    if (isLocalIdeOnly) {
      setActiveTab('console');
      return;
    }
    handleRunCode();
  }, [pendingRunStamp]);

  const submitUserInput = async (userInput) => {
    if (!offlineMode) return;
    setIsSubmittingInput(true);
    const nextInputs = [...offlineInputsRef.current, userInput];
    offlineInputsRef.current = nextInputs;
    const res =
      currentLanguage === 'javascript'
        ? await executeJSCode(code, nextInputs)
        : currentLanguage === 'java'
        ? await executeJavaCodeAsync(code, { inputs: nextInputs })
        : isPyodideTier
        ? await executePythonPyodideAsync(code, nextInputs, {
            pyodidePackages: effectiveRuntime.pyodidePackages,
            micropipPackages: effectiveRuntime.micropipPackages,
          })
        : pendingDebugTraceRef.current
        ? await executePythonTrace(code, nextInputs)
        : await executePythonOfflineAsync(code, nextInputs);
    if (res.status === 'await_input') {
      setExecutionOutput(res.output || '');
      setAwaitingPrompt(res.prompt || 'Input required:');
    } else if (res.status === 'success') {
      if (pendingDebugTraceRef.current && res.steps?.length > 0) {
        setDebugSession({ steps: res.steps, stepIndex: 0, isPlaying: false });
      }
      pendingDebugTraceRef.current = false;
      setExecutionOutput(res.output);
      setHasExecuted(true);
      setIsOutputStale(false);
      updateRunCache(currentLanguage, code, { executionOutput: res.output, executionError: '' });
      setAwaitingPrompt('');
      setOfflineMode(false);
      syncStageAfterConsoleRun(nextInputs);
    } else {
      pendingDebugTraceRef.current = false;
      const nextErr = res.error || res.output || 'Browser execution failed.';
      setExecutionError(nextErr);
      setIsOutputStale(false);
      updateRunCache(currentLanguage, code, { executionOutput: '', executionError: nextErr });
      setAwaitingPrompt('');
      setOfflineMode(false);
    }
    setIsSubmittingInput(false);
  };

  const handleCodeWrapperClick = (e) => {
    if (!code || !onLocateCodeLine) return;
    const target = e.target;
    if (target && typeof target.selectionStart === 'number') {
      const uptoCursor = code.slice(0, target.selectionStart);
      const lineIdx = uptoCursor.split('\n').length - 1;
      const lineText = code.split('\n')[lineIdx];
      if (lineText) onLocateCodeLine(lineText);
    }
  };

  const toggleCompareMode = () => {
    const next = !compareMode;
    if (!isControlledCompare) setInternalCompareMode(next);
    onCompareModeChange?.(next);
    if (next) {
      if (typeof window !== 'undefined' && window.innerWidth >= 1280) {
        widthBeforeCompareRef.current = panelWidth;
        setPanelWidth(Math.min(MAX_PANEL_WIDTH, Math.max(820, Math.round(window.innerWidth * 0.6))));
      }
    } else if (typeof widthBeforeCompareRef.current === 'number') {
      setPanelWidth(
        Math.min(MAX_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, widthBeforeCompareRef.current))
      );
      widthBeforeCompareRef.current = null;
    }
  };

  const handleCompareCardClick = (e, targetCode) => {
    if (!targetCode || !onLocateCodeLine) return;
    const target = e.target;
    if (target && typeof target.selectionStart === 'number') {
      const uptoCursor = targetCode.slice(0, target.selectionStart);
      const lineIdx = uptoCursor.split('\n').length - 1;
      const lineText = targetCode.split('\n')[lineIdx];
      if (lineText) onLocateCodeLine(lineText);
    }
  };

  const handleRunParityCheck = async () => {
    if (isParityRunning) return;
    const token = ++parityTokenRef.current;
    setIsParityRunning(true);
    const pySrc = allCodes?.python ?? (currentLanguage === 'python' ? code : '');
    const jsSrc = allCodes?.javascript ?? (currentLanguage === 'javascript' ? code : '');
    const javaSrc = allCodes?.java ?? (currentLanguage === 'java' ? code : '');

    const runTarget = async (lang, src) => {
      if (!src?.trim()) return { lang, status: 'empty', text: '' };
      if (compatibility?.[lang]?.compatible === false) {
        return { lang, status: 'skipped', text: 'Uses Python-only blocks' };
      }
      const cap = analyzeProgramRuntime(src, lang);
      if (cap.tier === 'local-ide' || !cap.canRunInBrowser) {
        return { lang, status: 'skipped', text: cap.badgeLabel || 'Run in desktop IDE' };
      }
      try {
        const res =
          lang === 'java'
            ? await executeJavaCodeAsync(src, { inputs: [] })
            : lang === 'javascript'
            ? await executeJSCode(src, [])
            : await executePythonOfflineAsync(src, []);
        if (res.status === 'await_input') {
          return { lang, status: 'input', text: 'Requires input: run target individually' };
        }
        if (res.status === 'success') {
          return { lang, status: 'ok', text: stripHtmlForParity(res.output) };
        }
        return { lang, status: 'error', text: res.error || res.output || 'Execution error' };
      } catch (err) {
        return { lang, status: 'error', text: err?.message || 'Execution failed' };
      }
    };

    const results = await Promise.all([
      runTarget('python', pySrc),
      runTarget('javascript', jsSrc),
      runTarget('java', javaSrc),
    ]);
    if (token !== parityTokenRef.current) return;

    const runnableOk = results.filter((r) => r.status === 'ok');
    const allEqual = runnableOk.length >= 2 && runnableOk.every((r) => r.text === runnableOk[0].text);
    const hasFailure = results.some((r) => r.status === 'error');
    setParityResult({
      items: results,
      matched: !hasFailure && allEqual,
      comparableCount: runnableOk.length,
    });
    setIsParityRunning(false);
  };

  const handleExportPolyglotZip = () => {
    const exported = downloadPolyglotBundle({
      codes: {
        python: allCodes?.python ?? (currentLanguage === 'python' ? code : ''),
        javascript: allCodes?.javascript ?? (currentLanguage === 'javascript' ? code : ''),
        java: allCodes?.java ?? (currentLanguage === 'java' ? code : ''),
      },
      xmlText: typeof getWorkspaceXml === 'function' ? getWorkspaceXml() : '',
    });
    if (exported) {
      setZipExported(true);
      setTimeout(() => setZipExported(false), 1800);
    }
  };

  const hasConsoleRun = isExecuting || Boolean(executionError) || Boolean(executionOutput);
  const codeLines = code ? code.split('\n') : [];
  const showSplitStage = isSplitView && stageApplicability.applicable && activeTab !== 'console';

  return (
    <>
      <div
        className={`code-panel ${isCollapsed ? 'collapsed' : ''} ${isSplitView ? 'split-view' : ''} ${showSplitStage ? 'split-stage-mode' : ''} ${isResizing ? 'resizing' : ''}`}
        style={{ '--panel-width': `${panelWidth}px` }}
        aria-hidden={isCollapsed ? 'true' : undefined}
        inert={isCollapsed ? '' : undefined}
      >
        <div
          className="code-panel-resizer"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize inspector panel width"
          title="Drag to resize width (Double-click to reset)"
          onPointerDown={startResize}
          onDoubleClick={resetPanelWidth}
        />
        {/* Header: File identity + accessible Code | Stage | Console tabs + clean Action strip */}
        <div className="code-panel-header">
          <div className="code-panel-title-group">
            <LangBadgeIcon language={currentLanguage} size={28} />
            <span className="code-panel-filename">
              {activeChallenge ? `${activeChallenge.packId} · L${activeChallenge.levelNumber}` : langInfo.label}
            </span>
          </div>

          <div
            ref={tablistRef}
            className="inspector-tablist"
            role="tablist"
            focusgroup="tablist nomemory"
            aria-label="Inspector view"
          >
            <button
              type="button"
              role="tab"
              id="inspector-tab-code"
              aria-selected={activeTab === 'code'}
              focusgroupstart={activeTab === 'code' ? '' : undefined}
              className="inspector-tab-btn"
              onClick={() => setActiveTab('code')}
            >
              <CodeIcon size={15} />
              <span>Code</span>
            </button>
            {stageApplicability.applicable && (
              <button
                type="button"
                role="tab"
                id="inspector-tab-stage"
                aria-selected={activeTab === 'stage'}
                focusgroupstart={activeTab === 'stage' ? '' : undefined}
                className="inspector-tab-btn"
                onClick={() => {
                  setActiveTab('stage');
                  if (!stageSession && code.trim()) {
                    const sim = executeStageProgram(code, currentLanguage, {
                      ...(activeChallenge?.stageContext || {}),
                      requireExplicitInputs: !activeChallenge && stageApplicability.requiresInputs,
                      userInputs: collectedStageInputs,
                    });
                    setStageSession(sim);
                  }
                }}
              >
                <HeroRunPlayIcon size={13} />
                <span>Stage</span>
              </button>
            )}
            <button
              type="button"
              role="tab"
              id="inspector-tab-console"
              aria-selected={activeTab === 'console'}
              focusgroupstart={activeTab === 'console' ? '' : undefined}
              className="inspector-tab-btn"
              onClick={() => setActiveTab('console')}
            >
              <ConsoleIcon size={15} />
              <span>Output</span>
              {hasConsoleRun && (
                <span
                  className={`console-status-dot ${
                    isExecuting ? 'running' : executionError ? 'error' : 'success'
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          </div>

          <div className="code-panel-action-pod">
            {activeTab !== 'stage' && !isLocalIdeOnly && effectiveRuntime.canRunInBrowser && (
              <button
                type="button"
                className="action-btn run"
                onClick={handleRunCode}
                title={`Run ${langInfo.name} Code (Ctrl+Enter)`}
                aria-label={`Run ${langInfo.name} Code`}
                disabled={isExecuting}
              >
                <RunIcon size={17} />
              </button>
            )}
            {activeTab !== 'stage' && !isLocalIdeOnly && effectiveRuntime.canStepDebug && (
              <button
                type="button"
                className={`action-btn step-debug ${debugSession ? 'is-active' : ''}`}
                onClick={handleStartDebug}
                title="Step-Through Debugger & Watch"
                aria-label="Start Step Debugger"
                disabled={isExecuting || !code.trim()}
              >
                <StepOverIcon size={16} />
              </button>
            )}
            {isLocalIdeOnly && code.trim() && (
              <button
                type="button"
                className="action-btn download"
                onClick={() =>
                  downloadLocalIdeBundle({
                    code,
                    language: currentLanguage,
                    runtimeInfo: effectiveRuntime,
                  })
                }
                title="Download Starter Bundle (.zip) for Local IDE"
                aria-label="Download Project Bundle for Local IDE"
              >
                <DownloadIcon size={16} />
              </button>
            )}
            {!activeChallenge && activeTab === 'code' && (
              <button
                type="button"
                className={`action-compare-pill ${compareMode ? 'is-active' : ''}`}
                onClick={toggleCompareMode}
                title={
                  compareMode
                    ? 'Show single active target code'
                    : 'Compare Python, JavaScript & Java simultaneously'
                }
                aria-pressed={compareMode}
              >
                {compareMode ? '1×' : 'All 3'}
              </button>
            )}
            {(activeTab !== 'stage' || isSplitView) && (
              <>
                <button
                  type="button"
                  className={`action-btn line-numbers ${showLineNumbers ? 'is-active' : ''}`}
                  onClick={() => setShowLineNumbers((prev) => !prev)}
                  title="Toggle Line Numbers"
                  aria-label="Toggle Line Numbers"
                  aria-pressed={showLineNumbers}
                >
                  <LineNumberIcon size={15} />
                </button>
                <button
                  type="button"
                  className="action-btn copy"
                  onClick={handleCopy}
                  title="Copy Content"
                  aria-label={copied ? 'Copied to Clipboard' : 'Copy Content'}
                >
                  {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
                </button>
              </>
            )}
            {onToggleSplitView && (
              <button
                type="button"
                className={`action-btn split ${isSplitView ? 'is-active' : ''}`}
                onClick={onToggleSplitView}
                title="Toggle Split View"
                aria-label="Toggle Split View"
                aria-pressed={isSplitView}
              >
                <SplitViewIcon size={15} />
              </button>
            )}
            <button
              type="button"
              className="action-btn download"
              onClick={onDownload}
              title={`Download ${langInfo.label}`}
              aria-label={`Download ${langInfo.label}`}
            >
              <DownloadIcon size={16} />
            </button>
            <button
              type="button"
              className="action-btn expand"
              onClick={() => setShowExecutionModal(true)}
              title="Expand Execution Console"
              aria-label="Expand Execution Console"
            >
              <ExpandModalIcon size={16} />
            </button>
            <button
              type="button"
              className="action-btn toggle"
              onClick={onToggleCollapse}
              title={isCollapsed ? 'Open Inspector' : 'Hide Inspector'}
              aria-label={isCollapsed ? 'Open Inspector' : 'Hide Inspector'}
            >
              {isCollapsed ? <ShowPanelIcon size={16} /> : <HidePanelIcon size={16} />}
            </button>
          </div>
        </div>

        {activeChallenge && (
          <ChallengeBanner
            challenge={activeChallenge}
            blockCount={challengeBlockCount}
            result={challengeResult}
            hasNext={hasNextChallenge}
            onRunChallenge={onRunChallenge}
            onResetChallenge={onResetChallenge}
            onClearChallenge={onClearChallenge}
            onNextLevel={onNextChallenge}
            onExitChallenge={onExitChallenge}
            onOpenCodeBridge={() => setActiveTab((t) => (t === 'code' ? 'stage' : 'code'))}
          />
        )}

        {/* Tab Panel 1: Generated Source Code */}
        <div
          role="tabpanel"
          aria-labelledby="inspector-tab-code"
          tabIndex={activeTab === 'code' || isSplitView ? 0 : undefined}
          hidden={activeTab !== 'code' && !isSplitView}
          className="inspector-tabpanel inspector-tabpanel-code"
        >
          {!compareMode &&
            compatibility?.[currentLanguage]?.compatible === false &&
            compatibility[currentLanguage]?.summary && (
              <div className="polyglot-compat-banner" role="status">
                <span className="polyglot-compat-text">
                  {compatibility[currentLanguage].summary}
                </span>
                {typeof onSelectLanguage === 'function' && currentLanguage !== 'python' && (
                  <button
                    type="button"
                    className="polyglot-compat-switch-btn"
                    onClick={() => onSelectLanguage('python')}
                  >
                    Switch to Python
                  </button>
                )}
              </div>
            )}
          <div ref={codeWrapperRef} className="code-content-wrapper" onClick={handleCodeWrapperClick}>
            {compareMode && !activeChallenge ? (
              <div className="polyglot-compare-shell">
                <div className="polyglot-compare-toolbar">
                  <div className="polyglot-compare-toolbar-meta">
                    <span className="polyglot-compare-toolbar-label">Simultaneous 3-Language View</span>
                    {parityResult && (
                      <span
                        className={`polyglot-parity-status ${parityResult.matched ? 'is-match' : 'is-diff'}`}
                        role="status"
                      >
                        {parityResult.matched
                          ? `✓ Matching Output (${parityResult.comparableCount} targets)`
                          : parityResult.comparableCount >= 2
                          ? '≠ Output Differs'
                          : 'Partial Verification'}
                      </span>
                    )}
                  </div>
                  <div className="polyglot-compare-toolbar-actions">
                    <button
                      type="button"
                      className="polyglot-compare-toolbar-btn primary"
                      onClick={handleRunParityCheck}
                      disabled={isParityRunning || !(allCodes?.python || allCodes?.javascript || allCodes?.java || code)?.trim()}
                      title="Execute Python, JavaScript & Java together and verify identical output"
                    >
                      <RunIcon size={13} />
                      <span>{isParityRunning ? 'Checking...' : 'Run All 3'}</span>
                    </button>
                    <button
                      type="button"
                      className="polyglot-compare-toolbar-btn"
                      onClick={handleExportPolyglotZip}
                      disabled={!(allCodes?.python || allCodes?.javascript || allCodes?.java || code)?.trim()}
                      title="Download script.py, script.js, Main.java & workspace.xml (.zip)"
                    >
                      <DownloadIcon size={13} />
                      <span>{zipExported ? 'Exported!' : 'Export .zip'}</span>
                    </button>
                  </div>
                </div>
                {parityResult && (
                  <div className="polyglot-parity-strip" role="region" aria-label="3-way execution parity">
                    {parityResult.items.map((item) => {
                      const targetMeta = LANGUAGE_LABELS[item.lang];
                      return (
                        <div key={item.lang} className={`polyglot-parity-item status-${item.status}`}>
                          <div className="polyglot-parity-item-head">
                            <span>{targetMeta.name}</span>
                            <span className="polyglot-parity-item-badge">
                              {item.status === 'ok'
                                ? 'OK'
                                : item.status === 'skipped'
                                ? 'Skipped'
                                : item.status === 'input'
                                ? 'Input'
                                : item.status === 'empty'
                                ? 'Empty'
                                : 'Error'}
                            </span>
                          </div>
                          <pre className="polyglot-parity-item-out">{item.text || '(no stdout)'}</pre>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      className="polyglot-parity-dismiss"
                      onClick={() => setParityResult(null)}
                      title="Hide parity summary"
                      aria-label="Hide parity summary"
                    >
                      ×
                    </button>
                  </div>
                )}
                <div className="polyglot-compare-grid" role="region" aria-label="Simultaneous multi-language code comparison">
                  {['python', 'javascript', 'java'].map((lang) => {
                    const meta = LANGUAGE_LABELS[lang];
                    const targetCode = allCodes?.[lang] ?? (lang === currentLanguage ? code : '');
                    const targetCompat = compatibility?.[lang];
                    const isActiveTarget = lang === currentLanguage;
                    const targetLineNum = activeCodeLines?.[lang] || null;
                    const targetLineCount = targetCode ? targetCode.split('\n').length : 0;
                    return (
                      <section
                        key={lang}
                        className={`polyglot-compare-card lang-${lang} ${isActiveTarget ? 'is-active-target' : ''}`}
                        aria-label={`${meta.name} generated code`}
                      >
                        <header className="polyglot-compare-card-header">
                          <div className="polyglot-compare-title">
                            <LangBadgeIcon language={lang} size={18} />
                            <span className="polyglot-compare-name">{meta.name}</span>
                            <span className="polyglot-compare-file">{meta.label}</span>
                            {targetLineNum && (
                              <span className="polyglot-compare-line-pill">L{targetLineNum}</span>
                            )}
                          </div>
                          <div className="polyglot-compare-actions">
                            {targetCompat?.compatible === false && (
                              <span
                                className="polyglot-compare-warn-pill"
                                title={targetCompat.summary}
                              >
                                Py-only blocks
                              </span>
                            )}
                            {typeof onSelectLanguage === 'function' && !isActiveTarget && (
                              <button
                                type="button"
                                className="polyglot-compare-mini-btn"
                                onClick={() => onSelectLanguage(lang)}
                                title={`Set ${meta.name} as active runtime`}
                              >
                                Use
                              </button>
                            )}
                            {isActiveTarget && (
                              <span className="polyglot-compare-active-pill">Active</span>
                            )}
                            <button
                              type="button"
                              className="polyglot-compare-mini-btn"
                              disabled={!targetCode?.trim()}
                              onClick={async (ev) => {
                                ev.stopPropagation();
                                if (!targetCode?.trim()) return;
                                try {
                                  await navigator.clipboard.writeText(targetCode);
                                  setCopiedCompareLang(lang);
                                  setTimeout(() => setCopiedCompareLang((prev) => (prev === lang ? null : prev)), 1500);
                                } catch {
                                  // Ignore clipboard errors in non-HTTPS contexts
                                }
                              }}
                              title={`Copy ${meta.name} code`}
                            >
                              {copiedCompareLang === lang ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        </header>
                        <div
                          className="polyglot-compare-code-body"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            handleCompareCardClick(ev, targetCode);
                          }}
                        >
                          {!targetCode?.trim() ? (
                            <div className="polyglot-compare-empty">
                              Snap blocks onto the canvas to generate {meta.name}.
                            </div>
                          ) : (
                            <div className="polyglot-compare-editor-stage">
                              {targetLineNum && targetLineNum <= targetLineCount && (
                                <div
                                  className="polyglot-compare-line-band"
                                  style={{ top: `${10 + (targetLineNum - 1) * 19}px` }}
                                  aria-hidden="true"
                                />
                              )}
                              <Editor
                                value={targetCode}
                                onValueChange={() => {}}
                                highlight={(src) => highlightCode(src, lang)}
                                padding={10}
                                className="code-editor polyglot-compare-editor"
                                style={{
                                  fontFamily: 'var(--font-mono, monospace)',
                                  fontSize: 12,
                                  lineHeight: '19px',
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </section>
                    );
                  })}
                </div>
              </div>
            ) : !code?.trim() ? (
              <div className="code-empty-state">
                <div className="empty-state-icon">
                  <CodeIcon size={24} />
                </div>
                <h4 className="empty-state-title">No Code Yet</h4>
                <p className="empty-state-desc">
                  Snap blocks onto the canvas to generate {langInfo.name} code.
                </p>
              </div>
            ) : (
              <div className="code-editor-surface">
                {showLineNumbers && (
                  <div className="code-line-gutter" aria-hidden="true">
                    {codeLines.map((lineText, idx) => {
                      const lineNum = idx + 1;
                      const isActive = effectiveActiveLine === lineNum;
                      return (
                        <button
                          key={lineNum}
                          type="button"
                          className={`code-line-num ${isActive ? 'active' : ''}`}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onLocateCodeLine?.(lineText);
                          }}
                          title={`Locate block for line ${lineNum}`}
                        >
                          {lineNum}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="code-editor-stage">
                  {effectiveActiveLine && effectiveActiveLine <= codeLines.length && (
                    <div
                      className={`code-active-line-band ${activeDebugStep ? 'debug-active' : ''}`}
                      style={{ top: `${14 + (effectiveActiveLine - 1) * 21}px` }}
                      aria-hidden="true"
                    />
                  )}
                  <Editor
                    value={code}
                    onValueChange={() => {}}
                    highlight={(src) => highlightCode(src, currentLanguage)}
                    padding={14}
                    className="code-editor"
                    style={{
                      fontFamily: 'var(--font-mono, monospace)',
                      fontSize: 13,
                      lineHeight: '21px',
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tab Panel 2: Live Interactive Visual Stage */}
        {stageApplicability.applicable && (
          <div
            role="tabpanel"
            aria-labelledby="inspector-tab-stage"
            tabIndex={activeTab === 'stage' || showSplitStage ? 0 : undefined}
            hidden={activeTab !== 'stage' && !showSplitStage}
            className="inspector-tabpanel inspector-tabpanel-stage"
          >
            <VisualStage
              session={stageSession}
              stageMeta={stageApplicability}
              challengeConfig={activeChallenge ? { kind: activeChallenge.kind, targetSegments: activeChallenge.targetSegments, ...(activeChallenge.stageContext || {}) } : null}
              onRunStage={activeChallenge ? onRunChallenge : handleRunStage}
              onRequestConsoleInputs={handleRunCode}
              onPreviewSampleStage={handlePreviewSampleStage}
              onHighlightCodeLine={onLocateCodeLine}
              onHighlightStageLine={setStageActiveLine}
              isChallengeMode={Boolean(activeChallenge)}
            />
          </div>
        )}

        {/* Tab Panel 3: Live Inline Output Console */}
        <div
          role="tabpanel"
          aria-labelledby="inspector-tab-console"
          tabIndex={activeTab === 'console' || (isSplitView && !showSplitStage) ? 0 : undefined}
          hidden={activeTab !== 'console' && !(isSplitView && !showSplitStage)}
          className="inspector-tabpanel inspector-tabpanel-console"
        >
          <div className="console-inline-wrapper">
            <div className="console-status-bar">
              {isExecuting ? (
                <span className="status-pill running" role="status">
                  <span className="pulse-dot" aria-hidden="true" /> Running...
                </span>
              ) : isLocalIdeOnly && code.trim() ? (
                <span className="runtime-tier-pill tier-local-ide" role="status">
                  {effectiveRuntime.badgeLabel}
                </span>
              ) : debugSession ? (
                <span className="status-pill running" role="status">
                  Step {debugSession.stepIndex + 1}/{debugSession.steps.length}
                </span>
              ) : executionError ? (
                <span className="status-pill error" role="status">
                  Error
                </span>
              ) : awaitingPrompt ? (
                <span className="status-pill running" role="status">
                  Waiting for Input
                </span>
              ) : executionOutput ? (
                <span className="status-pill success" role="status">
                  Finished
                </span>
              ) : hasExecuted ? (
                <span className="status-pill success" role="status">
                  Done
                </span>
              ) : (
                <span className="console-idle-label">
                  Ready
                </span>
              )}
              {!isExecuting && isOutputStale && (executionOutput || executionError) && (
                <span className="console-stale-pill" title="Workspace changed since this run">
                  Updated: click Run
                </span>
              )}
              {!isLocalIdeOnly && (
                <div className="console-bar-actions">
                  <button
                    type="button"
                    className={`console-expand-link ${clearOnRun ? 'is-active' : ''}`}
                    onClick={() => setClearOnRun((v) => !v)}
                    title={clearOnRun ? 'Clears previous output on each Run' : 'Keeps previous runs visible with divider'}
                  >
                    {clearOnRun ? 'Auto-Clear: On' : 'Auto-Clear: Off'}
                  </button>
                  {isExecuting && (
                    <button
                      type="button"
                      className="console-stop-inline-btn"
                      onClick={handleStopExecution}
                    >
                      Stop
                    </button>
                  )}
                  <button
                    type="button"
                    className="console-expand-link"
                    onClick={() => setShowExecutionModal(true)}
                  >
                    Pop Out
                  </button>
                </div>
              )}
            </div>

            {debugSession && activeDebugStep && (
              <div className="debug-toolbar-panel">
                <div className="debug-controls-row">
                  <button
                    type="button"
                    className="debug-ctrl-btn primary"
                    onClick={handleDebugStep}
                    disabled={debugSession.stepIndex >= debugSession.steps.length - 1}
                  >
                    <StepOverIcon size={13} />
                    <span>Step</span>
                  </button>
                  <button
                    type="button"
                    className="debug-ctrl-btn"
                    onClick={() =>
                      setDebugSession((prev) =>
                        prev ? { ...prev, isPlaying: !prev.isPlaying } : prev
                      )
                    }
                  >
                    {debugSession.isPlaying ? <PauseIcon size={13} /> : <HeroRunPlayIcon size={12} />}
                    <span>{debugSession.isPlaying ? 'Pause' : 'Play Slow'}</span>
                  </button>
                  <button
                    type="button"
                    className="debug-ctrl-btn"
                    onClick={() => setDebugSession(null)}
                  >
                    <span>Reset</span>
                  </button>
                </div>

                {Object.keys(activeDebugStep.variables || {}).length > 0 && (
                  <MemoryBoard
                    variables={activeDebugStep.variables}
                    previousVariables={
                      debugSession.stepIndex > 0
                        ? debugSession.steps[debugSession.stepIndex - 1]?.variables || null
                        : null
                    }
                  />
                )}
              </div>
            )}

            <div className="console-inline-body">
              {isExecuting ? (
                <div key="console-loading" className="execution-loading">
                  <div className="spinner" aria-hidden="true" />
                  <p className="loading-text">
                    {executionStatusMsg || `Running ${langInfo.name}...`}
                  </p>
                </div>
              ) : (isLocalIdeOnly || cdnFallbackPrompt) && code.trim() ? (
                <div key="console-local-ide" className="console-local-ide-card" role="region" aria-label="Download to run locally">
                  <div className="local-ide-header">
                    <h4 className="local-ide-title">
                      {cdnFallbackPrompt
                        ? 'Offline: Download to Run Locally'
                        : 'Download & Run in Desktop IDE'}
                    </h4>
                    <span className="runtime-tier-pill tier-local-ide">
                      {effectiveRuntime.engineLabel}
                    </span>
                  </div>
                  <p className="local-ide-desc">{effectiveRuntime.reason}</p>
                  {effectiveRuntime.reasons?.length > 0 && (
                    <div className="local-ide-chips">
                      {effectiveRuntime.reasons.map((item) => (
                        <span key={item} className="local-ide-chip">
                          {item}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="local-ide-cmd-box">
                    <code>{effectiveRuntime.primaryCommand}</code>
                    <button
                      type="button"
                      className="local-ide-copy-btn"
                      onClick={() => {
                        navigator.clipboard?.writeText(effectiveRuntime.ideCommands.join('\n'));
                        setCmdCopied(true);
                        setTimeout(() => setCmdCopied(false), 1800);
                      }}
                    >
                      {cmdCopied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="local-ide-actions">
                    <button
                      type="button"
                      className="local-ide-primary-btn"
                      onClick={() =>
                        downloadLocalIdeBundle({
                          code,
                          language: currentLanguage,
                          runtimeInfo: effectiveRuntime,
                        })
                      }
                    >
                      <DownloadIcon size={15} />
                      <span>Download Project (.zip)</span>
                    </button>
                    <button
                      type="button"
                      className="local-ide-secondary-btn"
                      onClick={onDownload}
                    >
                      <span>Download {effectiveRuntime.sourceFilename}</span>
                    </button>
                  </div>
                </div>
              ) : debugSession && activeDebugStep ? (
                <div key="console-debug" className="execution-output debug-logs-view">
                  {activeDebugStep.logs?.length > 0
                    ? activeDebugStep.logs.map((line, i) => <div key={i}>{line}</div>)
                    : <span className="console-idle-label">Stepping line {activeDebugStep.line}: {activeDebugStep.codeLine}</span>}
                </div>
              ) : executionError ? (
                <div key="console-error" className="execution-error">
                  {getStudentErrorHint(executionError, currentLanguage) && (
                    <div className="student-error-hint">
                      {getStudentErrorHint(executionError, currentLanguage)}
                    </div>
                  )}
                  <pre className="error-body">{executionError}</pre>
                </div>
              ) : awaitingPrompt && !isCollapsed && !showExecutionModal ? (
                <div key="console-stdin" className="execution-output">
                  {executionOutput && <div ref={inlineOutputRef} />}
                  <form className="console-inline-input-form" onSubmit={handleInlineInputSubmit}>
                    <label htmlFor="console-inline-stdin" className="console-stdin-prompt">
                      &gt;_ {awaitingPrompt}
                    </label>
                    <div className="console-stdin-row">
                      <input
                        id="console-inline-stdin"
                        type="text"
                        className="console-stdin-input"
                        placeholder="Type input and press Enter..."
                        value={inlineInputVal}
                        onChange={(e) => setInlineInputVal(e.target.value)}
                        autoFocus
                        disabled={isSubmittingInput}
                      />
                      <button
                        type="submit"
                        className="console-stdin-send"
                        disabled={isSubmittingInput}
                      >
                        <EnterKeyIcon size={13} />
                        <span>Send</span>
                      </button>
                      <button
                        type="button"
                        className="console-stdin-cancel"
                        onClick={() => {
                          setAwaitingPrompt('');
                          setOfflineMode(false);
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              ) : executionOutput ? (
                <div key="console-output" ref={inlineOutputRef} className="execution-output" />
              ) : hasExecuted ? (
                <div key="console-done-no-output" className="code-empty-state">
                  <div className="empty-state-icon">
                    <ConsoleIcon size={24} />
                  </div>
                  <h4 className="empty-state-title">Finished with No Output</h4>
                  <p className="empty-state-desc">
                    The program ran cleanly without printing text. Add a print block to display values here.
                  </p>
                </div>
              ) : (
                <div key="console-empty" className="code-empty-state">
                  <div className="empty-state-icon">
                    <ConsoleIcon size={24} />
                  </div>
                  <h4 className="empty-state-title">Ready to Run</h4>
                  <p className="empty-state-desc">
                    Click Run or press Ctrl+Enter to view output.
                  </p>
                  {Boolean(code.trim()) && (
                    <button
                      type="button"
                      className="local-ide-primary-btn"
                      onClick={handleRunCode}
                      style={{ marginTop: 10 }}
                    >
                      <HeroRunPlayIcon size={13} />
                      <span>Run {langInfo.name}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Expanded Console Modal (for graphics/charts or enlarged terminal view) */}
      {showExecutionModal && (
        <Suspense fallback={null}>
          <CodeExecutionModal
            isOpen={showExecutionModal}
            onClose={() => setShowExecutionModal(false)}
            output={executionOutput}
            isLoading={isExecuting}
            error={executionError}
            language={currentLanguage}
          />
        </Suspense>
      )}

      {Boolean(awaitingPrompt) && (isCollapsed || showExecutionModal) && (
        <Suspense fallback={null}>
          <InputPromptModal
            isOpen={!!awaitingPrompt}
            prompt={awaitingPrompt}
            onSubmit={submitUserInput}
            onCancel={() => {
              setAwaitingPrompt('');
              setOfflineMode(false);
            }}
            isSubmitting={isSubmittingInput}
          />
        </Suspense>
      )}
    </>
  );
});

export default CodePanel;
