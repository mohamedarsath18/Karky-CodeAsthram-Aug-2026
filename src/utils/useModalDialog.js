import { useEffect, useRef } from 'react';

/**
 * Manages a native `<dialog>` element opened in modal mode (`showModal()`),
 * including native Escape/cancel handling and a pointerdown+pointerup light-dismiss
 * fallback when `HTMLDialogElement.prototype.closedBy` is unsupported.
 */
export function useModalDialog({ isOpen, onClose, allowDismiss = true, onCancelIntercept = null }) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const onCancelInterceptRef = useRef(onCancelIntercept);
  onCloseRef.current = onClose;
  onCancelInterceptRef.current = onCancelIntercept;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (isOpen) {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          // Ignore if already open or detached
        }
      }
    } else if (dialog.open) {
      dialog.close();
    }
    return undefined;
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const handleCancel = (e) => {
      if (onCancelInterceptRef.current?.()) {
        e.preventDefault();
        return;
      }
      if (!allowDismiss) {
        e.preventDefault();
      }
    };

    const handleClose = () => {
      dialog.returnValue = '';
      onCloseRef.current?.();
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback when `closedby="any"` is unsupported
    let cleanupOutside = null;
    if (allowDismiss && !('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onPointerDown = (e) => {
        pressedOutside = dialog.open && isOutside(e);
      };
      const onPointerUp = (e) => {
        if (pressedOutside && dialog.open && isOutside(e)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupOutside = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      cleanupOutside?.();
    };
  }, [allowDismiss, isOpen]);

  return dialogRef;
}
