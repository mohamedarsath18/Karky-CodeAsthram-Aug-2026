import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from 'framer-motion';
import BlocklyEditor from './components/BlocklyEditor';
import Toolbar from './components/Toolbar';
import StudioDock from './components/StudioDock';
import CanvasControlPill from './components/CanvasControlPill';
import ChunkErrorBoundary from './components/ChunkErrorBoundary';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { getToolboxConfig } from './toolbox/toolbox';
import { getTutorialsForLanguage } from './tutorials';
import { FEATURE_FLAGS } from './config';
import WorkspaceTransitionLoader from './components/common/WorkspaceTransitionLoader';
import ToastNotification from './components/common/ToastNotification';
import WorkspaceOnboarding from './components/common/WorkspaceOnboarding';
import StudioBackdrop from './components/common/StudioBackdrop';
import ConfirmDialog from './components/modals/ConfirmDialog';
import ShortcutsModal from './components/modals/ShortcutsModal';
import {
  clearAutosavedWorkspace,
  decodeProjectShareHash,
  loadSharedWorkspaceProject,
  pushRecoverySnapshot,
  resetStudentSession,
  saveAutosavedWorkspace,
  saveSharedWorkspaceProject,
} from './utils/workspaceStorage';
import {
  generateAllLanguages,
  syncWorkspaceCompatibilityWarnings,
} from './utils/polyglotRegistry';
import { findMatchingBlockForCodeLine, findCodeLineForBlock } from './utils/blockCodeMapper';
import {
  arrangeWorkspaceBlocks,
  computeNextInsertPosition,
  fitWorkspaceToView,
  frameWorkspaceSafely,
  panBlockIntoSafeView,
} from './utils/canvasControls';
import { toggleTheme, toggleComfortMode } from './utils/theme';
import {
  buildChallengeToolboxConfig,
  evaluateChallengeSolution,
  saveChallengeWin,
} from './games/challengeEngine';
import { getAllChallenges } from './games/packs/puzzlePacks';
import { playSuccessChime } from './engine/soundSynth';
import { analyzeProgramRuntime } from './utils/runtimeClassifier';

import './styles.css';
import './styles/toolbox.css';
import './styles/custom-accordion.css';
import './components/Tooltip.css';
import './components/Toolbar.css';
import './CodePanel.css';
import './plugins/block-plus-minus';
import './generators/python.js';
import { ensureAllLanguageGenerators, ensureLanguageModules, ensureProModules } from './modules/lazyModuleLoader';

import './styles/tutorials.css';
import './styles/templates.css';

const CodePanel = lazyWithRetry(() => import('./components/CodePanel'), 'CodePanel');
const TutorialsList = lazyWithRetry(() => import('./components/tutorials/TutorialsList'), 'TutorialsList');
const TutorialController = lazyWithRetry(() => import('./components/tutorials/TutorialController'), 'TutorialController');
const TemplatesList = lazyWithRetry(() => import('./components/modals/TemplatesList'), 'TemplatesList');
const CommandPaletteModal = lazyWithRetry(() => import('./components/modals/CommandPaletteModal'), 'CommandPaletteModal');
const ProjectLibraryModal = lazyWithRetry(() => import('./components/modals/ProjectLibraryModal'), 'ProjectLibraryModal');
const ChallengeHubModal = lazyWithRetry(() => import('./games/ChallengeHubModal'), 'ChallengeHubModal');

function formatLanguageDisplay(lang) {
  if (lang === 'javascript') return 'JavaScript';
  if (lang === 'java') return 'Java';
  return 'Python';
}

function purgeUnusedWorkspaceVariables(ws) {
  try {
    const varMap = ws?.getVariableMap?.();
    if (!varMap) return;
    const allVars = varMap.getAllVariables?.() || [];
    const blocks = ws.getAllBlocks?.(false) || [];
    if (blocks.length === 0) {
      allVars.forEach((v) => varMap.deleteVariable?.(v));
      return;
    }
    const usedIds = new Set();
    blocks.forEach((b) => {
      b.getVars?.().forEach((v) => usedIds.add(String(v)));
      b.getVarModels?.().forEach((m) => usedIds.add(m.getId()));
    });
    allVars.forEach((v) => {
      if (!usedIds.has(v.getId()) && !usedIds.has(v.getName())) {
        varMap.deleteVariable?.(v);
      }
    });
  } catch {
    // Ignore Blockly variable cleanup errors
  }
}

const PRO_TOOLBOX_STORAGE_KEY = 'python-pop-pro-toolbox';

const MAX_XML_FILE_BYTES = 5 * 1024 * 1024; // 5 MB safety limit for workspace XML uploads

function generateCodeForWorkspace(workspace, language) {
  if (!workspace) return '';
  try {
    switch (language) {
      case 'python':
        return globalThis.Python?.workspaceToCode(workspace) || '';
      case 'java':
        return globalThis.Java ? globalThis.Java.workspaceToCode(workspace) : '';
      case 'javascript':
        return globalThis.JavaScript ? globalThis.JavaScript.workspaceToCode(workspace) : '';
      default:
        return '';
    }
  } catch (error) {
    console.error('Code generation error:', error);
    return `// Error generating ${language} code: ${error.message}`;
  }
}

function getFileNameForLanguage(language) {
  const extensions = { python: 'py', java: 'java', javascript: 'js' };
  return language === 'java' ? 'Main.java' : `script.${extensions[language] || 'txt'}`;
}

