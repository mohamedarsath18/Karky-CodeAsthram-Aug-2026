// src/modules/screenshot.js

const DEFAULT_EXPORT_PADDING = 48;
const DEFAULT_MAX_CANVAS_DIM = 4096;

/**
 * Normalizes a Blockly bounding box (`{ x, y, width, height }` or `{ left, top, right, bottom }`)
 * into an evenly padded vector crop frame with retina scale clamped safely for large projects.
 */
export function computeBlockExportFrame(bbox, options = {}) {
  if (!bbox) return { empty: true };

  const x = Number.isFinite(bbox.x) ? bbox.x : Number(bbox.left ?? 0);
  const y = Number.isFinite(bbox.y) ? bbox.y : Number(bbox.top ?? 0);
  const width = Number.isFinite(bbox.width)
    ? bbox.width
    : Number((bbox.right ?? 0) - x);
  const height = Number.isFinite(bbox.height)
    ? bbox.height
    : Number((bbox.bottom ?? 0) - y);

  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { empty: true };
  }

  const padding = Math.max(16, Number(options.padding ?? DEFAULT_EXPORT_PADDING));
  const pixelRatio = Math.max(1, Number(options.pixelRatio ?? 2));
  const maxCanvasDim = Math.max(512, Number(options.maxCanvasDim ?? DEFAULT_MAX_CANVAS_DIM));

  const viewX = Math.floor(x - padding);
  const viewY = Math.floor(y - padding);
  const exportWidth = Math.ceil(width + padding * 2);
  const exportHeight = Math.ceil(height + padding * 2);

  const scale = Math.max(
    0.5,
    Math.min(pixelRatio, maxCanvasDim / Math.max(exportWidth, exportHeight, 1))
  );

  return {
    empty: false,
    viewX,
    viewY,
    exportWidth,
    exportHeight,
    padding,
    scale,
    canvasWidth: Math.max(1, Math.round(exportWidth * scale)),
    canvasHeight: Math.max(1, Math.round(exportHeight * scale)),
  };
}

function measureBlockCanvasBBox(blockCanvas, workspace) {
  let domBox = null;
  if (blockCanvas && typeof blockCanvas.getBBox === 'function') {
    try {
      const box = blockCanvas.getBBox();
      if (box && Number.isFinite(box.width) && Number.isFinite(box.height) && box.width > 0 && box.height > 0) {
        domBox = box;
      }
    } catch {
      // Ignore detached SVG getBBox failures
    }
  }

  let wsBox = null;
  if (workspace && typeof workspace.getBlocksBoundingBox === 'function') {
    try {
      const b = workspace.getBlocksBoundingBox();
      if (b && Number.isFinite(b.right - b.left) && b.right > b.left && b.bottom > b.top) {
        wsBox = {
          x: b.left,
          y: b.top,
          width: b.right - b.left,
          height: b.bottom - b.top,
        };
      }
    } catch {
      // Ignore Blockly workspace bbox errors
    }
  }

  if (!domBox && !wsBox && workspace && typeof workspace.getTopBlocks === 'function') {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const blk of workspace.getTopBlocks(false) || []) {
      const pos = blk.getRelativeToSurfaceXY?.();
      const size = blk.getHeightWidth?.();
      if (!pos || !size) continue;
      minX = Math.min(minX, pos.x);
      minY = Math.min(minY, pos.y);
      maxX = Math.max(maxX, pos.x + size.width);
      maxY = Math.max(maxY, pos.y + size.height);
    }
    if (maxX > minX && maxY > minY) {
      wsBox = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
    }
  }

  if (domBox && wsBox) {
    const minX = Math.min(domBox.x, wsBox.x);
    const minY = Math.min(domBox.y, wsBox.y);
    const maxX = Math.max(domBox.x + domBox.width, wsBox.x + wsBox.width);
    const maxY = Math.max(domBox.y + domBox.height, wsBox.y + wsBox.height);
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }

  return domBox || wsBox;
}

