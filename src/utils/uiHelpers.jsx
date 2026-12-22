import React from 'react';
import { CodeIcon, LangBadgeIcon } from '../components/icons/StudioIcons';

const DIFFICULTY_STYLES = {
  beginner: { bg: 'rgba(22, 163, 74, 0.12)', border: 'rgba(22, 163, 74, 0.3)', text: '#15803D' },
  intermediate: { bg: 'rgba(217, 119, 6, 0.13)', border: 'rgba(217, 119, 6, 0.32)', text: '#B45309' },
  advanced: { bg: 'rgba(190, 52, 85, 0.13)', border: 'rgba(190, 52, 85, 0.3)', text: '#BE3455' },
  default: { bg: 'rgba(59, 91, 219, 0.12)', border: 'rgba(59, 91, 219, 0.3)', text: '#3B5BDB' },
};

export function getDifficultyColor(diff) {
  return DIFFICULTY_STYLES[diff?.toLowerCase()] || DIFFICULTY_STYLES.default;
}

export function renderLangIcon(lang, FallbackIcon = CodeIcon) {
  const normalized = lang?.toLowerCase();
  if (normalized === 'python' || normalized === 'javascript' || normalized === 'java') {
    return <LangBadgeIcon language={normalized} size={15} className={`lang-vector-icon ${normalized}`} />;
  }
  return <FallbackIcon size={15} className="lang-vector-icon" />;
}
