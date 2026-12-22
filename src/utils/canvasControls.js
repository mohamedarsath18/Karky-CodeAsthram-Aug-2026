/**
 * Helpers for custom studio canvas zoom, safe framing, cascade insertion,
 * post-drag boundary guards, and 2D masonry auto-arrangement.
 */

import * as Blockly from 'blockly/core';

export const ZOOM_MIN = 0.3;
export const ZOOM_MAX = 3;
export const ZOOM_STEP = 1.2;

export function clampZoomScale(scale) {
  const num = Number(scale);
  if (!Number.isFinite(num) || num <= 0) return 1;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number(num.toFixed(3))));
}

export function formatZoomPercent(scale) {
  return `${Math.round(clampZoomScale(scale) * 100)}%`;
}

export function hasCanvasMetaChanged(prev, next) {
  if (!prev || !next) return true;
  return (
    Math.round((prev.scale || 0) * 1000) !== Math.round((next.scale || 0) * 1000) ||
    Boolean(prev.canUndo) !== Boolean(next.canUndo) ||
    Boolean(prev.canRedo) !== Boolean(next.canRedo)
  );
}

export function computeNextInsertPosition(insertIndex = 0) {
  const step = Math.max(0, Number(insertIndex) || 0) % 6;
  return {
    dx: step * 28,
    dy: step * 28,
  };
}

export function getSafeCanvasRect({
  containerWidth = 1280,
  containerHeight = 800,
  isToolboxCollapsed = false,
  isCodePanelOpen = false,
  codePanelWidth = 488,
  isChallengeActive = false,
  flyoutWidth = 0,
} = {}) {
  const isCompact = containerWidth <= 768;
  let left = isToolboxCollapsed || isCompact ? 28 : 264;
  if (isChallengeActive && !isCompact) {
    const activeFlyoutW = Math.max(180, Number(flyoutWidth) || 210);
    left = Math.max(248, Math.round(16 + activeFlyoutW + 40));
  }
  const top = isCompact ? 112 : 90;
  const right = containerWidth - (isCodePanelOpen && !isCompact ? codePanelWidth + 36 : 32);
  const bottom = containerHeight - (isCompact ? 90 : 88);
  return {
    left,
    top,
    right,
    bottom,
    width: Math.max(220, right - left),
    height: Math.max(180, bottom - top),
  };
}

/**
 * Computes `{ scale, scrollX, scrollY }` so a workspace bounding box sits cleanly inside
 * the unobstructed canvas viewport.
 */
export function computeSafeFramePlacement({
  bounds,
  containerWidth = 1280,
  containerHeight = 800,
  absLeft = 224,
  absTop = 0,
  isToolboxCollapsed = false,
  isCodePanelOpen = false,
  codePanelWidth = 488,
  isChallengeActive = false,
  flyoutWidth = 0,
  minScale = 0.52,
  maxScale = 0.9,
}) {
  const safe = getSafeCanvasRect({
    containerWidth,
    containerHeight,
    isToolboxCollapsed,
    isCodePanelOpen,
    codePanelWidth,
    isChallengeActive,
    flyoutWidth,
  });

  const contentW = Math.max(1, (bounds?.right ?? 200) - (bounds?.left ?? 0));
  const contentH = Math.max(1, (bounds?.bottom ?? 200) - (bounds?.top ?? 0));

  const fitScale = Math.min(safe.width / contentW, safe.height / contentH);
  const scale = clampZoomScale(Math.max(minScale, Math.min(maxScale, fitScale)));

  const scaledW = contentW * scale;
  const scaledH = contentH * scale;
  const extraX = Math.max(0, (safe.width - scaledW) / 2);
  const extraY = Math.max(0, Math.min(48, (safe.height - scaledH) / 3));

  const targetScreenLeft = safe.left + (isChallengeActive ? Math.min(56, extraX) : Math.min(28, extraX));
  const targetScreenTop = safe.top + extraY;

  const scrollX = targetScreenLeft - absLeft - (bounds?.left ?? 0) * scale;
  const scrollY = targetScreenTop - absTop - (bounds?.top ?? 0) * scale;

  return {
    scale,
    scrollX: Math.round(scrollX),
    scrollY: Math.round(scrollY),
  };
}

