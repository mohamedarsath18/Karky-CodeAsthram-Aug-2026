import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LangBadgeIcon } from '../icons/StudioIcons';
import './WorkspaceTransitionLoader.css';

const LANGUAGE_CONFIGS = {
  python: {
    name: 'Python',
    color: '#3B5BDB',
    headline: 'Switching to Python...',
  },
  javascript: {
    name: 'JavaScript',
    color: '#D97706',
    headline: 'Switching to JavaScript...',
  },
  java: {
    name: 'Java',
    color: '#BE3455',
    headline: 'Switching to Java...',
  },
};

export default function WorkspaceTransitionLoader({
  isVisible,
  targetLanguage = 'python',
  customMessage = '',
}) {
  const config = LANGUAGE_CONFIGS[targetLanguage] || LANGUAGE_CONFIGS.python;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="workspace-transition-pill"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          style={{ '--lang-primary': config.color }}
        >
          <span className="transition-pill-badge" aria-hidden="true">
            <LangBadgeIcon language={targetLanguage} size={15} />
          </span>
          <span className="transition-pill-text">
            {customMessage || config.headline}
          </span>
          <span className="transition-pill-pulse" aria-hidden="true" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
