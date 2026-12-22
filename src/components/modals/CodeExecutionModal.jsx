import React, { useEffect, useRef, useState } from 'react';
import { AlertIcon, CheckIcon, CloseIcon, ConsoleIcon, CopyIcon } from '../icons/StudioIcons';
import { safeSetHtml } from '../../utils/sanitizeHtml';
import { useModalDialog } from '../../utils/useModalDialog';

export default function CodeExecutionModal({
  isOpen,
  onClose,
  output,
  isLoading,
  error,
  language = 'python',
}) {
  const outputRef = useRef(null);
  const copyTimerRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const dialogRef = useModalDialog({ isOpen, onClose, allowDismiss: true });

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const containerEl = outputRef.current;
    if (!isOpen || !containerEl || !output) return undefined;

    const cleanups = [];

    (async () => {
      await safeSetHtml(containerEl, output);
      if (cancelled || !outputRef.current) return;

      const images = outputRef.current.querySelectorAll('img');
      images.forEach((img) => {
        img.classList.add('output-image-loading');

        const onError = () => {
          img.classList.remove('output-image-loading');
          const container = img.closest('.output-file-container');
          if (container && !container.querySelector('.output-file-error')) {
            const errorDiv = document.createElement('div');
            errorDiv.className = 'output-file-error';

            const noteDiv = document.createElement('div');
            noteDiv.className = 'output-file-note output-file-note--error';

            const titleEl = document.createElement('strong');
            titleEl.textContent = 'Image rendering failed';

            const lineBreak = document.createElement('br');
            const msgText = document.createTextNode('The generated graphic could not be rendered inline.');

            noteDiv.appendChild(titleEl);
            noteDiv.appendChild(lineBreak);
            noteDiv.appendChild(msgText);
            errorDiv.appendChild(noteDiv);

            img.style.display = 'none';
            container.appendChild(errorDiv);
          }
        };

        const onLoad = () => {
          img.classList.remove('output-image-loading');
          const container = img.closest('.output-file-container');
          if (container) {
            const errorDiv = container.querySelector('.output-file-error');
            if (errorDiv) errorDiv.remove();
          }
        };

        img.addEventListener('error', onError);
        img.addEventListener('load', onLoad);
        cleanups.push(() => {
          img.removeEventListener('error', onError);
          img.removeEventListener('load', onLoad);
        });
      });
    })();

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
    };
  }, [isOpen, output]);

  const handleCopyOutput = () => {
    const textToCopy = error ? String(error) : (outputRef.current?.innerText || '');
    if (!textToCopy) return;
    navigator.clipboard?.writeText(textToCopy);
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  const langLabel = language === 'java' ? 'Java JVM' : language === 'javascript' ? 'JavaScript V8' : 'Python 3';

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="exec-console-title"
      className="native-modal-dialog code-execution-modal"
    >
      {/* Terminal Header */}
      <div className="code-execution-modal-header">
        <div className="terminal-header-left">
          <div className="terminal-dots" aria-hidden="true">
            <span className="dot dot-red" />
            <span className="dot dot-yellow" />
            <span className="dot dot-green" />
          </div>
          <div className="terminal-title-group">
            <ConsoleIcon size={17} className="terminal-icon" />
            <h1 id="exec-console-title" className="terminal-title">Execution Console</h1>
            <span className="terminal-lang-tag">{langLabel}</span>
          </div>
        </div>

        <div className="terminal-header-actions">
          {isLoading ? (
            <span className="status-pill running" role="status">
              <span className="pulse-dot" aria-hidden="true" /> Running...
            </span>
          ) : error ? (
            <span className="status-pill error" role="status">
              <AlertIcon size={14} /> Runtime Error
            </span>
          ) : (
            <span className="status-pill success" role="status">
              <CheckIcon size={14} /> Success
            </span>
          )}

          <button
            type="button"
            className="terminal-action-btn"
            onClick={handleCopyOutput}
            title="Copy Console Output"
            aria-label="Copy Console Output"
          >
            {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="terminal-action-btn close"
            title="Close Console (Esc)"
            aria-label="Close Console"
          >
            <CloseIcon size={16} />
          </button>
        </div>
      </div>

      {/* Terminal Output Body */}
      <div className="code-execution-modal-body">
        {isLoading ? (
          <div className="execution-loading">
            <div className="spinner" aria-hidden="true" />
            <p className="loading-text">Executing {langLabel} script in isolated runtime...</p>
          </div>
        ) : error ? (
          <div className="execution-error">
            <div className="error-header">
              <AlertIcon size={16} />
              <span>Execution Traceback / Error</span>
            </div>
            <pre className="error-body">{error}</pre>
          </div>
        ) : !output ? (
          <div className="execution-empty">
            <p>Program executed successfully with no stdout output.</p>
          </div>
        ) : (
          <div ref={outputRef} className="execution-output" />
        )}
      </div>
    </dialog>
  );
}