function readViewportMetrics(workspace, options = {}) {
  const svg = workspace?.getParentSvg?.();
  const rect = svg?.getBoundingClientRect?.();
  const metrics = workspace?.getMetricsManager?.()?.getAbsoluteMetrics?.();
  const absLeft = Number.isFinite(metrics?.left) ? metrics.left : (options.isChallengeActive ? 0 : 224);
  const absTop = Number.isFinite(metrics?.top) ? metrics.top : 0;
  const flyout = workspace?.getFlyout?.();
  const flyoutVisible = Boolean(flyout?.isVisible?.());
  const flyoutWidth =
    options.flyoutWidth !== undefined
      ? options.flyoutWidth
      : flyoutVisible
      ? Math.max(0, Number(flyout?.getWidth?.() || 0))
      : 0;
  const containerWidth =
    options.containerWidth ||
    rect?.width ||
    (typeof window !== 'undefined' ? window.innerWidth : 1280);
  const containerHeight =
    options.containerHeight ||
    rect?.height ||
    (typeof window !== 'undefined' ? window.innerHeight : 800);
  return { absLeft, absTop, containerWidth, containerHeight, flyoutWidth };
}

export function frameWorkspaceSafely(workspace, options = {}) {
  if (!workspace) return 0.85;
  const blocks = workspace.getAllBlocks?.(false) || [];
  if (blocks.length === 0) {
    workspace.setScale?.(0.85);
    return 0.85;
  }

  try {
    const bounds = workspace.getBlocksBoundingBox?.();
    if (!bounds || (bounds.right === bounds.left && bounds.bottom === bounds.top)) {
      return clampZoomScale(workspace.scale || 0.85);
    }
    const { absLeft, absTop, containerWidth, containerHeight, flyoutWidth } = readViewportMetrics(
      workspace,
      options
    );
    const { scale, scrollX, scrollY } = computeSafeFramePlacement({
      bounds,
      containerWidth,
      containerHeight,
      absLeft,
      absTop,
      flyoutWidth,
      ...options,
    });
    workspace.setScale?.(scale);
    workspace.scroll?.(scrollX, scrollY);
    return scale;
  } catch {
    return clampZoomScale(workspace.scale || 0.85);
  }
}

export function panBlockIntoSafeView(workspace, block, options = {}) {
  if (!workspace || !block || typeof workspace.scroll !== 'function') return;
  try {
    const pos = block.getRelativeToSurfaceXY?.();
    const size = block.getHeightWidth?.();
    if (!pos || !size) return;

    const scale = clampZoomScale(workspace.scale || 0.85);
    const { absLeft, absTop, containerWidth, containerHeight, flyoutWidth } = readViewportMetrics(
      workspace,
      options
    );
    const safe = getSafeCanvasRect({
      containerWidth,
      containerHeight,
      flyoutWidth,
      ...options,
    });

    const curScrollX = Number(workspace.scrollX) || 0;
    const curScrollY = Number(workspace.scrollY) || 0;

    const blockLeft = absLeft + pos.x * scale + curScrollX;
    const blockTop = absTop + pos.y * scale + curScrollY;
    const blockRight = blockLeft + Math.min(size.width * scale, safe.width);
    const blockBottom = blockTop + Math.min(size.height * scale, safe.height);

    let dx = 0;
    let dy = 0;
    if (blockLeft < safe.left) dx = safe.left - blockLeft;
    else if (blockRight > safe.right) dx = safe.right - blockRight;

    if (blockTop < safe.top) dy = safe.top - blockTop;
    else if (blockBottom > safe.bottom) dy = safe.bottom - blockBottom;

    if (dx !== 0 || dy !== 0) {
      workspace.scroll(Math.round(curScrollX + dx), Math.round(curScrollY + dy));
    }
  } catch {
    // Ignore non-movable or disposed block frames
  }
}

