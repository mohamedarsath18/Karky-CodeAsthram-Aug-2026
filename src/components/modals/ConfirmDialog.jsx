import React from 'react';
import { AlertIcon, CloseIcon } from '../icons/StudioIcons';
import { useModalDialog } from '../../utils/useModalDialog';

/**
 * Accessible top-layer native confirmation dialog replacing window.confirm().
 */
export default function ConfirmDialog({
  isOpen,
  title = 'Confirm Action',
  message = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useModalDialog({
    isOpen,
    onClose: onCancel,
    allowDismiss: true,
  });

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="confirm-dialog-title"
      className="native-modal-dialog confirm-dialog-modal"
    >
      <div className="confirm-dialog-header">
        <div className="confirm-dialog-title-group">
          <AlertIcon size={19} className={`confirm-dialog-icon ${variant}`} />
          <h1 id="confirm-dialog-title" className="confirm-dialog-title">
            {title}
          </h1>
        </div>
        <button
          type="button"
          className="hub-close-btn"
          onClick={onCancel}
          aria-label="Cancel confirmation"
        >
          <CloseIcon size={16} />
        </button>
      </div>

      <p className="confirm-dialog-message">{message}</p>

      <div className="confirm-dialog-actions">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`btn-primary ${variant === 'danger' ? 'confirm-btn-danger' : ''}`}
          onClick={onConfirm}
          autoFocus
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
