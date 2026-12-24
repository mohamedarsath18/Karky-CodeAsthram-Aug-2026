// src/components/BlocklyEditor.jsx
import React, { useEffect, useRef } from "react";
import * as Blockly from "blockly/core";
import "blockly/blocks";
import "../generators/python.js";
import * as En from "blockly/msg/en";

// Compatibility shims for Blockly v12/v13 removed Workspace variable methods
try {
  const wsProto = Blockly?.Workspace?.prototype;
  if (wsProto && wsProto.getVariableMap) {
    if (!wsProto.getVariable) {
      wsProto.getVariable = function (name, type) {
        return this.getVariableMap().getVariable(name, type);
      };
    }
    if (!wsProto.getVariableById) {
      wsProto.getVariableById = function (id) {
        return this.getVariableMap().getVariableById(id);
      };
    }
    if (!wsProto.getAllVariables) {
      wsProto.getAllVariables = function () {
        return this.getVariableMap().getAllVariables();
      };
    }
  }
} catch (e) {
  console.debug('Unable to install Blockly Workspace variable shims:', e?.message || e);
}

Blockly.setLocale(En);
installBlocklyModernDialogs(Blockly);
installBlockColorHarmonizer(Blockly);
if (Blockly.FlyoutButton) {
  try {
    Blockly.FlyoutButton.MARGIN_X = 14;
    Blockly.FlyoutButton.MARGIN_Y = 8;
  } catch {
    // Immutable property in some builds
  }
}

function installCreateVariableCallback(workspace) {
  if (!workspace || typeof workspace.registerButtonCallback !== 'function') return;
  const registerButton = (ws) => {
    ws.registerButtonCallback('CREATE_VARIABLE', (button) => {
      const targetWs = button?.getTargetWorkspace?.() || ws;
      Blockly.Variables.createVariableButtonHandler(targetWs, (createdName) => {
        if (!createdName) return;
        requestAnimationFrame(() => {
          const toolbox = targetWs.getToolbox?.();
          const items = toolbox?.getToolboxItems?.() || [];
          const varsItem = items.find(
            (item) =>
              item?.toolboxItemDef_?.custom === 'VARIABLE' ||
              String(item?.getName?.() || '').toLowerCase() === 'variables'
          );
          if (varsItem && toolbox?.setSelectedItem) {
            toolbox.setSelectedItem(varsItem);
          } else {
            toolbox?.selectItemByPosition?.(1);
          }
          const fly = targetWs.getFlyout?.();
          fly?.reflow?.();
          fly?.position?.();
        });
      });
    });
  };

  registerButton(workspace);
  if (typeof workspace.registerToolboxCategoryCallback === 'function') {
    const defaultVarFlyout = Blockly.Variables?.flyoutCategory;
    workspace.registerToolboxCategoryCallback('VARIABLE', (ws) => {
      const items = typeof defaultVarFlyout === 'function' ? defaultVarFlyout(ws) : [];
      registerButton(ws);
      return items;
    });
  }
}

// Custom Theme, Lean Renderer & Icon Injector
import { ASTHRAM_RENDERER_NAME } from '../themes/asthramRenderer.js';
import { getGlassHorizonTheme } from '../themes/glassHorizonTheme.js';
import { installBlockColorHarmonizer } from '../themes/blockColorHarmonizer.js';
import { injectCategoryIcons } from "../utils/toolboxIconInjector.js";
import { installBlocklyModernDialogs } from "../utils/blocklyDialog.js";
import iconMap from "../assets/iconMap.js";
import {
  generateAllLanguages,
  syncWorkspaceCompatibilityWarnings,
} from '../utils/polyglotRegistry.js';
import {
  computeCornerControlsLayout,
  computeFlyoutBounds,
  frameWorkspaceSafely,
  hasCanvasMetaChanged,
  nudgeBlockIntoSafeZone,
  shiftBlocksClearOfObstructions,
} from '../utils/canvasControls.js';

// Plugins
import { WorkspaceSearch } from "@blockly/plugin-workspace-search";
import { Backpack } from "@blockly/workspace-backpack";
import '@blockly/toolbox-search';
import '../plugins/custom-toolbox/CustomCollapsibleCategory.js';