/**
 * Ensures all workspace blocks remain unobstructed when toggling the Toolbox sidebar or
 * opening the right-hand Inspector, panning when room permits or framing cleanly otherwise.
 */
export function shiftBlocksClearOfObstructions(workspace, options = {}) {
  if (!workspace || typeof workspace.scroll !== 'function') return false;
  const blocks = workspace.getAllBlocks?.(false) || [];
  if (blocks.length === 0) return false;

  try {
    const bounds = workspace.getBlocksBoundingBox?.();
    if (!bounds || (bounds.right === bounds.left && bounds.bottom === bounds.top)) return false;

    const scale = clampZoomScale(workspace.scale || 0.85);
    const { absLeft, containerWidth, containerHeight, flyoutWidth } = readViewportMetrics(
      workspace,
      options
    );
    const safe = getSafeCanvasRect({ containerWidth, containerHeight, flyoutWidth, ...options });
    const curScrollX = Number(workspace.scrollX) || 0;
    const curScrollY = Number(workspace.scrollY) || 0;

    const screenLeft = absLeft + bounds.left * scale + curScrollX;
    const screenRight = absLeft + bounds.right * scale + curScrollX;

    if (screenLeft < safe.left) {
      const shift = safe.left - screenLeft;
      if (screenRight + shift <= safe.right) {
        workspace.scroll(Math.round(curScrollX + shift), Math.round(curScrollY));
      } else {
        frameWorkspaceSafely(workspace, options);
      }
      return true;
    }

    if (screenRight > safe.right) {
      const shift = safe.right - screenRight;
      if (screenLeft + shift >= safe.left) {
        workspace.scroll(Math.round(curScrollX + shift), Math.round(curScrollY));
      } else {
        frameWorkspaceSafely(workspace, options);
      }
      return true;
    }
  } catch {
    // Ignore metrics fallback issues
  }
  return false;
}

/**
 * Nudges a newly dropped top-level block back into visible safe bounds only if it was
 * completely dropped under the top toolbar or floating left toolbox.
 */
export function nudgeBlockIntoSafeZone(workspace, block, options = {}) {
  if (!workspace || !block || block.isDisposed?.() || block.getParent?.()) return false;
  try {
    const pos = block.getRelativeToSurfaceXY?.();
    const size = block.getHeightWidth?.();
    if (!pos || !size) return false;

    const scale = clampZoomScale(workspace.scale || 0.85);
    const { absLeft, absTop, containerWidth, containerHeight, flyoutWidth } = readViewportMetrics(
      workspace,
      options
    );
    const safe = getSafeCanvasRect({ containerWidth, containerHeight, flyoutWidth, ...options });
    const curScrollX = Number(workspace.scrollX) || 0;
    const curScrollY = Number(workspace.scrollY) || 0;

    const screenLeft = absLeft + pos.x * scale + curScrollX;
    const screenTop = absTop + pos.y * scale + curScrollY;
    const screenRight = screenLeft + size.width * scale;
    const screenBottom = screenTop + size.height * scale;

    // Leave blocks hovering over bottom-right Trash/Backpack corner untouched
    if (screenRight > containerWidth - 180 && screenBottom > containerHeight - 150) {
      return false;
    }

    // Recover blocks dropped unreachable above top header, off-canvas left, or under the active Play Flyout
    let targetScreenLeft = screenLeft;
    let targetScreenTop = screenTop;
    if (screenRight < 40) targetScreenLeft = safe.left + 8;
    else if (options.isChallengeActive && screenLeft < safe.left - 8 && screenRight > 72) {
      targetScreenLeft = safe.left + 8;
    }
    if (screenBottom < 52 || screenTop < 16) targetScreenTop = safe.top + 4;

    const moveDx = (targetScreenLeft - screenLeft) / scale;
    const moveDy = (targetScreenTop - screenTop) / scale;
    if (Math.abs(moveDx) > 4 || Math.abs(moveDy) > 4) {
      if (typeof block.moveBy === 'function') {
        Blockly?.Events?.setGroup?.(true);
        try {
          block.moveBy(Math.round(moveDx), Math.round(moveDy));
        } finally {
          Blockly?.Events?.setGroup?.(false);
        }
        return true;
      }
    }
  } catch {
    // Ignore errors on partial drags
  }
  return false;
}

