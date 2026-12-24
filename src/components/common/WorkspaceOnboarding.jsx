import React from 'react';
import { CloseIcon, TemplatesIcon, TutorialsIcon } from '../icons/StudioIcons';

/**
 * Quiet, unobtrusive empty-canvas starter prompt that never blocks open flyouts or code panels.
 */
export default function WorkspaceOnboarding({
  onOpenTemplates,
  onOpenTutorials,
  onDismiss,
}) {
  return (
    <aside className="workspace-onboarding-card" aria-label="Workspace quick start">
      <div className="onboarding-row">
        <p className="onboarding-desc">
          Pick a block from the toolbox, or start from a template.
        </p>
        <button
          type="button"
          className="onboarding-dismiss-btn"
          onClick={onDismiss}
          aria-label="Hide starter hint"
          title="Hide starter hint"
        >
          <CloseIcon size={14} />
        </button>
      </div>

      <div className="onboarding-actions">
        <button type="button" className="onboarding-btn secondary" onClick={onOpenTemplates}>
          <TemplatesIcon size={15} />
          Templates
        </button>
        <button type="button" className="onboarding-btn secondary" onClick={onOpenTutorials}>
          <TutorialsIcon size={15} />
          Play Lab
        </button>
      </div>
    </aside>
  );
}