const BLOCK_SEARCH_SYNONYMS = [
  [/math_arithmetic|js_math_arithmetic|essentials_num_arithmetic/i, 'add plus subtract minus multiply times divide slash arithmetic'],
  [/controls_for|controls_repeat|controls_while|js_for|js_while|java_for|java_do_while/i, 'loop repeat iterate forever while until count'],
  [/text_print|js_console_log|java_print|java_printf|essentials_print/i, 'say show display output log print echo write'],
  [/essentials_safe_input|essentials_input|java_scanner|text_prompt/i, 'ask prompt input read keyboard user'],
  [/text_concat|text_join/i, 'join merge combine string concat text'],
  [/math_random/i, 'random dice chance roll'],
  [/controls_if|if_block|js_if|java_if/i, 'condition branch decision check'],
  [/lists_create|java_array|js_array|essentials_list/i, 'list array collection items group'],
  [/variables_|js_var|java_var|essentials_var/i, 'variable store value let const set get'],
];

function installStudentSynonymSearch(ws) {
  try {
    const toolbox = ws.getToolbox?.();
    const items = toolbox?.getToolboxItems?.() || [];
    for (const item of items) {
      const searcher = item?.blockSearcher;
      if (searcher && typeof searcher.indexBlocks === 'function' && !searcher.__asthramPatched) {
        const origIndex = searcher.indexBlocks.bind(searcher);
        searcher.indexBlocks = function (blockItems) {
          origIndex(blockItems);
          (blockItems || []).forEach((b) => {
            const type = b?.type || '';
            for (const [rx, extra] of BLOCK_SEARCH_SYNONYMS) {
              if (rx.test(type)) {
                this.indexBlockText?.(extra, b);
              }
            }
          });
        };
        searcher.__asthramPatched = true;
      }
    }
  } catch {
    // Ignore synonym patch if toolbox uses custom category without blockSearcher
  }
}