export function zoomWorkspaceBy(workspace, direction) {
  if (!workspace || typeof workspace.setScale !== 'function') return 1;
  const current = Number(workspace.scale) || 0.85;
  const next = direction > 0 ? current * ZOOM_STEP : current / ZOOM_STEP;
  const clamped = clampZoomScale(next);
  if (typeof workspace.zoomCenter === 'function') {
    workspace.zoomCenter(direction > 0 ? 1 : -1);
  } else {
    workspace.setScale(clamped);
  }
  return clampZoomScale(workspace.scale || clamped);
}

export function resetWorkspaceZoom(workspace, targetScale = 1) {
  if (!workspace || typeof workspace.setScale !== 'function') return 1;
  const clamped = clampZoomScale(targetScale);
  workspace.setScale(clamped);
  workspace.scrollCenter?.();
  return clampZoomScale(workspace.scale || clamped);
}

export function fitWorkspaceToView(workspace, options = {}) {
  if (!workspace) return 1;
  const blocks = workspace.getAllBlocks?.(false) || [];
  if (blocks.length === 0) {
    workspace.setScale?.(0.85);
    workspace.scrollCenter?.();
    return 0.85;
  }
  return frameWorkspaceSafely(workspace, {
    ...options,
    minScale: 0.42,
    maxScale: 1.05,
  });
}

/**
 * 2D Studio Auto-Arrange: packs top-level block stacks cleanly into balanced non-overlapping
 * grid rows constrained to the safe visible workspace width, inside a single undoable group.
 */
export function arrangeWorkspaceBlocks(workspace, options = {}) {
  if (!workspace || typeof workspace.getTopBlocks !== 'function') return false;
  const topBlocks = workspace.getTopBlocks(true) || workspace.getTopBlocks(false) || [];
  if (topBlocks.length === 0) return false;

  const eventsApi = options.eventsApi || globalThis.Blockly?.Events || Blockly?.Events;
  const { containerWidth, containerHeight, flyoutWidth } = readViewportMetrics(workspace, options);
  const scale = clampZoomScale(workspace.scale || 0.85);
  const safe = getSafeCanvasRect({ containerWidth, containerHeight, flyoutWidth, ...options });
  const maxRowWidth = options.maxRowWidth || Math.max(420, Math.round(safe.width / scale));

  const sorted = topBlocks.toSorted((a, b) => {
    const ay = a.getRelativeToSurfaceXY?.()?.y || 0;
    const by = b.getRelativeToSurfaceXY?.()?.y || 0;
    if (Math.abs(ay - by) > 36) return ay - by;
    const ax = a.getRelativeToSurfaceXY?.()?.x || 0;
    const bx = b.getRelativeToSurfaceXY?.()?.x || 0;
    return ax - bx;
  });

  const colGap = 36;
  const rowGap = 32;
  let cursorX = 24;
  let cursorY = 24;
  let rowHeight = 0;

  eventsApi?.setGroup?.(true);
  try {
    for (const block of sorted) {
      const size = block.getHeightWidth?.() || { width: 180, height: 80 };
      const w = Math.max(80, size.width);
      const h = Math.max(48, size.height);

      if (cursorX > 24 && cursorX + w > maxRowWidth) {
        cursorX = 24;
        cursorY += rowHeight + rowGap;
        rowHeight = 0;
      }

      const cur = block.getRelativeToSurfaceXY?.() || { x: 0, y: 0 };
      const dx = Math.round(cursorX - cur.x);
      const dy = Math.round(cursorY - cur.y);
      if (typeof block.moveTo === 'function') {
        block.moveTo({ x: cursorX, y: cursorY });
      } else if (typeof block.moveBy === 'function' && (dx !== 0 || dy !== 0)) {
        block.moveBy(dx, dy);
      }

      cursorX += w + colGap;
      rowHeight = Math.max(rowHeight, h);
    }
  } finally {
    eventsApi?.setGroup?.(false);
  }

  frameWorkspaceSafely(workspace, options);
  return true;
}

