import React from 'react';
import { CloseIcon, TemplatesIcon, TutorialsIcon } from '../icons/StudioIcons';

const LANG_NAMES = {
  python: 'Python',
  javascript: 'JavaScript',
  java: 'Java',
};

/**
 * Subtle, dismissible empty-canvas onboarding card for students starting fresh.
 */
export default function WorkspaceOnboarding({
  currentLanguage = 'python',
  onOpenTemplates,
  onOpenTutorials,
  onDismiss,
}) {
  const langLabel = LANG_NAMES[currentLanguage] || 'Python';

  return (
    <aside className="workspace-onboarding-card" aria-label="Workspace quick start">
      <div className="onboarding-header">
        <div className="onboarding-badge-group">
          <span className="onboarding-emblem" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="22" height="22" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="16" height="16" rx="5" fill="var(--lang-prism-a, #4D7CE8)" fillOpacity="0.22" stroke="var(--lang-prism-a, #4D7CE8)" strokeWidth="1.75" />
              <circle cx="18" cy="18" r="7.5" fill="var(--lang-prism-b, #1EA896)" fillOpacity="0.26" stroke="var(--lang-prism-b, #1EA896)" strokeWidth="1.75" />
              <rect x="13" y="4" width="8" height="8" rx="2.5" transform="rotate(24 17 8)" fill="var(--lang-prism-c, #F07D58)" fillOpacity="0.82" />
            </svg>
          </span>
          <span className="onboarding-pill">{langLabel} Studio Ready</span>
        </div>
        <button
          type="button"
          className="onboarding-dismiss-btn"
          onClick={onDismiss}
          aria-label="Dismiss quick start card"
        >
          <CloseIcon size={16} />
        </button>
      </div>

      <h2 className="onboarding-title">Build, Animate &amp; Solve</h2>
      <p className="onboarding-desc">
        Drag blocks to code, animate on Stage, or explore Play Lab missions.
      </p>

      <div className="onboarding-actions">
        <button type="button" className="onboarding-btn primary" onClick={onOpenTutorials}>
          <TutorialsIcon size={16} />
          Play Lab
        </button>
        <button type="button" className="onboarding-btn secondary" onClick={onOpenTemplates}>
          <TemplatesIcon size={16} />
          Templates
        </button>
      </div>
    </aside>
  );
}