function sanitizeSvgFontFamily(fontFamily) {
  return String(fontFamily || '"Plus Jakarta Sans", system-ui, sans-serif')
    .replace(/['"]/g, "'")
    .trim();
}

function syncComputedSvgStyles(liveRoot, cloneRoot) {
  if (typeof window === 'undefined' || !liveRoot || !cloneRoot) return;
  const selector = 'text, tspan, path, rect, circle, polygon, line';
  const liveNodes = liveRoot.querySelectorAll(selector);
  const cloneNodes = cloneRoot.querySelectorAll(selector);
  const len = Math.min(liveNodes.length, cloneNodes.length);

  for (let i = 0; i < len; i += 1) {
    const liveEl = liveNodes[i];
    const cloneEl = cloneNodes[i];
    const cs = window.getComputedStyle(liveEl);
    if (!cs) continue;

    if (cloneEl.classList?.contains('blocklyOutlinePath')) continue;
    const isTransientSelected =
      liveEl.closest('.blocklySelected, .blockly-trace-highlight') &&
      liveEl.classList?.contains('blocklyPath');

    const tag = liveEl.tagName.toLowerCase();
    if (tag === 'text' || tag === 'tspan') {
      cloneEl.setAttribute('font-family', sanitizeSvgFontFamily(cs.fontFamily));
      if (cs.fontSize) cloneEl.setAttribute('font-size', cs.fontSize);
      if (cs.fontWeight) cloneEl.setAttribute('font-weight', cs.fontWeight);
      if (cs.fontStyle && cs.fontStyle !== 'normal') cloneEl.setAttribute('font-style', cs.fontStyle);
      if (cs.fill) cloneEl.setAttribute('fill', cs.fill);
      if (cs.textAnchor) cloneEl.setAttribute('text-anchor', cs.textAnchor);
      if (cs.dominantBaseline && cs.dominantBaseline !== 'auto') {
        cloneEl.setAttribute('dominant-baseline', cs.dominantBaseline);
      }
    } else {
      if (cs.fill && cs.fill !== 'none') cloneEl.setAttribute('fill', cs.fill);
      else if (cs.fill === 'none') cloneEl.setAttribute('fill', 'none');
      if (cs.fillOpacity && cs.fillOpacity !== '1') cloneEl.setAttribute('fill-opacity', cs.fillOpacity);
      if (!isTransientSelected) {
        if (cs.stroke) cloneEl.setAttribute('stroke', cs.stroke);
        if (cs.strokeWidth) cloneEl.setAttribute('stroke-width', cs.strokeWidth);
        if (cs.strokeOpacity && cs.strokeOpacity !== '1') cloneEl.setAttribute('stroke-opacity', cs.strokeOpacity);
      }
      if (cs.strokeDasharray && cs.strokeDasharray !== 'none') {
        cloneEl.setAttribute('stroke-dasharray', cs.strokeDasharray);
      }
    }
    if (cs.display === 'none') cloneEl.style.display = 'none';
    if (cs.visibility === 'hidden') cloneEl.style.visibility = 'hidden';
    if (cs.opacity && cs.opacity !== '1') cloneEl.setAttribute('opacity', cs.opacity);
  }
}

async function inlineSvgImages(svgRoot) {
  const images = Array.from(svgRoot.querySelectorAll('image'));
  await Promise.all(
    images.map(async (imgEl) => {
      const href = imgEl.getAttribute('href') || imgEl.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (!href) {
        imgEl.remove();
        return;
      }
      if (href.startsWith('data:')) return;
      try {
        const res = await fetch(href);
        if (!res.ok) {
          imgEl.remove();
          return;
        }
        const blob = await res.blob();
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        if (typeof dataUrl === 'string') {
          imgEl.setAttribute('href', dataUrl);
          imgEl.removeAttributeNS('http://www.w3.org/1999/xlink', 'href');
        } else {
          imgEl.remove();
        }
      } catch {
        imgEl.remove();
      }
    })
  );
}

function loadSvgImageElement(xml) {
  const encodedUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      // Fallback to Blob URL if data URI hits browser URL length bounds
      const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(svgBlob);
      const fallbackImg = new Image();
      fallbackImg.onload = () => {
        URL.revokeObjectURL(blobUrl);
        resolve(fallbackImg);
      };
      fallbackImg.onerror = (err) => {
        URL.revokeObjectURL(blobUrl);
        reject(err);
      };
      fallbackImg.src = blobUrl;
    };
    img.src = encodedUrl;
  });
}

function triggerBlobDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = fileName;
  link.href = url;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 1500);
}

async function tryCopyPngBlob(blob) {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard?.write &&
      typeof window.ClipboardItem !== 'undefined'
    ) {
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
      return true;
    }
  } catch {
    // Clipboard write can be denied without focus/permission; download already succeeded
  }
  return false;
}

/**
 * Exports ONLY placed Blockly workspace blocks with exact uniform outer padding,
 * XML-safe inline presentation attributes, zero UI/toolbox chrome, and PNG or SVG output.
 */