export function tidyWorkspaceBlocks(workspace, options = {}) {
  return arrangeWorkspaceBlocks(workspace, options);
}

/**
 * Computes aligned bottom-right coordinates for Blockly's Trashcan and Backpack SVG controls
 * on a shared horizontal baseline with guaranteed horizontal separation and viewport clearance.
 */
export function computeCornerControlsLayout(metrics, options = {}) {
  const viewWidth = Number(metrics?.viewMetrics?.width) || 0;
  const viewHeight = Number(metrics?.viewMetrics?.height) || 0;
  const absLeft = Number(metrics?.absoluteMetrics?.left) || 0;
  const absTop = Number(metrics?.absoluteMetrics?.top) || 0;

  const rightEdge = options.containerWidth
    ? Math.min(absLeft + viewWidth, Number(options.containerWidth))
    : absLeft + viewWidth;
  const bottomEdge = options.containerHeight
    ? Math.min(absTop + viewHeight, Number(options.containerHeight))
    : absTop + viewHeight;

  const isNarrow = rightEdge > 0 && rightEdge <= 900;
  const isCodePanelOpen = Boolean(options.isCodePanelOpen);
  const panelRightInset = isNarrow ? 12 : 16;
  const fallbackPanelWidth = isNarrow ? Math.min(440, Math.max(280, rightEdge - 24)) : 488;
  const openPanelWidth = isCodePanelOpen
    ? Number(options.codePanelWidth) || fallbackPanelWidth
    : 0;

  const rightMargin = options.rightMargin ?? (
    isCodePanelOpen
      ? openPanelWidth + panelRightInset + 22
      : isNarrow
        ? 24
        : 30
  );
  const bottomMargin = options.bottomMargin ?? (
    isCodePanelOpen || isNarrow ? 84 : 30
  );
  const gap = options.gap ?? 18;
  const trashWidth = options.trashWidth ?? 82;
  const trashHeight = options.trashHeight ?? 102;
  const backpackWidth = options.backpackWidth ?? 82;
  const backpackHeight = options.backpackHeight ?? 84;

  const minBackpackLeft = options.isToolboxCollapsed === false ? 256 : 16;
  const minTrashLeft = minBackpackLeft + backpackWidth + gap;

  const trashLeft = Math.max(minTrashLeft, Math.round(rightEdge - rightMargin - trashWidth));
  const trashTop = Math.max(88, Math.round(bottomEdge - bottomMargin - trashHeight));

  const backpackLeft = Math.max(16, Math.round(trashLeft - gap - backpackWidth));
  const backpackTop = Math.max(88, Math.round(bottomEdge - bottomMargin - backpackHeight));

  return {
    trash: { left: trashLeft, top: trashTop, width: trashWidth, height: trashHeight },
    backpack: { left: backpackLeft, top: backpackTop, width: backpackWidth, height: backpackHeight },
  };
}

/**
 * Computes non-overlapping flyout coordinates cleared from the top Toolbar, left Toolbox,
 * and bottom HUD rail (CanvasControlPill + StudioDock).
 */
export function computeFlyoutBounds({
  origX = 224,
  viewHeight = 0,
  isToolboxCollapsed = false,
  viewportWidth = 1280,
} = {}) {
  const x = isToolboxCollapsed ? 16 : Math.max(252, Math.round((Number(origX) || 224) + 28));
  const y = 76;
  const bottomClearance = viewportWidth < 860 ? 124 : 80;
  const height = Math.max(200, Math.round((Number(viewHeight) || 0) - y - bottomClearance));
  return { x, y, height };
}
