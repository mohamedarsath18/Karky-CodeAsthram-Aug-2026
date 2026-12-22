import React from 'react';
import { CloseIcon, ShortcutsIcon } from '../icons/StudioIcons';
import { useModalDialog } from '../../utils/useModalDialog';

const SHORTCUTS = [
  { keys: ['Ctrl / ⌘', 'Enter'], action: 'Run current workspace code' },
  { keys: ['Ctrl / ⌘', 'K'], action: 'Open Studio Command Palette' },
  { keys: ['Ctrl / ⌘', 'B'], action: 'Toggle live Code Panel' },
  { keys: ['Ctrl / ⌘', '\\'], action: 'Toggle Block Toolbox' },
  { keys: ['←', '→'], action: 'Move focus across toolbar actions' },
  { keys: ['Esc'], action: 'Close open modal or drawer' },
];

/**
 * Student keyboard shortcuts guide rendered in a top-layer native <dialog>.
 */
export default function ShortcutsModal({ isOpen, onClose }) {
  const dialogRef = useModalDialog({
    isOpen,
    onClose,
    allowDismiss: true,
  });

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="shortcuts-modal-title"
      className="native-modal-dialog shortcuts-dialog-modal"
    >
      <div className="confirm-dialog-header">
        <div className="confirm-dialog-title-group">
          <ShortcutsIcon size={19} className="shortcuts-header-icon" />
          <h1 id="shortcuts-modal-title" className="confirm-dialog-title">
            Keyboard Shortcuts
          </h1>
        </div>
        <button
          type="button"
          className="hub-close-btn"
          onClick={onClose}
          aria-label="Close keyboard shortcuts"
        >
          <CloseIcon size={16} />
        </button>
      </div>

      <ul className="shortcuts-list">
        {SHORTCUTS.map((item) => (
          <li key={item.action} className="shortcuts-row">
            <span className="shortcuts-action">{item.action}</span>
            <span className="shortcuts-keys">
              {item.keys.map((k) => (
                <kbd key={k} className="shortcut-kbd">
                  {k}
                </kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