function BlocklyEditor({
  toolboxConfig,
  onCodeChange,
  onAllCodesChange,
  onWorkspaceCreated,
  onWorkspaceStats,
  onCanvasMetaChange,
  onSelectBlock,
  onFlyoutChange,
  isToolboxCollapsed = false,
  isCodePanelOpen = false,
  compareMode = false,
  isChallengeActive = false,
}) {
  const blocklyDiv = useRef(null);
  const workspaceRef = useRef(null);
  const prevConfigRef = useRef(null);
  const lastMetaRef = useRef({ scale: 0.85, canUndo: false, canRedo: false });
  const lastFlyoutVisibleRef = useRef(false);
  const isToolboxCollapsedRef = useRef(isToolboxCollapsed);
  const isCodePanelOpenRef = useRef(isCodePanelOpen);
  const compareModeRef = useRef(compareMode);
  const isChallengeActiveRef = useRef(isChallengeActive);
  const prevCollapsedRef = useRef(isToolboxCollapsed);
  const prevPanelOpenRef = useRef(isCodePanelOpen);
  const onCodeChangeRef = useRef(onCodeChange);
  const onAllCodesChangeRef = useRef(onAllCodesChange);
  const onWorkspaceStatsRef = useRef(onWorkspaceStats);
  const onCanvasMetaRef = useRef(onCanvasMetaChange);
  const onSelectBlockRef = useRef(onSelectBlock);
  const onFlyoutChangeRef = useRef(onFlyoutChange);
  isToolboxCollapsedRef.current = isToolboxCollapsed;
  isCodePanelOpenRef.current = isCodePanelOpen;
  compareModeRef.current = compareMode;
  isChallengeActiveRef.current = isChallengeActive;
  onCodeChangeRef.current = onCodeChange;
  onAllCodesChangeRef.current = onAllCodesChange;
  onWorkspaceStatsRef.current = onWorkspaceStats;
  onCanvasMetaRef.current = onCanvasMetaChange;
  onSelectBlockRef.current = onSelectBlock;
  onFlyoutChangeRef.current = onFlyoutChange;

  useEffect(() => {
    if (Blockly.Scrollbar) {
      Blockly.Scrollbar.scrollbarThickness = 6;
    }

    const initialTheme = getGlassHorizonTheme();
    const isDark = (document.documentElement.getAttribute('data-theme') || 'light') === 'dark';
    const workspace = Blockly.inject(blocklyDiv.current, {
      toolbox: toolboxConfig,
      trashcan: true,
      scrollbars: true,
      renderer: ASTHRAM_RENDERER_NAME,
      theme: initialTheme,
      grid: {
        spacing: 24,
        length: 2,
        colour: isDark ? 'rgba(226, 232, 240, 0.14)' : 'rgba(51, 65, 85, 0.08)',
        snap: true,
      },
      move: {
        scrollbars: {
          horizontal: true,
          vertical: true,
        },
        drag: true,
        wheel: false,
      },
      zoom: {
        controls: false,
        wheel: true,
        pinch: true,
        startScale: 0.85,
        maxScale: 3,
        minScale: 0.3,
        scaleSpeed: 1.15,
      },
      media: '/media/',
    });
    workspaceRef.current = workspace;
    prevConfigRef.current = toolboxConfig;
    installCreateVariableCallback(workspace);

    onWorkspaceCreated?.(workspace);

    // Keep flyout block readability & "Create variable..." button consistent across any workspace zoom
    const flyout = workspace.getFlyout?.();
    if (flyout && typeof flyout.positionAt_ === 'function') {
      flyout.MARGIN = 16;
      flyout.getFlyoutScale = () => 0.86;
      const origGetX = typeof flyout.getX === 'function' ? flyout.getX.bind(flyout) : null;
      if (origGetX) {
        flyout.getX = function () {
          return computeFlyoutBounds({
            origX: origGetX(),
            isToolboxCollapsed: isToolboxCollapsedRef.current || isChallengeActiveRef.current,
          }).x;
        };
      }
      flyout.getY = function () {
        return computeFlyoutBounds().y;
      };
      flyout.position = function () {
        if (!this.isVisible?.() || !this.targetWorkspace?.isVisible?.()) return;
        const viewMetrics = this.targetWorkspace.getMetricsManager().getViewMetrics();
        const bounds = computeFlyoutBounds({
          origX: origGetX ? origGetX() : 224,
          viewHeight: viewMetrics.height,
          isToolboxCollapsed: isToolboxCollapsedRef.current || isChallengeActiveRef.current,
          viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1280,
        });
        this.height_ = bounds.height;
        const corner = this.CORNER_RADIUS || 8;
        const width = Math.max(168, this.getWidth());
        const edgeWidth = Math.max(40, width - corner);
        this.setBackgroundPath?.(edgeWidth, Math.max(0, bounds.height - 2 * corner));
        this.positionAt_(width, bounds.height, bounds.x, bounds.y);
      };
    }

    const workspaceSearch = new WorkspaceSearch(workspace);
    workspaceSearch.init();
    workspaceSearch.setVisible(false);
    window._blocklySearch = workspaceSearch;

    const trashcan = workspace.trashcan;
    const readCornerOptions = () => {
      const containerRect = blocklyDiv.current?.getBoundingClientRect?.();
      return {
        containerWidth: containerRect?.width,
        containerHeight: containerRect?.height,
      };
    };

    if (trashcan && typeof trashcan.position === 'function') {
      const origTrashPos = trashcan.position.bind(trashcan);
      trashcan.position = function (metrics, savedPositions) {
        origTrashPos(metrics, savedPositions);
        try {
          if (!this.initialized || !metrics?.viewMetrics || !this.svgGroup) return;
          const { trash } = computeCornerControlsLayout(metrics, readCornerOptions());
          this.left = trash.left;
          this.top = trash.top;
          this.svgGroup.setAttribute('transform', `translate(${trash.left}, ${trash.top})`);
          this.flyout?.position?.();
        } catch {
          // Ignore trashcan position fallback issues
        }
      };
    }

    const backpack = new Backpack(workspace);
    const origBackpackPos = backpack.position.bind(backpack);
    backpack.position = function (metrics, savedPositions) {
      origBackpackPos(metrics, savedPositions);
      try {
        if (!metrics?.viewMetrics || !this.svgGroup_) return;
        const { backpack: bp } = computeCornerControlsLayout(metrics, readCornerOptions());
        this.left_ = bp.left;
        this.top_ = bp.top;
        this.svgGroup_.setAttribute('transform', `translate(${bp.left}, ${bp.top})`);
        if (this.flyout_?.isVisible?.()) {
          this.flyout_.position();
        }
      } catch {
        // Ignore backpack position fallback issues
      }
    };
    backpack.init();
    installStudentSynonymSearch(workspace);

    // --- Scoped, rAF-batched Toolbox Icon Injection ---
    let iconObserver = null;
    let iconRafId = null;

    const scheduleIconInjection = () => {
      if (iconRafId !== null) return;
      iconRafId = requestAnimationFrame(() => {
        iconRafId = null;
        const toolboxDiv = blocklyDiv.current?.querySelector('.blocklyToolbox, .blocklyToolboxDiv');
        if (toolboxDiv) {
          injectCategoryIcons(iconMap, toolboxDiv);
        }
      });
    };

    const setupToolboxObserver = () => {
      const toolboxDiv = blocklyDiv.current?.querySelector('.blocklyToolbox, .blocklyToolboxDiv');
      if (!toolboxDiv) return false;
      injectCategoryIcons(iconMap, toolboxDiv);
      if (!iconObserver) {
        iconObserver = new MutationObserver(scheduleIconInjection);
        iconObserver.observe(toolboxDiv, { childList: true, subtree: true });
      }
      return true;
    };

    let setupRetryTimer = null;
    if (!setupToolboxObserver()) {
      setupRetryTimer = setTimeout(setupToolboxObserver, 100);
    }

    const emitCanvasMeta = () => {
      const nextMeta = {
        scale: workspace.scale || 0.85,
        canUndo: typeof workspace.getUndoStack === 'function' ? workspace.getUndoStack().length > 0 : false,
        canRedo: typeof workspace.getRedoStack === 'function' ? workspace.getRedoStack().length > 0 : false,
      };
      if (hasCanvasMetaChanged(lastMetaRef.current, nextMeta)) {
        lastMetaRef.current = nextMeta;
        onCanvasMetaRef.current?.(nextMeta);
      }
    };

    let parallaxRafId = null;
    const handleWorkspaceActivity = (event) => {
      if (event?.type === Blockly.Events.VIEWPORT_CHANGE) {
        if (parallaxRafId === null) {
          parallaxRafId = requestAnimationFrame(() => {
            parallaxRafId = null;
            const containerEl = blocklyDiv.current?.parentElement;
            if (containerEl) {
              const viewX = Number(workspace.scrollX ?? 0);
              const viewY = Number(workspace.scrollY ?? 0);
              const px = Math.max(-12, Math.min(12, -(viewX * 0.025)));
              const py = Math.max(-12, Math.min(12, -(viewY * 0.025)));
              containerEl.style.setProperty('--studio-px', `${px.toFixed(1)}px`);
              containerEl.style.setProperty('--studio-py', `${py.toFixed(1)}px`);
            }
          });
        }
        emitCanvasMeta();
        return;
      }

      if (event?.type === Blockly.Events.BLOCK_DRAG) {
        const containerEl = blocklyDiv.current?.parentElement;
        if (containerEl) {
          containerEl.classList.toggle('is-dragging-blocks', Boolean(event.isStart));
        }
        if (!event.isStart && event.blockId) {
          const dropped = workspace.getBlockById(event.blockId);
          if (dropped) {
            requestAnimationFrame(() => {
              nudgeBlockIntoSafeZone(workspace, dropped, {
                isToolboxCollapsed: isToolboxCollapsedRef.current,
                isCodePanelOpen: isCodePanelOpenRef.current,
                isChallengeActive: isChallengeActiveRef.current,
              });
            });
          }
        }
        return;
      }

      if (event?.type === Blockly.Events.SELECTED) {
        const selected = event.newElementId ? workspace.getBlockById(event.newElementId) : null;
        onSelectBlockRef.current?.(selected);
        return;
      }

      if (event?.type === Blockly.Events.CLICK || event?.type === Blockly.Events.TOOLBOX_ITEM_SELECT) {
        const visibleNow = Boolean(workspace.getFlyout?.()?.isVisible?.());
        if (lastFlyoutVisibleRef.current !== visibleNow) {
          lastFlyoutVisibleRef.current = visibleNow;
          onFlyoutChangeRef.current?.(visibleNow);
        }
        return;
      }

      const visibleNow = Boolean(workspace.getFlyout?.()?.isVisible?.());
      if (lastFlyoutVisibleRef.current !== visibleNow) {
        lastFlyoutVisibleRef.current = visibleNow;
        onFlyoutChangeRef.current?.(visibleNow);
      }

      emitCanvasMeta();
    };
    workspace.addChangeListener(handleWorkspaceActivity);
    emitCanvasMeta();

    // --- Real-time debounced code generation & idle multi-target compilation ---
    let codeTimer = null;
    let idleAllTimer = null;
    let xmlTimer = null;
    let lastEmittedBlockCount = -1;

    const flushAllCodes = () => {
      try {
        const lang = window._currentLanguage || 'python';
        syncWorkspaceCompatibilityWarnings(workspace, lang);
        const { codes, compatibility } = generateAllLanguages(workspace);
        onCodeChangeRef.current?.(codes[lang] || '');
        onAllCodesChangeRef.current?.({ codes, compatibility });
      } catch (err) {
        console.error('Multi-target code generation error:', err);
      }
    };

    const flushXmlStats = () => {
      try {
        const blocks = workspace.getAllBlocks(false);
        let xmlText = '';
        if (blocks.length > 0) {
          const xmlDom = Blockly.Xml.workspaceToDom(workspace);
          xmlText = Blockly.Xml.domToText(xmlDom);
        }
        lastEmittedBlockCount = blocks.length;
        onWorkspaceStatsRef.current?.({ blockCount: blocks.length, xmlText });
      } catch {
        // Ignore transient XML serialization errors mid-drag
      }
    };

    const generateCode = (event) => {
      if (
        event &&
        (event.type === Blockly.Events.VIEWPORT_CHANGE ||
          event.type === Blockly.Events.SELECTED ||
          event.type === Blockly.Events.BLOCK_DRAG ||
          event.isStart)
      ) {
        return;
      }
      clearTimeout(codeTimer);
      clearTimeout(idleAllTimer);
      clearTimeout(xmlTimer);

      codeTimer = setTimeout(() => {
        try {
          const lang = window._currentLanguage || 'python';
          syncWorkspaceCompatibilityWarnings(workspace, lang);

          const blocks = workspace.getAllBlocks(false);
          if (isCodePanelOpenRef.current && compareModeRef.current) {
            flushAllCodes();
          } else {
            const activeGen =
              lang === 'java'
                ? globalThis.Java
                : lang === 'javascript'
                ? globalThis.JavaScript
                : globalThis.Python;
            const activeSrc = activeGen?.workspaceToCode ? activeGen.workspaceToCode(workspace) : '';
            onCodeChangeRef.current?.(activeSrc);

            idleAllTimer = setTimeout(flushAllCodes, isCodePanelOpenRef.current ? 80 : 180);
          }

          if (blocks.length !== lastEmittedBlockCount) {
            flushXmlStats();
          } else {
            xmlTimer = setTimeout(flushXmlStats, 220);
          }
        } catch (err) {
          console.error("Code generation error:", err);
        }
      }, 50);
    };
    workspace.addChangeListener(generateCode);
    generateCode();

    // --- Layout & Theme ---
    const onResize = () => Blockly.svgResize(workspace);
    window.addEventListener("resize", onResize);
    onResize();

    const onThemeChange = () => {
      workspace.setTheme(getGlassHorizonTheme());
      const nowDark = (document.documentElement.getAttribute('data-theme') || 'light') === 'dark';
      const gridColor = nowDark ? 'rgba(226, 232, 240, 0.14)' : 'rgba(51, 65, 85, 0.08)';
      blocklyDiv.current
        ?.querySelectorAll('pattern[id*="blocklyGridPattern"] line')
        .forEach((line) => line.setAttribute('stroke', gridColor));
      requestAnimationFrame(() => {
        const toolboxDiv = blocklyDiv.current?.querySelector('.blocklyToolbox, .blocklyToolboxDiv');
        if (toolboxDiv) injectCategoryIcons(iconMap, toolboxDiv);
      });
    };
    window.addEventListener('python-pop-theme-change', onThemeChange);

    return () => {
      clearTimeout(codeTimer);
      clearTimeout(idleAllTimer);
      clearTimeout(xmlTimer);
      clearTimeout(setupRetryTimer);
      if (iconRafId !== null) cancelAnimationFrame(iconRafId);
      if (parallaxRafId !== null) cancelAnimationFrame(parallaxRafId);
      iconObserver?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener('python-pop-theme-change', onThemeChange);
      workspaceSearch?.dispose?.();
      backpack?.dispose?.();
      workspace.removeChangeListener(handleWorkspaceActivity);
      workspace.removeChangeListener(generateCode);
      workspace.dispose();
      workspaceRef.current = null;
    };
  }, []);

  // Update toolbox dynamically cleanly & pin direct flyout in Play Challenge mode
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws || !toolboxConfig) return undefined;
    let cancelled = false;
    let raf1 = null;
    let raf2 = null;

    const configChanged = prevConfigRef.current !== toolboxConfig;
    if (configChanged) {
      prevConfigRef.current = toolboxConfig;
      try {
        ws.updateToolbox(toolboxConfig);
        installCreateVariableCallback(ws);
        installStudentSynonymSearch(ws);
      } catch (err) {
        console.error("Error updating Blockly toolbox:", err);
      }
    }

    const flyout = ws.getFlyout?.();
    const toolbox = ws.getToolbox?.();
    if (isChallengeActive) {
      flyout?.setAutoClose?.(false);
      raf1 = requestAnimationFrame(() => {
        if (cancelled) return;
        Blockly.svgResize?.(ws);
        toolbox?.selectItemByPosition?.(0);
        flyout?.reflow?.();
        flyout?.position?.();
        raf2 = requestAnimationFrame(() => {
          if (cancelled) return;
          Blockly.svgResize?.(ws);
          if (ws.getAllBlocks?.(false)?.length > 0) {
            frameWorkspaceSafely(ws, {
              isChallengeActive: true,
              isToolboxCollapsed: isToolboxCollapsedRef.current,
              isCodePanelOpen: isCodePanelOpenRef.current,
            });
          } else {
            ws.setScale?.(0.85);
            ws.scroll?.(0, 0);
          }
          flyout?.reflow?.();
          flyout?.position?.();
          flyout?.scrollToStart?.();
        });
        const toolboxDiv = blocklyDiv.current?.querySelector('.blocklyToolbox, .blocklyToolboxDiv');
        if (toolboxDiv) injectCategoryIcons(iconMap, toolboxDiv);
      });
    } else {
      flyout?.setAutoClose?.(true);
      if (configChanged) {
        toolbox?.clearSelection?.();
        raf1 = requestAnimationFrame(() => {
          if (cancelled) return;
          Blockly.svgResize?.(ws);
          const toolboxDiv = blocklyDiv.current?.querySelector('.blocklyToolbox, .blocklyToolboxDiv');
          if (toolboxDiv) injectCategoryIcons(iconMap, toolboxDiv);
        });
      }
    }

    return () => {
      cancelled = true;
      if (raf1 !== null) cancelAnimationFrame(raf1);
      if (raf2 !== null) cancelAnimationFrame(raf2);
    };
  }, [toolboxConfig, isChallengeActive]);

  // Reflow workspace metrics cleanly when Toolbox sidebar collapses/expands or CodePanel opens/closes
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return undefined;
    const prevCollapsed = prevCollapsedRef.current;
    const prevPanelOpen = prevPanelOpenRef.current;
    prevCollapsedRef.current = isToolboxCollapsed;
    prevPanelOpenRef.current = isCodePanelOpen;

    if (prevCollapsed === isToolboxCollapsed && prevPanelOpen === isCodePanelOpen) {
      return undefined;
    }

    const raf = requestAnimationFrame(() => {
      const hadScrolledX = Number(ws.scrollX) || 0;
      const hadScrolledY = Number(ws.scrollY) || 0;
      Blockly.svgResize?.(ws);
      ws.resizeContents?.();

      if (prevCollapsed !== isToolboxCollapsed && !isChallengeActiveRef.current) {
        if (isToolboxCollapsed) {
          // Toolbox collapsed: compensate absLeft -> 0 drop so blocks stay visually anchored while freeing the whole left canvas
          if ((ws.getAllBlocks?.(false)?.length || 0) > 0) {
            ws.scroll?.(Math.round(hadScrolledX + 224), Math.round(hadScrolledY));
          }
        } else {
          // Toolbox re-opened: slide any blocks sitting in the sidebar zone out into clear workspace
          shiftBlocksClearOfObstructions(ws, {
            isToolboxCollapsed: false,
            isCodePanelOpen: isCodePanelOpenRef.current,
            isChallengeActive: false,
          });
        }
      } else if (prevPanelOpen !== isCodePanelOpen && isCodePanelOpen) {
        shiftBlocksClearOfObstructions(ws, {
          isToolboxCollapsed: isToolboxCollapsedRef.current,
          isCodePanelOpen: true,
          isChallengeActive: isChallengeActiveRef.current,
        });
      }
      const flyout = ws.getFlyout?.();
      flyout?.position?.();
    });
    return () => cancelAnimationFrame(raf);
  }, [isToolboxCollapsed, isCodePanelOpen]);

  // Immediately flush multi-target code when CodePanel opens or Compare-3 mode activates
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws || (!isCodePanelOpen && !compareMode)) return;
    try {
      const lang = window._currentLanguage || 'python';
      syncWorkspaceCompatibilityWarnings(ws, lang);
      const { codes, compatibility } = generateAllLanguages(ws);
      onCodeChangeRef.current?.(codes[lang] || '');
      onAllCodesChangeRef.current?.({ codes, compatibility });
    } catch (err) {
      console.error('Multi-target sync error:', err);
    }
  }, [isCodePanelOpen, compareMode]);

  return <div ref={blocklyDiv} className="blockly-editor-surface" />;
}

export default React.memo(BlocklyEditor);
