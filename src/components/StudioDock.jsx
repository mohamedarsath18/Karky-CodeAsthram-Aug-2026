import React, { useCallback, useEffect, useRef, useState } from 'react';
import Tooltip from './Tooltip';
import {
  CameraIcon,
  ComfortIcon,
  LoadIcon,
  NewFileIcon,
  SaveIcon,
  ShortcutsIcon,
  ThemeMoonIcon,
  ThemeSunIcon,
} from './icons/StudioIcons';
import { getComfortMode, toggleComfortMode, toggleTheme } from '../utils/theme';
import { useToolbarRoving } from '../utils/useToolbarRoving';
import './StudioDock.css';

/**
 * Precision bottom-center command dock for workspace files, snapshots,
 * keyboard shortcuts, Reading Comfort, and Light/Dark theme switching.
 */
export default function StudioDock({
  onNew,
  onSave,
  onLoad,
  onOpenLibrary,
  onCapture,
  onOpenShortcuts,
  proMode = false,
  onToggleProMode,
}) {
  const dockRef = useRef(null);
  const fileInputRef = useRef(null);

  const [themeName, setThemeName] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.getAttribute('data-theme') || 'light'
      : 'light'
  );
  const [comfortMode, setComfortMode] = useState(() => getComfortMode());

  const [tooltip, setTooltip] = useState({
    visible: false,
    text: '',
    position: { top: 0, left: 0 },
  });

  useToolbarRoving(dockRef, 'button:not([disabled])', []);

  useEffect(() => {
    const syncTheme = () => {
      setThemeName(document.documentElement.getAttribute('data-theme') || 'light');
      setComfortMode(getComfortMode());
    };
    window.addEventListener('python-pop-theme-change', syncTheme);
    return () => window.removeEventListener('python-pop-theme-change', syncTheme);
  }, []);

  const showTooltipFor = useCallback((el, text) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setTooltip({
      visible: true,
      text,
      position: {
        top: Math.max(12, rect.top - 42),
        left: rect.left + rect.width / 2,
      },
    });
  }, []);

  const hideTooltip = useCallback(() => {
    setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const handleToggleThemeClick = useCallback(
    (e) => {
      const nextTheme = toggleTheme() || document.documentElement.getAttribute('data-theme') || 'light';
      setThemeName(nextTheme);
      showTooltipFor(
        e.currentTarget,
        nextTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
      );
    },
    [showTooltipFor]
  );

  const handleToggleComfortClick = useCallback(
    (e) => {
      const nextComfort = toggleComfortMode();
      setComfortMode(nextComfort);
      showTooltipFor(
        e.currentTarget,
        nextComfort ? 'Disable Reading Comfort' : 'Enable Reading Comfort'
      );
    },
    [showTooltipFor]
  );

  const themeBtnTip = themeName === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  const comfortBtnTip = comfortMode ? 'Disable Reading Comfort' : 'Enable Reading Comfort';

  return (
    <>
      <div
        ref={dockRef}
        className="studio-dock"
        role="toolbar"
        focusgroup="toolbar wrap"
        aria-label="Workspace files and studio preferences"
        aria-controls="workspace-main"
      >
        <div className="studio-dock-group studio-dock-files" role="group" aria-label="Workspace files">
          <button
            type="button"
            className="dock-btn dock-btn-labeled"
            onClick={() => {
              hideTooltip();
              onNew?.();
            }}
            onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Start New Workspace')}
            onMouseLeave={hideTooltip}
            onFocus={(e) => showTooltipFor(e.currentTarget, 'Start New Workspace')}
            onBlur={hideTooltip}
            aria-label="Start New Workspace"
          >
            <NewFileIcon size={16} />
            <span className="dock-btn-label">New</span>
          </button>

          <button
            type="button"
            className="dock-btn dock-btn-labeled"
            onClick={() => {
              hideTooltip();
              onSave?.();
            }}
            onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Save Workspace (.xml)')}
            onMouseLeave={hideTooltip}
            onFocus={(e) => showTooltipFor(e.currentTarget, 'Save Workspace (.xml)')}
            onBlur={hideTooltip}
            aria-label="Save Workspace (.xml)"
          >
            <SaveIcon size={16} />
            <span className="dock-btn-label">Save</span>
          </button>

          <button
            type="button"
            className="dock-btn dock-btn-labeled"
            onClick={() => {
              hideTooltip();
              if (onOpenLibrary) onOpenLibrary();
              else fileInputRef.current?.click();
            }}
            onMouseEnter={(e) => showTooltipFor(e.currentTarget, onOpenLibrary ? 'Project Library, Share & Open (.xml)' : 'Open Workspace (.xml)')}
            onMouseLeave={hideTooltip}
            onFocus={(e) => showTooltipFor(e.currentTarget, onOpenLibrary ? 'Project Library, Share & Open (.xml)' : 'Open Workspace (.xml)')}
            onBlur={hideTooltip}
            aria-label={onOpenLibrary ? 'Open Project Library' : 'Open Workspace (.xml)'}
          >
            <LoadIcon size={16} />
            <span className="dock-btn-label">Open</span>
          </button>

          <input
            ref={fileInputRef}
            id="load-input"
            type="file"
            accept=".xml"
            tabIndex={-1}
            aria-hidden="true"
            style={{ display: 'none' }}
            onChange={onLoad}
          />
        </div>

        <span className="dock-separator" role="separator" aria-orientation="vertical" />

        <div className="studio-dock-group" role="group" aria-label="Snapshot and view settings">
          <button
            type="button"
            className="dock-btn"
            onClick={() => {
              hideTooltip();
              onCapture?.();
            }}
            onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Capture Workspace (PNG)')}
            onMouseLeave={hideTooltip}
            onFocus={(e) => showTooltipFor(e.currentTarget, 'Capture Workspace (PNG)')}
            onBlur={hideTooltip}
            aria-label="Capture Workspace as PNG"
          >
            <CameraIcon size={17} />
          </button>

          <button
            type="button"
            className="dock-btn"
            onClick={() => {
              hideTooltip();
              onOpenShortcuts?.();
            }}
            onMouseEnter={(e) => showTooltipFor(e.currentTarget, 'Keyboard Shortcuts')}
            onMouseLeave={hideTooltip}
            onFocus={(e) => showTooltipFor(e.currentTarget, 'Keyboard Shortcuts')}
            onBlur={hideTooltip}
            aria-label="Keyboard Shortcuts"
          >
            <ShortcutsIcon size={17} />
          </button>

          {typeof onToggleProMode === 'function' && (
            <button
              type="button"
              className="dock-btn dock-mode-pill"
              aria-pressed={proMode}
              onClick={() => {
                hideTooltip();
                onToggleProMode();
              }}
              onMouseEnter={(e) =>
                showTooltipFor(
                  e.currentTarget,
                  proMode ? 'Pro Mode (All Libraries): Switch to Core Visual' : 'Core Visual Mode: Unlock Pro Libraries'
                )
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showTooltipFor(
                  e.currentTarget,
                  proMode ? 'Pro Mode (All Libraries): Switch to Core Visual' : 'Core Visual Mode: Unlock Pro Libraries'
                )
              }
              onBlur={hideTooltip}
              aria-label={proMode ? 'Switch to Core Visual toolbox' : 'Unlock Pro Libraries toolbox'}
            >
              <span>{proMode ? 'Pro' : 'Core'}</span>
            </button>
          )}

          <button
            type="button"
            className="dock-btn"
            aria-pressed={comfortMode}
            onClick={handleToggleComfortClick}
            onMouseEnter={(e) => showTooltipFor(e.currentTarget, comfortBtnTip)}
            onMouseLeave={hideTooltip}
            onFocus={(e) => showTooltipFor(e.currentTarget, comfortBtnTip)}
            onBlur={hideTooltip}
            aria-label={comfortBtnTip}
          >
            <ComfortIcon size={17} />
          </button>

          <button
            type="button"
            className="dock-btn"
            onClick={handleToggleThemeClick}
            onMouseEnter={(e) => showTooltipFor(e.currentTarget, themeBtnTip)}
            onMouseLeave={hideTooltip}
            onFocus={(e) => showTooltipFor(e.currentTarget, themeBtnTip)}
            onBlur={hideTooltip}
            aria-label={themeBtnTip}
          >
            {themeName === 'dark' ? <ThemeSunIcon size={17} /> : <ThemeMoonIcon size={17} />}
          </button>
        </div>
      </div>

      <Tooltip text={tooltip.text} visible={tooltip.visible} position={tooltip.position} />
    </>
  );
}