export default function App() {
  const initialSharedProjectRef = useRef(
    typeof window !== 'undefined' ? decodeProjectShareHash(window.location.hash) : null
  );
  const initialAutosaveRef = useRef(loadSharedWorkspaceProject());
  const [code, setCode] = useState('');
  const [allCodes, setAllCodes] = useState({ python: '', javascript: '', java: '' });
  const [compatibility, setCompatibility] = useState(() => ({
    python: { compatible: true, unsupportedBlocks: [], summary: '' },
    javascript: { compatible: true, unsupportedBlocks: [], summary: '' },
    java: { compatible: true, unsupportedBlocks: [], summary: '' },
  }));
  // Start with code panel collapsed; only open when toggled
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [compareMode, setCompareMode] = useState(false);
  const [mainWorkspace, setMainWorkspace] = useState(null);
  const [blockCount, setBlockCount] = useState(0);
  const [canvasMeta, setCanvasMeta] = useState({ scale: 0.85, canUndo: false, canRedo: false });
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const [showTutorials, setShowTutorials] = useState(false);
  const [activeTutorial, setActiveTutorial] = useState(null);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showProjectLibrary, setShowProjectLibrary] = useState(false);
  const [isToolboxCollapsed, setIsToolboxCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 768
  );
  const [proMode, setProMode] = useState(() => {
    try {
      return globalThis.localStorage?.getItem(PRO_TOOLBOX_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [showPlayHub, setShowPlayHub] = useState(false);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [challengeResult, setChallengeResult] = useState(null);
  const [externalStageSession, setExternalStageSession] = useState(null);
  const [isSplitView, setIsSplitView] = useState(false);
  const [isFlyoutOpen, setIsFlyoutOpen] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState(null);
  const [saveStatus, setSaveStatus] = useState('saved');
  const [pendingRunStamp, setPendingRunStamp] = useState(0);
  const [isExecuting, setIsExecuting] = useState(false);
  const [staleChunkDetected, setStaleChunkDetected] = useState(false);
  const isToolboxCollapsedRef = useRef(isToolboxCollapsed);
  const isCollapsedRef = useRef(isCollapsed);
  const activeChallengeRef = useRef(activeChallenge);
  const sandboxSnapshotRef = useRef(null);
  isToolboxCollapsedRef.current = isToolboxCollapsed;
  isCollapsedRef.current = isCollapsed;
  activeChallengeRef.current = activeChallenge;

  const padWorkspaceViewport = useCallback((ws, overrides = {}) => {
    if (!ws) return;
    requestAnimationFrame(() => {
      try {
        frameWorkspaceSafely(ws, {
          isToolboxCollapsed: isToolboxCollapsedRef.current,
          isCodePanelOpen: !isCollapsedRef.current,
          isChallengeActive: Boolean(activeChallengeRef.current),
          ...overrides,
        });
      } catch {
        // Ignore framing errors during workspace teardown
      }
    });
  }, []);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });
  const [currentLanguage, setCurrentLanguage] = useState(
    () => initialSharedProjectRef.current?.language || initialAutosaveRef.current?.language || 'python'
  );
  const [startupModulesReady, setStartupModulesReady] = useState(
    () => currentLanguage === 'python' && !proMode
  );
  const [polyglotReady, setPolyglotReady] = useState(false);

  const refreshPolyglotState = useCallback((ws, targetLang = window._currentLanguage || 'python') => {
    if (!ws) return '';
    syncWorkspaceCompatibilityWarnings(ws, targetLang);
    const { codes, compatibility: nextCompat } = generateAllLanguages(ws);
    const activeCode = codes[targetLang] || '';
    setAllCodes(codes);
    setCompatibility(nextCompat);
    setCode(activeCode);
    return activeCode;
  }, []);

  const handleAllCodesChange = useCallback(({ codes, compatibility: nextCompat }) => {
    if (codes) setAllCodes(codes);
    if (nextCompat) setCompatibility(nextCompat);
  }, []);

  useEffect(() => {
    if (startupModulesReady) return undefined;
    let active = true;
    ensureAllLanguageGenerators({ proMode })
      .catch((err) => console.warn('Startup module preload warning:', err))
      .finally(() => {
        if (active) {
          setStartupModulesReady(true);
          setPolyglotReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [startupModulesReady, proMode]);

  useEffect(() => {
    if (!startupModulesReady) return undefined;
    let active = true;
    ensureAllLanguageGenerators({ proMode })
      .then(() => {
        if (!active) return;
        setPolyglotReady(true);
        if (mainWorkspace) {
          refreshPolyglotState(mainWorkspace, window._currentLanguage || 'python');
        }
      })
      .catch((err) => console.warn('Polyglot generator background warmup warning:', err));
    return () => {
      active = false;
    };
  }, [startupModulesReady, proMode, mainWorkspace, refreshPolyglotState]);
  const [transitionState, setTransitionState] = useState({
    isVisible: false,
    targetLanguage: 'python',
    customMessage: '',
  });

  const codePanelRef = useRef(null);
  const autosaveTimerRef = useRef(null);
  const restoredOnceRef = useRef(false);
  const traceTimerRef = useRef(null);
  const insertCountRef = useRef(0);
  const toastTimerRef = useRef(null);
  const transitionTimersRef = useRef([]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-language', currentLanguage);
    }
  }, [currentLanguage]);

  useEffect(() => {
    const onStaleChunk = () => {
      setStaleChunkDetected(true);
      try {
        if (mainWorkspace) {
          const xmlText = globalThis.Blockly.Xml.domToText(globalThis.Blockly.Xml.workspaceToDom(mainWorkspace));
          saveSharedWorkspaceProject(currentLanguage, xmlText);
        }
      } catch {
        // Ignore snapshot error on stale chunk
      }
    };
    window.addEventListener('codeasthram:stale-chunk', onStaleChunk);
    return () => {
      window.removeEventListener('codeasthram:stale-chunk', onStaleChunk);
    };
  }, [mainWorkspace, currentLanguage]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      if (traceTimerRef.current) clearTimeout(traceTimerRef.current);
      transitionTimersRef.current.forEach(clearTimeout);
    };
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ visible: true, message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast({ visible: false, message: '', type: 'info' });
    }, 3000);
  }, []);

  // Memoized toolbox configuration: Core mode shares ONE unified cross-compiled Core toolbox across Python/JS/Java
  const toolboxLangKey = proMode ? currentLanguage : 'unified';
  const toolboxConfig = useMemo(
    () =>
      activeChallenge
        ? buildChallengeToolboxConfig(activeChallenge.allowedBlocks)
        : getToolboxConfig(toolboxLangKey === 'unified' ? 'python' : toolboxLangKey, { proMode }),
    [activeChallenge, toolboxLangKey, proMode]
  );

  const runtimeCapability = useMemo(
    () => analyzeProgramRuntime(code, currentLanguage),
    [code, currentLanguage]
  );

  const toggleProMode = useCallback(async () => {
    const next = !proMode;
    if (next) {
      try {
        await ensureProModules();
      } catch (err) {
        console.error('Failed to load Pro modules:', err);
      }
    }
    setProMode(next);
    try {
      globalThis.localStorage?.setItem(PRO_TOOLBOX_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    showToast(
      next ? 'Pro Mode unlocked: All Data & Language libraries visible' : 'Core Visual Mode active: Clean beginner toolbox',
      'info'
    );
  }, [proMode, showToast]);

  const downloadFile = useCallback(() => {
    const fileName = getFileNameForLanguage(currentLanguage);
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Downloaded ${fileName}`, 'success');
  }, [code, currentLanguage, showToast]);

  // Restore shared hash link or autosaved session once when workspace mounts
  useEffect(() => {
    if (!mainWorkspace || restoredOnceRef.current) return;
    restoredOnceRef.current = true;
    window._currentLanguage = currentLanguage;
    const shared = initialSharedProjectRef.current;
    const saved = shared?.xml ? shared : initialAutosaveRef.current;
    let active = true;
    (async () => {
      const targetLang = saved?.language || currentLanguage;
      if (targetLang !== 'python' || proMode || (saved?.xml && saved.xml.includes('<block'))) {
        try {
          await ensureAllLanguageGenerators({ proMode: proMode || Boolean(saved?.xml) });
        } catch (err) {
          console.warn('Lazy language initialization warning:', err);
        }
      }
      if (!active) return;
      if (saved?.xml && saved.xml.includes('<block')) {
        try {
          const xmlDom = globalThis.Blockly.utils.xml.textToDom(saved.xml);
          globalThis.Blockly.Xml.clearWorkspaceAndLoadFromXml(xmlDom, mainWorkspace);
          padWorkspaceViewport(mainWorkspace);
          const restoredBlocks = mainWorkspace.getAllBlocks(false).length;
          setBlockCount(restoredBlocks);
          refreshPolyglotState(mainWorkspace, targetLang);
          if (shared) {
            showToast(`Loaded shared project "${shared.name}"`, 'success');
          }
        } catch (err) {
          console.warn('Skipping malformed autosaved workspace:', err?.message || err);
          clearAutosavedWorkspace();
        }
      } else {
        refreshPolyglotState(mainWorkspace, targetLang);
      }
    })();
    return () => {
      active = false;
    };
  }, [mainWorkspace, currentLanguage, proMode, padWorkspaceViewport, showToast, refreshPolyglotState]);

  const getCurrentWorkspaceXmlText = useCallback(() => {
    if (!mainWorkspace) return '';
    try {
      const blocks = mainWorkspace.getAllBlocks(false);
      if (!blocks || blocks.length === 0) return '';
      const xmlDom = globalThis.Blockly.Xml.workspaceToDom(mainWorkspace);
      return globalThis.Blockly.Xml.domToText(xmlDom);
    } catch {
      return '';
    }
  }, [mainWorkspace]);

  const handleLoadProjectSnapshot = useCallback(
    (proj) => {
      if (!mainWorkspace || !proj?.xml) return;
      const performLoad = async () => {
        const targetLang = proj.language || currentLanguage;
        try {
          await ensureAllLanguageGenerators({ proMode: true });
        } catch (err) {
          console.warn('Module preload warning:', err);
        }
        if (targetLang !== currentLanguage) {
          setCurrentLanguage(targetLang);
          window._currentLanguage = targetLang;
        }
        try {
          const curXml = getCurrentWorkspaceXmlText();
          if (curXml) pushRecoverySnapshot(currentLanguage, `Before opening "${proj.name}"`, curXml);
          const xmlDom = globalThis.Blockly.utils.xml.textToDom(proj.xml);
          globalThis.Blockly.Xml.clearWorkspaceAndLoadFromXml(xmlDom, mainWorkspace);
          purgeUnusedWorkspaceVariables(mainWorkspace);
          mainWorkspace.clearUndo?.();
          padWorkspaceViewport(mainWorkspace);
          refreshPolyglotState(mainWorkspace, targetLang);
          saveSharedWorkspaceProject(targetLang, proj.xml);
          showToast(`Opened "${proj.name}"`, 'success');
        } catch (err) {
          console.error('Failed to open saved project:', err);
          showToast('Could not load saved project XML.', 'error');
        }
      };

      const curCount = mainWorkspace.getAllBlocks(false).length;
      if (curCount > 0 && !activeChallengeRef.current) {
        setPendingConfirm({
          title: `Load "${proj.name}"?`,
          message: `You currently have ${curCount} block${curCount === 1 ? '' : 's'} on the canvas. Loading this saved project will replace ${curCount === 1 ? 'it' : 'them'}.`,
          confirmLabel: 'Load Project',
          variant: 'danger',
          onConfirm: () => {
            setPendingConfirm(null);
            performLoad();
          },
        });
      } else {
        performLoad();
      }
    },
    [currentLanguage, getCurrentWorkspaceXmlText, mainWorkspace, padWorkspaceViewport, proMode, showToast]
  );

  const handleWorkspaceStats = useCallback(
    ({ blockCount: count, xmlText }) => {
      setBlockCount(count);
      if (activeChallengeRef.current) return;
      setSaveStatus('saving');
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = setTimeout(() => {
        saveSharedWorkspaceProject(currentLanguage, count > 0 && xmlText ? xmlText : '');
        if (count === 0) clearAutosavedWorkspace();
        setSaveStatus('saved');
      }, 450);
    },
    [currentLanguage]
  );

  // Update active workspace code and compatibility markers when language changes
  useEffect(() => {
    if (mainWorkspace) {
      try {
        window._currentLanguage = currentLanguage;
        refreshPolyglotState(mainWorkspace, currentLanguage);
      } catch (err) {
        console.error("Error generating code for language:", currentLanguage, err);
      }
    }
  }, [currentLanguage, mainWorkspace, refreshPolyglotState]);

  const saveWorkspaceXML = useCallback(() => {
    if (!mainWorkspace) return;

    const xmlDom = globalThis.Blockly.Xml.workspaceToDom(mainWorkspace);

    const cleanXml = (element) => {
      if (element.getAttribute) {
        element.removeAttribute('xmlns');
        element.removeAttribute('xmlns:blockly');
      }
      if (element.tagName === 'block') {
        element.removeAttribute('id');
        element.removeAttribute('x');
        element.removeAttribute('y');
      }
      if (element.tagName === 'shadow') {
        element.removeAttribute('id');
      }
      Array.from(element.children || []).forEach(cleanXml);
      return element;
    };

    const clonedDom = xmlDom.cloneNode(true);
    const cleanedDom = cleanXml(clonedDom);
    let xmlText = globalThis.Blockly.Xml.domToPrettyText(cleanedDom);
    xmlText = xmlText.replace(/\s*xmlns="[^"]*blockly[^"]*"/gi, '');
    xmlText = xmlText.replace(/\s*xmlns="https:\/\/developers\.google\.com\/blockly\/xml"/gi, '');

    const blob = new Blob([xmlText], { type: 'text/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workspace.xml';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Workspace XML saved!', 'success');
  }, [mainWorkspace, showToast]);

  const loadWorkspaceXML = useCallback((event) => {
    const inputEl = event.target;
    const file = inputEl.files?.[0];
    if (!file) return;

    // Reset input value so loading the same file again still triggers onChange
    inputEl.value = '';

    if (file.size > MAX_XML_FILE_BYTES) {
      showToast('XML file is too large (max 5 MB).', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const xmlText = typeof reader.result === 'string' ? reader.result : '';
        const parser = new DOMParser();
        const dom = parser.parseFromString(xmlText, 'text/xml');
        const parseError = dom.querySelector('parsererror');
        if (parseError || !dom.documentElement || dom.documentElement.tagName.toLowerCase() !== 'xml') {
          showToast('Invalid Blockly workspace XML file.', 'error');
          return;
        }
        if (!mainWorkspace) return;
        ensureAllLanguageGenerators({ proMode: true })
          .catch(() => {})
          .finally(() => {
            globalThis.Blockly.Xml.clearWorkspaceAndLoadFromXml(dom.documentElement, mainWorkspace);
            setTimeout(() => {
              try {
                refreshPolyglotState(mainWorkspace, currentLanguage);
                padWorkspaceViewport(mainWorkspace);
                showToast('Workspace loaded successfully!', 'success');
              } catch (e) {
                console.error('Code generation error after load:', e);
                showToast('Loaded workspace, but code generation encountered an error.', 'error');
              }
            }, 80);
          });
      } catch (error) {
        console.error('Invalid XML:', error);
        showToast('Failed to parse workspace XML.', 'error');
      }
    };
    reader.onerror = () => {
      showToast('Failed to read selected file.', 'error');
    };
    reader.readAsText(file);
  }, [mainWorkspace, currentLanguage, showToast]);

  const newWorkspace = useCallback(() => {
    if (!mainWorkspace) return;
    if (mainWorkspace.getAllBlocks(false).length === 0) {
      showToast('Workspace is already empty.', 'info');
      return;
    }
    setShowClearConfirm(true);
  }, [mainWorkspace, showToast]);

  const confirmClearWorkspace = useCallback(() => {
    setShowClearConfirm(false);
    if (!mainWorkspace) return;
    const prevXml = getCurrentWorkspaceXmlText();
    if (prevXml) pushRecoverySnapshot(currentLanguage, 'Before workspace clear', prevXml);
    mainWorkspace.clear();
    mainWorkspace.clearUndo?.();
    purgeUnusedWorkspaceVariables(mainWorkspace);
    clearAutosavedWorkspace();
    setBlockCount(0);
    setOnboardingDismissed(false);
    try {
      refreshPolyglotState(mainWorkspace, currentLanguage);
      showToast('Started a fresh workspace.', 'info');
    } catch (e) {
      console.error('Code generation error after clearing:', e);
    }
  }, [currentLanguage, getCurrentWorkspaceXmlText, mainWorkspace, refreshPolyglotState, showToast]);

  const handleResetStudentSession = useCallback(() => {
    setPendingConfirm({
      title: 'Reset Studio for Next Student?',
      message: 'This clears all saved workspaces across Python, JavaScript, and Java, plus local history and backpack items.',
      confirmLabel: 'Reset Studio',
      variant: 'danger',
      onConfirm: () => {
        setPendingConfirm(null);
        resetStudentSession();
        if (mainWorkspace) {
          mainWorkspace.clear();
          mainWorkspace.clearUndo?.();
          purgeUnusedWorkspaceVariables(mainWorkspace);
          refreshPolyglotState(mainWorkspace, currentLanguage);
        }
        setBlockCount(0);
        setActiveChallenge(null);
        setActiveTutorial(null);
        setOnboardingDismissed(false);
        showToast('Ready for next student!', 'success');
      },
    });
  }, [currentLanguage, mainWorkspace, showToast]);

  const handleCapture = useCallback(async (requestedFormat = 'png') => {
    const format = requestedFormat === 'svg' ? 'svg' : 'png';
    try {
      const { captureWorkspaceScreenshot } = await import('./modules/screenshot');
      const result = await captureWorkspaceScreenshot({
        workspace: mainWorkspace,
        elementSelector: '.blockly-container',
        fileName: `code-asthram-${currentLanguage}-blocks.${format}`,
        format,
        padding: 48,
      });
      if (result?.ok) {
        const kindLabel = format === 'svg' ? 'Vector SVG' : 'Blocks screenshot';
        showToast(
          result.copied
            ? `${kindLabel} downloaded & copied to clipboard!`
            : `${kindLabel} downloaded!`,
          'success'
        );
      } else if (result?.reason === 'empty') {
        showToast('Place blocks on the canvas first to capture a screenshot.', 'info');
      } else {
        showToast('Failed to capture workspace screenshot.', 'error');
      }
    } catch (err) {
      console.error('Screenshot capture error:', err);
      showToast('Failed to capture workspace screenshot.', 'error');
    }
  }, [currentLanguage, mainWorkspace, showToast]);

  const handleSelectChallenge = useCallback(
    async (challenge) => {
      if (!challenge) return;
      if (!activeChallengeRef.current && mainWorkspace) {
        const snapshotXml = getCurrentWorkspaceXmlText();
        sandboxSnapshotRef.current = {
          xml: snapshotXml,
          language: currentLanguage,
        };
      }
      setActiveTutorial(null);
      setShowTutorials(false);
      setShowPlayHub(false);
      setShowTemplatesModal(false);
      setChallengeResult(null);
      setExternalStageSession(null);
      setActiveChallenge(challenge);
      activeChallengeRef.current = challenge;
      setIsCollapsed(false);
      isCollapsedRef.current = false;
      const targetLang = currentLanguage === 'java' ? 'python' : currentLanguage;
      if (currentLanguage === 'java') {
        setCurrentLanguage('python');
        window._currentLanguage = 'python';
      } else if (targetLang === 'javascript') {
        try {
          await ensureLanguageModules('javascript', { proMode: false });
        } catch {
          // Ignore JS module load fallback
        }
      }
      if (mainWorkspace) {
        try {
          mainWorkspace.hideChaff?.();
          if (challenge.starterXml) {
            const xmlDom = globalThis.Blockly.utils.xml.textToDom(challenge.starterXml);
            globalThis.Blockly.Xml.clearWorkspaceAndLoadFromXml(xmlDom, mainWorkspace);
            mainWorkspace.clearUndo?.();
            setBlockCount(mainWorkspace.getAllBlocks(false).length);
          } else {
            mainWorkspace.clear();
            mainWorkspace.clearUndo?.();
            setBlockCount(0);
          }
          setCode(generateCodeForWorkspace(mainWorkspace, targetLang));
        } catch (err) {
          console.error('Failed to prepare challenge workspace:', err);
        }
      }
      requestAnimationFrame(() => codePanelRef.current?.openStage?.());
    },
    [currentLanguage, getCurrentWorkspaceXmlText, mainWorkspace]
  );

  const handleResetChallengeStarter = useCallback(() => {
    if (!activeChallenge?.starterXml || !mainWorkspace) return;
    try {
      const xmlDom = globalThis.Blockly.utils.xml.textToDom(activeChallenge.starterXml);
      globalThis.Blockly.Xml.clearWorkspaceAndLoadFromXml(xmlDom, mainWorkspace);
      mainWorkspace.clearUndo?.();
      setBlockCount(mainWorkspace.getAllBlocks(false).length);
      setChallengeResult(null);
      setExternalStageSession(null);
      const targetLang = currentLanguage === 'java' ? 'python' : currentLanguage;
      setCode(generateCodeForWorkspace(mainWorkspace, targetLang));
      padWorkspaceViewport(mainWorkspace, { isChallengeActive: true, isCodePanelOpen: true });
      showToast('Starter code restored.', 'info');
    } catch (err) {
      console.error('Failed to reset challenge starter blocks:', err);
    }
  }, [activeChallenge, currentLanguage, mainWorkspace, padWorkspaceViewport, showToast]);

  const handleExitChallenge = useCallback(() => {
    setActiveChallenge(null);
    activeChallengeRef.current = null;
    setChallengeResult(null);
    setExternalStageSession(null);
    if (mainWorkspace) {
      const snapshot = sandboxSnapshotRef.current;
      sandboxSnapshotRef.current = null;
      try {
        if (snapshot?.xml && snapshot.xml.includes('<block')) {
          const xmlDom = globalThis.Blockly.utils.xml.textToDom(snapshot.xml);
          globalThis.Blockly.Xml.clearWorkspaceAndLoadFromXml(xmlDom, mainWorkspace);
          setBlockCount(mainWorkspace.getAllBlocks(false).length);
          padWorkspaceViewport(mainWorkspace, { isChallengeActive: false });
        } else {
          mainWorkspace.clear();
          setBlockCount(0);
        }
        mainWorkspace.clearUndo?.();
        setCode(generateCodeForWorkspace(mainWorkspace, currentLanguage));
      } catch (err) {
        console.error('Failed to restore workspace on challenge exit:', err);
        mainWorkspace.clear();
        setBlockCount(0);
      }
    }
  }, [currentLanguage, mainWorkspace, padWorkspaceViewport]);

  const handleGoHome = useCallback(() => {
    setShowPlayHub(false);
    setShowTemplatesModal(false);
    setShowTutorials(false);
    setShowCommandPalette(false);
    setShowProjectLibrary(false);
    setActiveTutorial(null);
    if (activeChallengeRef.current) {
      handleExitChallenge();
    } else if (mainWorkspace) {
      padWorkspaceViewport(mainWorkspace);
    }
  }, [handleExitChallenge, mainWorkspace, padWorkspaceViewport]);

  const handleClearChallengeWorkspace = useCallback(() => {
    if (!activeChallenge || !mainWorkspace) return;
    mainWorkspace.clear();
    mainWorkspace.clearUndo?.();
    setBlockCount(0);
    setChallengeResult(null);
    setExternalStageSession(null);
    const targetLang = currentLanguage === 'java' ? 'python' : currentLanguage;
    setCode(generateCodeForWorkspace(mainWorkspace, targetLang));
    showToast('Level canvas cleared.', 'info');
  }, [activeChallenge, currentLanguage, mainWorkspace, showToast]);

  const handleRunChallenge = useCallback(() => {
    if (!activeChallenge) return;
    const activeLang = currentLanguage === 'java' ? 'python' : currentLanguage;
    const liveCode = mainWorkspace
      ? generateCodeForWorkspace(mainWorkspace, activeLang)
      : code;
    const liveCount = mainWorkspace
      ? mainWorkspace.getAllBlocks(false).length
      : blockCount;
    if (liveCode !== code) setCode(liveCode);

    const evaluation = evaluateChallengeSolution(
      activeChallenge,
      liveCode,
      activeLang,
      liveCount
    );
    setChallengeResult(evaluation);
    setExternalStageSession({ ...evaluation.sim, runStamp: Date.now() });
    setIsCollapsed(false);
    requestAnimationFrame(() => codePanelRef.current?.openStage?.());
    if (evaluation.passed) {
      saveChallengeWin(activeChallenge.id, evaluation.stars);
      playSuccessChime();
    }
  }, [activeChallenge, mainWorkspace, code, currentLanguage, blockCount]);

  const handleRunFromToolbar = useCallback(() => {
    if (activeChallenge) {
      handleRunChallenge();
      return;
    }
    if (isCollapsed) {
      setIsCollapsed(false);
      if (typeof window !== 'undefined' && window.innerWidth <= 960) {
        setIsToolboxCollapsed(true);
      }
    }
    setPendingRunStamp((n) => n + 1);
  }, [activeChallenge, handleRunChallenge, isCollapsed]);

  const handleLocateCodeLine = useCallback(
    (lineText, options = {}) => {
      if (!mainWorkspace) return;
      const focusBlock = options.focusBlock !== false;
      const matchedBlock = findMatchingBlockForCodeLine(mainWorkspace, lineText);
      if (!matchedBlock) return;
      if (focusBlock) {
        panBlockIntoSafeView(mainWorkspace, matchedBlock, {
          isToolboxCollapsed: isToolboxCollapsedRef.current || Boolean(activeChallenge),
          isCodePanelOpen: !isCollapsedRef.current,
        });
        matchedBlock.select?.();
      }
      const svgRoot = matchedBlock.getSvgRoot?.();
      if (svgRoot) {
        mainWorkspace
          .getAllBlocks(false)
          .forEach((b) => b.getSvgRoot?.()?.classList?.remove('blockly-trace-highlight'));
        svgRoot.classList.add('blockly-trace-highlight');
        if (traceTimerRef.current) clearTimeout(traceTimerRef.current);
        traceTimerRef.current = setTimeout(() => {
          svgRoot.classList.remove('blockly-trace-highlight');
        }, 1200);
      }
    },
    [mainWorkspace, activeChallenge]
  );

  // Global keyboard shortcuts (Ctrl/Cmd+Enter Run, Ctrl/Cmd+K Command Palette, Ctrl/Cmd+B Code Panel, Ctrl/Cmd+\ Toolbox)
  useEffect(() => {
    const handleGlobalKeys = (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === 'Enter') {
        e.preventDefault();
        handleRunFromToolbar();
      } else if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      } else if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsCollapsed((prev) => !prev);
      } else if (mod && e.key === '\\') {
        e.preventDefault();
        setIsToolboxCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, [handleRunFromToolbar]);

  const triggerTransition = useCallback((targetLanguage, customMessage, callback) => {
    transitionTimersRef.current.forEach(clearTimeout);
    transitionTimersRef.current = [];

    setTransitionState({
      isVisible: true,
      targetLanguage,
      customMessage,
    });

    const t1 = setTimeout(() => {
      try {
        callback?.();
      } catch (err) {
        console.error('Transition callback error:', err);
      }
    }, 180);

    const t2 = setTimeout(() => {
      setTransitionState((prev) => ({ ...prev, isVisible: false }));
    }, 560);

    transitionTimersRef.current = [t1, t2];
  }, []);

  const handleSelectTutorial = useCallback((tutorial) => {
    if (!tutorial) return;
    const targetLanguage = tutorial.language || currentLanguage;

    const launchTutorial = () => {
      const prevXml = getCurrentWorkspaceXmlText();
      if (prevXml) pushRecoverySnapshot(currentLanguage, `Before "${tutorial.title}" tutorial`, prevXml);

      if (targetLanguage !== currentLanguage) {
        triggerTransition(
          targetLanguage,
          `Configuring ${formatLanguageDisplay(targetLanguage)} for "${tutorial.title}"`,
          async () => {
            if (mainWorkspace && prevXml) saveSharedWorkspaceProject(currentLanguage, prevXml);
            await ensureAllLanguageGenerators({ proMode });
            setCurrentLanguage(targetLanguage);
            window._currentLanguage = targetLanguage;
            if (mainWorkspace) {
              try {
                if (proMode) {
                  mainWorkspace.updateToolbox(getToolboxConfig(targetLanguage, { proMode }));
                }
                mainWorkspace.clearUndo?.();
                refreshPolyglotState(mainWorkspace, targetLanguage);
              } catch (err) {
                console.error("Error updating workspace for tutorial language:", err);
              }
            }
            setActiveTutorial(tutorial);
            setShowTutorials(false);
          }
        );
      } else {
        setActiveTutorial(tutorial);
        setShowTutorials(false);
      }
    };

    const curCount = mainWorkspace?.getAllBlocks?.(false)?.length || 0;
    if (curCount > 0 && !activeChallengeRef.current) {
      setShowTutorials(false);
      setPendingConfirm({
        title: `Start "${tutorial.title}"?`,
        message: `You currently have ${curCount} block${curCount === 1 ? '' : 's'} on the canvas. Starting this tutorial will save a snapshot and replace ${curCount === 1 ? 'it' : 'them'}.`,
        confirmLabel: 'Start Tutorial',
        variant: 'danger',
        onConfirm: () => {
          setPendingConfirm(null);
          launchTutorial();
        },
      });
    } else {
      launchTutorial();
    }
  }, [currentLanguage, getCurrentWorkspaceXmlText, mainWorkspace, proMode, triggerTransition]);

  const handleLoadTemplate = useCallback((template) => {
    if (!mainWorkspace || !template) return;

    const targetLanguage = template.language || currentLanguage;
    const isLanguageSwitch = targetLanguage !== currentLanguage;

    const performLoad = async () => {
      const prevXml = getCurrentWorkspaceXmlText();
      if (prevXml) pushRecoverySnapshot(currentLanguage, `Before "${template.title}"`, prevXml);
      try {
        await ensureAllLanguageGenerators({ proMode: true });
      } catch (err) {
        console.warn('Template module preload warning:', err);
      }
      if (isLanguageSwitch) {
        setCurrentLanguage(targetLanguage);
        window._currentLanguage = targetLanguage;
      }

      const handleFinishedLoading = (event) => {
        if (event.type !== globalThis.Blockly.Events.FINISHED_LOADING) return;
        try {
          purgeUnusedWorkspaceVariables(mainWorkspace);
          mainWorkspace.clearUndo?.();
          refreshPolyglotState(mainWorkspace, targetLanguage);
          saveSharedWorkspaceProject(targetLanguage, template.workspaceXml);
        } catch (e) {
          console.error('Code generation error after load:', e);
          showToast("Code generation failed after loading template.", 'error');
        } finally {
          mainWorkspace.removeChangeListener(handleFinishedLoading);
        }
      };

      mainWorkspace.addChangeListener(handleFinishedLoading);

      try {
        const xml = globalThis.Blockly.utils.xml.textToDom(template.workspaceXml);
        globalThis.Blockly.Xml.clearWorkspaceAndLoadFromXml(xml, mainWorkspace);
        padWorkspaceViewport(mainWorkspace);
        setShowTemplatesModal(false);
        showToast(`Loaded "${template.title}" (live across Python, JavaScript & Java)`, 'success');
      } catch (e) {
        console.error("Error loading template XML:", e);
        showToast("Failed to load template: Invalid XML", 'error');
        mainWorkspace.removeChangeListener(handleFinishedLoading);
      }
    };

    const curCount = mainWorkspace.getAllBlocks(false).length;
    if (curCount > 0 && !activeChallengeRef.current) {
      setShowTemplatesModal(false);
      // Wait one animation frame after native Templates <dialog> closes before calling showModal() on ConfirmDialog
      requestAnimationFrame(() => {
        setPendingConfirm({
          title: `Load "${template.title}"?`,
          message: `Your canvas currently has ${curCount} block${curCount === 1 ? '' : 's'}. Loading this template will replace ${curCount === 1 ? 'it' : 'them'}.`,
          confirmLabel: 'Load Template',
          variant: 'danger',
          onConfirm: () => {
            setPendingConfirm(null);
            performLoad();
          },
        });
      });
    } else {
      performLoad();
    }
  }, [currentLanguage, getCurrentWorkspaceXmlText, mainWorkspace, padWorkspaceViewport, refreshPolyglotState, showToast]);

  const handleLanguageChange = useCallback((newLanguage) => {
    if (newLanguage === currentLanguage) return;
    if (newLanguage === 'java' && activeChallengeRef.current) {
      showToast('Play Lab missions run in Python or JavaScript.', 'info');
      return;
    }

    setCurrentLanguage(newLanguage);
    window._currentLanguage = newLanguage;

    if (!activeChallengeRef.current) {
      const currentXml = getCurrentWorkspaceXmlText();
      saveSharedWorkspaceProject(newLanguage, currentXml);
    }

    if (mainWorkspace) {
      try {
        refreshPolyglotState(mainWorkspace, newLanguage);
      } catch (err) {
        console.error('Error syncing language target:', err);
      }
    }

    ensureAllLanguageGenerators({ proMode })
      .then(() => {
        if (mainWorkspace && (window._currentLanguage || 'python') === newLanguage) {
          refreshPolyglotState(mainWorkspace, newLanguage);
        }
      })
      .catch((err) => {
        console.warn('Background polyglot warmup warning:', err);
      });
  }, [currentLanguage, getCurrentWorkspaceXmlText, mainWorkspace, proMode, refreshPolyglotState, showToast]);

  useEffect(() => {
    if (!mainWorkspace) return;
    if (isToolboxCollapsed) {
      mainWorkspace.hideChaff?.();
    }
    const raf = requestAnimationFrame(() => {
      globalThis.Blockly?.svgResize?.(mainWorkspace);
    });
    return () => cancelAnimationFrame(raf);
  }, [isToolboxCollapsed, mainWorkspace]);

  const toggleCollapsed = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      if (!next && typeof window !== 'undefined' && window.innerWidth <= 960) {
        setIsToolboxCollapsed(true);
      }
      return next;
    });
  }, []);
  const toggleToolbox = useCallback(() => {
    setIsToolboxCollapsed((prev) => {
      const next = !prev;
      if (!next && typeof window !== 'undefined' && window.innerWidth <= 960) {
        setIsCollapsed(true);
      }
      return next;
    });
  }, []);
  const toggleSplitView = useCallback(() => {
    setIsSplitView((prev) => !prev);
    setIsCollapsed(false);
  }, []);
  const toggleTutorials = useCallback(() => setShowPlayHub((prev) => !prev), []);
  const openTemplatesModal = useCallback(() => setShowTemplatesModal(true), []);

  const activeCodeLine = useMemo(() => {
    if (!selectedBlock || !code) return null;
    return findCodeLineForBlock(selectedBlock, code)?.lineNumber || null;
  }, [selectedBlock, code]);

  const activeCodeLines = useMemo(() => {
    if (!selectedBlock) return { python: null, javascript: null, java: null };
    return {
      python: allCodes.python ? findCodeLineForBlock(selectedBlock, allCodes.python)?.lineNumber || null : null,
      javascript: allCodes.javascript ? findCodeLineForBlock(selectedBlock, allCodes.javascript)?.lineNumber || null : null,
      java: allCodes.java ? findCodeLineForBlock(selectedBlock, allCodes.java)?.lineNumber || null : null,
    };
  }, [selectedBlock, allCodes]);

  const insertBlockOnCanvas = useCallback(
    (blockType, label) => {
      if (!mainWorkspace || !blockType) return;
      const BlocklyNS = globalThis.Blockly;
      if (!BlocklyNS?.Blocks?.[blockType]) {
        showToast(`Block "${label || blockType}" is not registered for this toolbox.`, 'info');
        return;
      }
      try {
        const block = mainWorkspace.newBlock(blockType);
        block.initSvg?.();
        block.render?.();
        const scale = mainWorkspace.scale || 0.85;
        const abs = mainWorkspace.getMetricsManager?.()?.getAbsoluteMetrics?.();
        const absLeft = Number.isFinite(abs?.left) ? abs.left : 224;
        const offset = computeNextInsertPosition(insertCountRef.current++);
        const safeScreenX = (isToolboxCollapsedRef.current ? 72 : 284) + offset.dx;
        const safeScreenY = 120 + offset.dy;
        const wx = (safeScreenX - absLeft - (mainWorkspace.scrollX || 0)) / scale;
        const wy = (safeScreenY - (mainWorkspace.scrollY || 0)) / scale;
        block.moveBy?.(Math.round(wx), Math.round(wy));
        panBlockIntoSafeView(mainWorkspace, block, {
          isToolboxCollapsed: isToolboxCollapsedRef.current,
          isCodePanelOpen: !isCollapsedRef.current,
        });
        block.select?.();
        setSelectedBlock(block);
        showToast(`Inserted ${label || blockType}`, 'success');
      } catch (err) {
        console.error('Failed to insert block from command palette:', err);
        showToast('Could not insert block onto workspace.', 'error');
      }
    },
    [mainWorkspace, showToast]
  );

  const handleExecutePaletteItem = useCallback(
    (item) => {
      if (!item) return;
      if (item.category === 'Block') {
        insertBlockOnCanvas(item.blockType, item.label);
      } else if (item.category === 'Language' && item.language) {
        handleLanguageChange(item.language);
      } else if (item.category === 'Template' && item.template) {
        handleLoadTemplate(item.template);
      } else if (item.category === 'Tutorial' && item.tutorial) {
        handleSelectTutorial(item.tutorial);
      } else if (item.category === 'Project' && item.project) {
        handleLoadProjectSnapshot(item.project);
      } else if (item.category === 'Play Lab' && item.challenge) {
        handleSelectChallenge(item.challenge);
      } else if (item.category === 'Action') {
        switch (item.actionId) {
          case 'run':
            handleRunFromToolbar();
            break;
          case 'open-play-hub':
            setShowPlayHub(true);
            break;
          case 'capture-png':
            handleCapture('png');
            break;
          case 'capture-svg':
            handleCapture('svg');
            break;
          case 'download-code':
            downloadFile();
            break;
          case 'fit-canvas':
            fitWorkspaceToView(mainWorkspace, {
              isToolboxCollapsed: isToolboxCollapsedRef.current,
              isCodePanelOpen: !isCollapsedRef.current,
              isChallengeActive: Boolean(activeChallengeRef.current),
            });
            break;
          case 'tidy':
            if (
              arrangeWorkspaceBlocks(mainWorkspace, {
                isToolboxCollapsed: isToolboxCollapsedRef.current,
                isCodePanelOpen: !isCollapsedRef.current,
                isChallengeActive: Boolean(activeChallengeRef.current),
              })
            ) {
              showToast('Blocks arranged into clean grid', 'info');
            }
            break;
          case 'toggle-toolbox':
            toggleToolbox();
            break;
          case 'toggle-code':
            toggleCollapsed();
            break;
          case 'toggle-split':
            toggleSplitView();
            break;
          case 'toggle-theme':
            toggleTheme();
            break;
          case 'toggle-comfort':
            toggleComfortMode();
            break;
          case 'open-templates':
            setShowTemplatesModal(true);
            break;
          case 'open-tutorials':
            setShowTutorials(true);
            break;
          case 'open-projects':
            setShowProjectLibrary(true);
            break;
          default:
            break;
        }
      }
    },
    [
      downloadFile,
      handleCapture,
      handleLanguageChange,
      handleLoadProjectSnapshot,
      handleLoadTemplate,
      handleRunFromToolbar,
      handleSelectChallenge,
      handleSelectTutorial,
      insertBlockOnCanvas,
      mainWorkspace,
      showToast,
      toggleCollapsed,
      toggleSplitView,
      toggleToolbox,
    ]
  );

  return (
    <MotionConfig reducedMotion="user">
      <a href="#workspace-main" className="skip-link">
        Skip to workspace
      </a>
      <Toolbar
        onRun={handleRunFromToolbar}
        onStopExecution={() => codePanelRef.current?.stopCode?.()}
        isExecuting={isExecuting}
        saveStatus={saveStatus}
        runtimeCapability={runtimeCapability}
        onToggleCollapse={toggleCollapsed}
        isCollapsed={isCollapsed}
        onToggleToolbox={toggleToolbox}
        isToolboxCollapsed={isToolboxCollapsed}
        isChallengeActive={Boolean(activeChallenge)}
        isTutorialActive={Boolean(activeTutorial)}
        onGoHome={handleGoHome}
        onToggleTutorials={toggleTutorials}
        onToggleGuidedTutorials={() => setShowTutorials(true)}
        onToggleTemplates={openTemplatesModal}
        onOpenLibrary={() => setShowProjectLibrary(true)}
        onOpenCommandPalette={() => setShowCommandPalette(true)}
        currentLanguage={currentLanguage}
        compatibility={compatibility}
        onLanguageChange={handleLanguageChange}
      />
      {staleChunkDetected && (
        <div className="chunk-recovery-banner" role="alert">
          <div className="chunk-recovery-text">
            <strong>New update ready</strong>
            <span>Your current blocks are safely saved locally. Reload once to sync the studio.</span>
          </div>
          <div className="chunk-recovery-actions">
            <button
              type="button"
              className="btn-primary chunk-reload-btn"
              onClick={() => window.location.reload()}
            >
              Reload Studio
            </button>
          </div>
        </div>
      )}
      <main
        id="workspace-main"
        className={[
          'main-layout',
          isToolboxCollapsed ? 'toolbox-collapsed' : 'toolbox-visible',
          isCollapsed ? 'code-panel-collapsed' : 'code-panel-open',
          isFlyoutOpen ? 'flyout-open' : 'flyout-closed',
          activeChallenge ? 'in-challenge' : 'in-sandbox',
        ].join(' ')}
        tabIndex={-1}
      >
        <div className="blockly-container">
          <StudioBackdrop currentLanguage={currentLanguage} />
          {startupModulesReady && (
            <BlocklyEditor
              onCodeChange={setCode}
              onAllCodesChange={handleAllCodesChange}
              toolboxConfig={toolboxConfig}
              onWorkspaceCreated={setMainWorkspace}
              onWorkspaceStats={handleWorkspaceStats}
              onCanvasMetaChange={setCanvasMeta}
              onSelectBlock={setSelectedBlock}
              onFlyoutChange={(open) => {
                setIsFlyoutOpen(open);
                if (open && typeof window !== 'undefined' && window.innerWidth <= 960 && !isCollapsedRef.current) {
                  setIsCollapsed(true);
                }
              }}
              isToolboxCollapsed={isToolboxCollapsed}
              isCodePanelOpen={!isCollapsed}
              compareMode={compareMode}
              isChallengeActive={Boolean(activeChallenge)}
            />
          )}
          {blockCount === 0 && !activeTutorial && !activeChallenge && !onboardingDismissed && !isFlyoutOpen && isCollapsed && (
            <WorkspaceOnboarding
              currentLanguage={currentLanguage}
              onOpenTemplates={openTemplatesModal}
              onOpenTutorials={toggleTutorials}
              onDismiss={() => setOnboardingDismissed(true)}
            />
          )}
          <div className="corner-controls-dock" aria-hidden="true">
            <span className="corner-dock-label">Bag</span>
            <span className="corner-dock-label">Trash</span>
          </div>
          <div className="workspace-bottom-rail">
            <CanvasControlPill
              workspace={mainWorkspace}
              zoomScale={canvasMeta.scale}
              canUndo={canvasMeta.canUndo}
              canRedo={canvasMeta.canRedo}
              isToolboxCollapsed={isToolboxCollapsed}
              isCodePanelOpen={!isCollapsed}
              isChallengeActive={Boolean(activeChallenge)}
              onStatusToast={showToast}
            />
            <StudioDock
              onNew={newWorkspace}
              onSave={saveWorkspaceXML}
              onLoad={loadWorkspaceXML}
              onOpenLibrary={() => setShowProjectLibrary(true)}
              onCapture={handleCapture}
              onOpenShortcuts={() => setShowShortcutsModal(true)}
              onResetStudentSession={handleResetStudentSession}
              proMode={proMode}
              onToggleProMode={toggleProMode}
            />
          </div>
          <ChunkErrorBoundary>
            <Suspense fallback={null}>
              <CodePanel
                ref={codePanelRef}
                code={code}
                allCodes={allCodes}
                compatibility={compatibility}
                activeCodeLines={activeCodeLines}
                compareMode={compareMode}
                onCompareModeChange={setCompareMode}
                getWorkspaceXml={getCurrentWorkspaceXmlText}
                isCollapsed={isCollapsed}
                onToggleCollapse={toggleCollapsed}
                onDownload={downloadFile}
                currentLanguage={currentLanguage}
                onSelectLanguage={handleLanguageChange}
                runtimeCapability={runtimeCapability}
                onLocateCodeLine={handleLocateCodeLine}
                activeCodeLine={activeCodeLine}
                isSplitView={isSplitView}
                onToggleSplitView={toggleSplitView}
                activeChallenge={activeChallenge}
                externalStageSession={externalStageSession}
                challengeBlockCount={blockCount}
                challengeResult={challengeResult}
                pendingRunStamp={pendingRunStamp}
                onExecutingChange={setIsExecuting}
                hasNextChallenge={(() => {
                  if (!activeChallenge) return false;
                  const all = getAllChallenges();
                  const idx = all.findIndex((c) => c.id === activeChallenge.id);
                  return idx >= 0 && idx < all.length - 1;
                })()}
                onRunChallenge={handleRunChallenge}
                onResetChallenge={handleResetChallengeStarter}
                onClearChallenge={handleClearChallengeWorkspace}
                onNextChallenge={() => {
                  if (!activeChallenge) return;
                  const all = getAllChallenges();
                  const idx = all.findIndex((c) => c.id === activeChallenge.id);
                  if (idx >= 0 && idx < all.length - 1) {
                    handleSelectChallenge(all[idx + 1]);
                  }
                }}
                onExitChallenge={handleExitChallenge}
              />
            </Suspense>
          </ChunkErrorBoundary>
        </div>
        {showPlayHub && (
          <Suspense fallback={null}>
            <ChallengeHubModal
              initialPackId={activeChallenge?.packId}
              onSelectChallenge={handleSelectChallenge}
              onOpenGuidedTutorials={() => {
                setShowPlayHub(false);
                setShowTutorials(true);
              }}
              onClose={() => setShowPlayHub(false)}
            />
          </Suspense>
        )}
        {FEATURE_FLAGS.feature_tutorials && activeTutorial && (
          <Suspense fallback={null}>
            <TutorialController
              tutorial={activeTutorial}
              workspace={mainWorkspace}
              isToolboxCollapsed={isToolboxCollapsed}
              isCodePanelOpen={!isCollapsed}
              onClose={() => setActiveTutorial(null)}
              onExploreMore={() => setShowTutorials(true)}
            />
          </Suspense>
        )}
        {FEATURE_FLAGS.feature_tutorials && showTutorials && !activeTutorial && (
          <Suspense fallback={null}>
            <TutorialsList
              tutorials={getTutorialsForLanguage(currentLanguage)}
              onSelectTutorial={handleSelectTutorial}
              onClose={() => setShowTutorials(false)}
              currentLanguage={currentLanguage}
            />
          </Suspense>
        )}
        {showTemplatesModal && (
          <Suspense fallback={null}>
            <TemplatesList
              onSelectTemplate={handleLoadTemplate}
              onClose={() => setShowTemplatesModal(false)}
              currentLanguage={currentLanguage}
            />
          </Suspense>
        )}
        <ConfirmDialog
          isOpen={showClearConfirm || Boolean(pendingConfirm)}
          title={pendingConfirm?.title || 'Start a Fresh Workspace?'}
          message={
            pendingConfirm?.message ||
            'Your current blocks on the canvas will be cleared. You can export XML first if you want to keep this version.'
          }
          confirmLabel={pendingConfirm?.confirmLabel || 'Clear Workspace'}
          cancelLabel="Keep Blocks"
          variant={pendingConfirm?.variant || 'danger'}
          onConfirm={() => {
            if (pendingConfirm?.onConfirm) {
              pendingConfirm.onConfirm();
            } else {
              confirmClearWorkspace();
            }
          }}
          onCancel={() => {
            setShowClearConfirm(false);
            setPendingConfirm(null);
          }}
        />
        <ShortcutsModal
          isOpen={showShortcutsModal}
          onClose={() => setShowShortcutsModal(false)}
        />
        {showCommandPalette && (
          <Suspense fallback={null}>
            <CommandPaletteModal
              isOpen={showCommandPalette}
              onClose={() => setShowCommandPalette(false)}
              currentLanguage={currentLanguage}
              isChallengeActive={Boolean(activeChallenge)}
              onExecuteItem={handleExecutePaletteItem}
            />
          </Suspense>
        )}
        {showProjectLibrary && (
          <Suspense fallback={null}>
            <ProjectLibraryModal
              isOpen={showProjectLibrary}
              onClose={() => setShowProjectLibrary(false)}
              currentLanguage={currentLanguage}
              onGetWorkspaceXml={getCurrentWorkspaceXmlText}
              onLoadProjectData={handleLoadProjectSnapshot}
              onImportXmlFile={() => document.getElementById('load-input')?.click()}
              onExportXmlFile={saveWorkspaceXML}
              onToast={showToast}
            />
          </Suspense>
        )}
        <ToastNotification
          visible={toast.visible}
          message={toast.message}
          type={toast.type || 'info'}
          onClose={() => setToast({ visible: false, message: '', type: 'info' })}
        />
      </main>

      <p className="sr-only" aria-live="polite">
        {toast.visible
          ? toast.message
          : activeChallenge
          ? `Active mission ${activeChallenge.title}`
          : `${currentLanguage} workspace with ${blockCount} blocks at ${Math.round((canvasMeta.scale || 0.85) * 100)} percent zoom.`}
      </p>

      <WorkspaceTransitionLoader
        isVisible={transitionState.isVisible}
        targetLanguage={transitionState.targetLanguage}
        customMessage={transitionState.customMessage}
      />
    </MotionConfig>
  );
}
