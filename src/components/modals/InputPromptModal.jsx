import React, { useState, useEffect } from 'react';
import { CloseIcon, ConsoleIcon, EnterKeyIcon } from '../icons/StudioIcons';
import { useModalDialog } from '../../utils/useModalDialog';

export default function InputPromptModal({ isOpen, prompt, onSubmit, onCancel, isSubmitting }) {
  const [value, setValue] = useState('');
  const dialogRef = useModalDialog({
    isOpen,
    onClose: onCancel,
    allowDismiss: !isSubmitting,
  });

  useEffect(() => {
    if (isOpen) setValue('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (value == null) return;
    onSubmit(value);
  };

  return (
    <dialog
      ref={dialogRef}
      closedby={isSubmitting ? 'none' : 'any'}
      aria-labelledby="input-prompt-title"
      className="native-modal-dialog code-execution-modal input-prompt-modal"
    >
      {/* Terminal Top Bar */}
      <div className="code-execution-modal-header">
        <div className="terminal-header-left">
          <div className="terminal-dots" aria-hidden="true">
            <span className="dot dot-red" />
            <span className="dot dot-yellow" />
            <span className="dot dot-green" />
          </div>
          <div className="terminal-title-group">
            <ConsoleIcon size={16} className="terminal-icon" />
            <h1 id="input-prompt-title" className="terminal-title">Interactive Program Input</h1>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="terminal-action-btn close"
          aria-label="Close"
          disabled={isSubmitting}
        >
          <CloseIcon size={15} />
        </button>
      </div>

      {/* Modal Body */}
      <div className="code-execution-modal-body input-prompt-body">
        <label htmlFor="terminal-stdin-input" className="input-prompt-label">
          <span className="prompt-indicator" aria-hidden="true">&gt;</span>
          <span className="prompt-text">{prompt || 'Enter value for standard input:'}</span>
        </label>

        <form onSubmit={handleSubmit} className="input-form">
          <div className="input-field-wrapper">
            <input
              id="terminal-stdin-input"
              type="text"
              className="terminal-input-field"
              placeholder="Type your response..."
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
              disabled={isSubmitting}
            />
            <span className="input-key-hint" aria-hidden="true">↵ Enter</span>
          </div>

          <div className="input-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting || !value.trim()}
            >
              <EnterKeyIcon size={14} className="btn-inline-icon" /> Send Input
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