export async function captureWorkspaceScreenshot(optionsOrSelector = '.blockly-container', legacyFileName) {
  const opts =
    typeof optionsOrSelector === 'string'
      ? { elementSelector: optionsOrSelector, fileName: legacyFileName }
      : optionsOrSelector || {};

  const workspace = opts.workspace || null;
  const format = opts.format === 'svg' ? 'svg' : 'png';
  const defaultExt = format === 'svg' ? 'svg' : 'png';
  const fileName = opts.fileName || `code-asthram-blocks.${defaultExt}`;
  const padding = opts.padding ?? DEFAULT_EXPORT_PADDING;

  const targetContainer =
    (workspace?.getParentSvg?.()?.closest?.('.blockly-container') ||
      document.querySelector(opts.elementSelector || '.blockly-container'));
  const svgEl = workspace?.getParentSvg?.() || targetContainer?.querySelector('.blocklySvg');
  const blockCanvas = svgEl?.querySelector('.blocklyBlockCanvas');

  if (!svgEl || !blockCanvas) {
    console.error('Screenshot error: Could not locate Blockly SVG block canvas.');
    return { ok: false, reason: 'missing_canvas' };
  }

  workspace?.hideChaff?.();

  const bbox = measureBlockCanvasBBox(blockCanvas, workspace);
  const frame = computeBlockExportFrame(bbox, { padding });
  if (frame.empty) {
    return { ok: false, reason: 'empty' };
  }

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const bgColor = isDark ? '#141D2E' : '#F8FAFC';

  const exportSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  exportSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  exportSvg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  exportSvg.setAttribute('viewBox', `${frame.viewX} ${frame.viewY} ${frame.exportWidth} ${frame.exportHeight}`);
  exportSvg.setAttribute('width', String(frame.exportWidth));
  exportSvg.setAttribute('height', String(frame.exportHeight));

  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  svgEl.querySelectorAll('defs > *').forEach((node) => {
    const id = node.getAttribute?.('id') || '';
    if (!id.includes('GridPattern')) {
      defs.appendChild(node.cloneNode(true));
    }
  });
  // Clean XML-safe fallback rule only (all real block fills/strokes/fonts are resolved inline below)
  const baseStyle = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  baseStyle.textContent = '.blocklyText{font-family:sans-serif;}.blocklyEditableField>rect{fill:#fff;fill-opacity:.9;}';
  defs.appendChild(baseStyle);
  exportSvg.appendChild(defs);

  const clonedBlocks = blockCanvas.cloneNode(true);
  clonedBlocks.setAttribute('transform', 'translate(0, 0) scale(1)');
  clonedBlocks.querySelectorAll('.blocklyInsertionMarker, foreignObject').forEach((el) => el.remove());
  clonedBlocks.querySelectorAll('.blocklySelected, .blockly-trace-highlight').forEach((el) => {
    el.classList.remove('blocklySelected', 'blockly-trace-highlight');
  });

  syncComputedSvgStyles(blockCanvas, clonedBlocks);

  if (format === 'svg') {
    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bgRect.setAttribute('x', String(frame.viewX));
    bgRect.setAttribute('y', String(frame.viewY));
    bgRect.setAttribute('width', String(frame.exportWidth));
    bgRect.setAttribute('height', String(frame.exportHeight));
    bgRect.setAttribute('rx', '16');
    bgRect.setAttribute('fill', bgColor);
    exportSvg.appendChild(bgRect);
  }

  exportSvg.appendChild(clonedBlocks);

  await inlineSvgImages(exportSvg);

  const xml = new XMLSerializer().serializeToString(exportSvg);

  if (format === 'svg') {
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(svgBlob, fileName);
    let copiedSvg = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(xml);
        copiedSvg = true;
      }
    } catch {
      // Clipboard write may fail without focus
    }
    return { ok: true, format: 'svg', copied: copiedSvg, width: frame.exportWidth, height: frame.exportHeight };
  }

  const img = await loadSvgImageElement(xml);
  const canvas = document.createElement('canvas');
  canvas.width = frame.canvasWidth;
  canvas.height = frame.canvasHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D canvas context.');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, frame.canvasWidth, frame.canvasHeight);
  ctx.drawImage(img, 0, 0, frame.canvasWidth, frame.canvasHeight);

  let pngBlob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  if (!pngBlob) {
    const dataUrl = canvas.toDataURL('image/png');
    const res = await fetch(dataUrl);
    pngBlob = await res.blob();
  }

  triggerBlobDownload(pngBlob, fileName);
  const copied = await tryCopyPngBlob(pngBlob);
  return { ok: true, format: 'png', copied, width: frame.canvasWidth, height: frame.canvasHeight };
}
