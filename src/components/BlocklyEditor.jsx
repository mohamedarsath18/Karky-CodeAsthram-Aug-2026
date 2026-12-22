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

// Custom Theme & Icon Injector
import { getGlassHorizonTheme } from '../themes/glassHorizonTheme.js';
import { injectCategoryIcons } from "../utils/toolboxIconInjector.js";
import { installBlocklyModernDialogs } from "../utils/blocklyDialog.js";
import iconMap from "../assets/iconMap.js";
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

function BlocklyEditor({
  toolboxConfig,
  onCodeChange,
  onWorkspaceCreated,
  onWorkspaceStats,
  onCanvasMetaChange,
  onSelectBlock,
  onFlyoutChange,
  isToolboxCollapsed = false,
  isCodePanelOpen = false,
  isChallengeActive = false,
}) {
  const blocklyDiv = useRef(null);
  const workspaceRef = useRef(null);
  const prevConfigRef = useRef(null);
  const lastMetaRef = useRef({ scale: 0.85, canUndo: false, canRedo: false });
  const lastFlyoutVisibleRef = useRef(false);
  const isToolboxCollapsedRef = useRef(isToolboxCollapsed);
  const isCodePanelOpenRef = useRef(isCodePanelOpen);
  const isChallengeActiveRef = useRef(isChallengeActive);
  const prevCollapsedRef = useRef(isToolboxCollapsed);
  const prevPanelOpenRef = useRef(isCodePanelOpen);
  const onCodeChangeRef = useRef(onCodeChange);
  const onWorkspaceStatsRef = useRef(onWorkspaceStats);
  const onCanvasMetaRef = useRef(onCanvasMetaChange);
  const onSelectBlockRef = useRef(onSelectBlock);
  const onFlyoutChangeRef = useRef(onFlyoutChange);
  isToolboxCollapsedRef.current = isToolboxCollapsed;
  isCodePanelOpenRef.current = isCodePanelOpen;
  isChallengeActiveRef.current = isChallengeActive;
  onCodeChangeRef.current = onCodeChange;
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
      renderer: "geras",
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
      const panelEl = blocklyDiv.current?.parentElement?.querySelector?.('.code-panel:not(.collapsed)');
      const measuredPanelWidth = panelEl?.offsetWidth || 0;
      return {
        containerWidth: containerRect?.width,
        containerHeight: containerRect?.height,
        isCodePanelOpen: isCodePanelOpenRef.current,
        isToolboxCollapsed: isToolboxCollapsedRef.current,
        codePanelWidth: measuredPanelWidth > 0 ? measuredPanelWidth : undefined,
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

    let panelResizeObserver = null;
    if (typeof ResizeObserver === 'function') {
      const panelEl = blocklyDiv.current?.parentElement?.querySelector?.('.code-panel');
      if (panelEl) {
        panelResizeObserver = new ResizeObserver(() => {
          workspace.resize?.();
        });
        panelResizeObserver.observe(panelEl);
      }
    }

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

    // --- Real-time debounced code generation ---
    let codeTimer = null;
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
      codeTimer = setTimeout(() => {
        try {
          const lang = window._currentLanguage || 'python';
          let generator = globalThis.Python;
          if (lang === 'java' && globalThis.Java) {
            generator = globalThis.Java;
          } else if (lang === 'javascript' && globalThis.JavaScript) {
            generator = globalThis.JavaScript;
          }
          const generated = generator ? generator.workspaceToCode(workspace) : '';
          onCodeChangeRef.current?.(generated);
          const blocks = workspace.getAllBlocks(false);
          let xmlText = '';
          try {
            if (blocks.length > 0) {
              const xmlDom = Blockly.Xml.workspaceToDom(workspace);
              xmlText = Blockly.Xml.domToText(xmlDom);
            }
          } catch {
            xmlText = '';
          }
          onWorkspaceStatsRef.current?.({ blockCount: blocks.length, xmlText });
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
      clearTimeout(setupRetryTimer);
      if (iconRafId !== null) cancelAnimationFrame(iconRafId);
      if (parallaxRafId !== null) cancelAnimationFrame(parallaxRafId);
      iconObserver?.disconnect();
      panelResizeObserver?.disconnect();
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

  return <div ref={blocklyDiv} className="blockly-editor-surface" />;
}

export default React.memo(BlocklyEditor);
