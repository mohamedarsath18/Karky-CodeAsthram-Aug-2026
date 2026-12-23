import React from 'react';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from '../icons/StudioIcons';

const TutorialControls = ({ onNext, onBack, onGuideMe, onFinish, hasPrevious, hasNext, stepReady = true }) => {
  return (
    <div className="walkthrough-controls-bar">
      <button
        type="button"
        onClick={onBack}
        disabled={!hasPrevious}
        className="walkthrough-ctrl-btn secondary"
        title="Previous Step (P)"
      >
        <ArrowLeftIcon size={15} />
        <span>Previous</span>
        <kbd className="ctrl-kbd">P</kbd>
      </button>

      {onGuideMe && !stepReady && (
        <button
          type="button"
          onClick={onGuideMe}
          className="walkthrough-ctrl-btn guide"
          title="Place this step's block on the canvas for me"
        >
          <span>Guide Me</span>
        </button>
      )}

      {hasNext ? (
        <button
          type="button"
          onClick={onNext}
          className="walkthrough-ctrl-btn primary"
          title="Next Step (N)"
        >
          <span>{stepReady ? 'Next Step' : 'Check & Next'}</span>
          <ArrowRightIcon size={15} />
          <kbd className="ctrl-kbd primary">N</kbd>
        </button>
      ) : (
        <button
          type="button"
          onClick={onFinish}
          className="walkthrough-ctrl-btn finish"
          title="Finish Tutorial"
        >
          <CheckIcon size={15} />
          <span>Finish Tutorial</span>
        </button>
      )}
    </div>
  );
};

export default TutorialControls;


