import React from 'react';
import {
  UndoIcon,
  RedoIcon,
  CleanCanvasIcon,
  ZoomOutIcon,
  ZoomInIcon,
  FitCanvasIcon,
} from './icons/StudioIcons';
import {
  formatZoomPercent,
  zoomWorkspaceBy,
  resetWorkspaceZoom,
  fitWorkspaceToView,
  tidyWorkspaceBlocks,
} from '../utils/canvasControls';
import './CanvasControlPill.css';

export default function CanvasControlPill({
  workspace,
  zoomScale = 0.85,
  canUndo = false,
  canRedo = false,
  isToolboxCollapsed = false,
  isCodePanelOpen = false,
  isChallengeActive = false,
  onStatusToast,
}) {
  if (!workspace) return null;

  const handleUndo = () => {
    workspace.undo(false);
  };

  const handleRedo = () => {
    workspace.undo(true);
  };

  const handleTidy = () => {
    if (tidyWorkspaceBlocks(workspace, { isToolboxCollapsed, isCodePanelOpen, isChallengeActive })) {
      onStatusToast?.('Blocks arranged into clean grid', 'info');
    }
  };

  const handleZoomOut = () => zoomWorkspaceBy(workspace, -1);
  const handleZoomIn = () => zoomWorkspaceBy(workspace, 1);
  const handleZoomReset = () => resetWorkspaceZoom(workspace, 1);
  const handleFit = () =>
    fitWorkspaceToView(workspace, { isToolboxCollapsed, isCodePanelOpen, isChallengeActive });

  return (
    <div className="canvas-control-pill" role="toolbar" aria-label="Canvas controls">
      <div className="canvas-ctrl-group">
        <button
          type="button"
          className="canvas-ctrl-btn"
          onClick={handleUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <UndoIcon size={15} />
        </button>
        <button
          type="button"
          className="canvas-ctrl-btn"
          onClick={handleRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
        >
          <RedoIcon size={15} />
        </button>
        <button
          type="button"
          className="canvas-ctrl-btn"
          onClick={handleTidy}
          title="Organize Blocks"
          aria-label="Organize blocks"
        >
          <CleanCanvasIcon size={15} />
        </button>
      </div>

      <span className="canvas-ctrl-divider" aria-hidden="true" />

      <div className="canvas-ctrl-group">
        <button
          type="button"
          className="canvas-ctrl-btn"
          onClick={handleZoomOut}
          title="Zoom Out"
          aria-label="Zoom out"
        >
          <ZoomOutIcon size={15} />
        </button>
        <button
          type="button"
          className="canvas-zoom-readout"
          onClick={handleZoomReset}
          title="Reset Zoom to 100%"
          aria-label={`Zoom ${formatZoomPercent(zoomScale)}, click to reset to 100%`}
        >
          {formatZoomPercent(zoomScale)}
        </button>
        <button
          type="button"
          className="canvas-ctrl-btn"
          onClick={handleZoomIn}
          title="Zoom In"
          aria-label="Zoom in"
        >
          <ZoomInIcon size={15} />
        </button>
        <button
          type="button"
          className="canvas-ctrl-btn"
          onClick={handleFit}
          title="Fit Blocks to View"
          aria-label="Fit canvas"
        >
          <FitCanvasIcon size={15} />
        </button>
      </div>
    </div>
  );
}
