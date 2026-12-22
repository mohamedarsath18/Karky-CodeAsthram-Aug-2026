import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircleIcon, AlertIcon, InfoDuotoneIcon, CloseIcon } from '../icons/StudioIcons';
import './ToastNotification.css';

export default function ToastNotification({
  visible,
  message,
  type = 'info',
  onClose,
}) {
  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircleIcon size={18} className="toast-icon success" />;
      case 'error':
        return <AlertIcon size={18} className="toast-icon error" />;
      case 'info':
      default:
        return <InfoDuotoneIcon size={18} className="toast-icon info" />;
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className={`modern-toast-card ${type}`}
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          role="status"
          aria-live="polite"
        >
          <div className="toast-icon-wrap">{getIcon()}</div>
          <span className="toast-message-text">{message}</span>
          {onClose && (
            <button
              type="button"
              className="toast-close-btn"
              onClick={onClose}
              aria-label="Dismiss notification"
            >
              <CloseIcon size={14} />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
