import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CloseIcon,
  MinusIcon,
  ExpandModalIcon,
  CheckCircleIcon,
  TutorialsIcon,
  CodeIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  CheckIcon,
} from '../icons/StudioIcons';
import TutorialStep from './TutorialStep';
import TutorialControls from './TutorialControls';
import { applyActions } from '../../utils/tutorialActions';
import { frameWorkspaceSafely } from '../../utils/canvasControls';
import { useModalDialog } from '../../utils/useModalDialog';
import { getTutorialProgress, saveTutorialProgress } from '../../utils/workspaceStorage';
import { checkWorkspaceStageCompletion } from '../../utils/tutorialValidator';
import { playSuccessChime } from '../../engine/soundSynth';

const TutorialController = ({
  tutorial,
  workspace,
  isToolboxCollapsed = false,
  isCodePanelOpen = false,
  onClose,
  onExploreMore,
}) => {
  const savedProgress = getTutorialProgress(tutorial?.id);
  const stages = tutorial?.stages || [];
  const initialStage =
    savedProgress && !savedProgress.completed && savedProgress.stageIndex < stages.length
      ? savedProgress.stageIndex
      : 0;
  const [currentStageIndex, setCurrentStageIndex] = useState(initialStage);
  const [isCompact, setIsCompact] = useState(false);
  const [showCompletion, setShowCompletion] = useState(false);
  const [stepHintBanner, setStepHintBanner] = useState('');
  const [stageCheck, setStageCheck] = useState({ ready: false, targetBlockType: null, categoryName: null, presentCount: 0 });
  const completionDialogRef = useModalDialog({
    isOpen: showCompletion,
    onClose: () => setShowCompletion(false),
    allowDismiss: true,
  });

  const currentStage = stages[currentStageIndex] || stages[0] || null;
  const hasNext = currentStageIndex < stages.length - 1;
  const hasPrevious = currentStageIndex > 0;
  const progressPercent = Math.round(((currentStageIndex + 1) / Math.max(stages.length, 1)) * 100);

  const handleGuideMe = () => {
    if (!currentStage?.actions || !workspace) return;
    applyActions(workspace, currentStage.actions);
    setStepHintBanner('');
    requestAnimationFrame(() =>
      frameWorkspaceSafely(workspace, { isToolboxCollapsed, isCodePanelOpen })
    );
  };

  const handleNext = () => {
    if (stageCheck.targetBlockType && !stageCheck.ready) {
      setStepHintBanner(
        `Try dragging "${stageCheck.categoryName || 'the highlighted'}" block onto your canvas first, or click "Guide Me" below.`
      );
      return;
    }
    setStepHintBanner('');
    if (hasNext) {
      const nextStageIndex = currentStageIndex + 1;
      const nextStage = stages[nextStageIndex];
      const hasOnlySetup =
        nextStage?.actions?.every((a) => a.type === 'clearWorkspace') ?? false;
      if (hasOnlySetup && workspace) {
        applyActions(workspace, nextStage.actions);
      }
      setCurrentStageIndex(nextStageIndex);
      saveTutorialProgress(tutorial?.id, {
        stageIndex: nextStageIndex,
        totalStages: stages.length,
        completed: false,
      });
    }
  };

  const handleBack = () => {
    if (hasPrevious) {
      const prevStageIndex = currentStageIndex - 1;
      if (workspace) {
        workspace.clear();
        for (let i = 0; i <= prevStageIndex; i++) {
          if (stages[i]) {
            applyActions(workspace, stages[i].actions);
          }
        }
        requestAnimationFrame(() =>
          frameWorkspaceSafely(workspace, { isToolboxCollapsed, isCodePanelOpen })
        );
      }
      setCurrentStageIndex(prevStageIndex);
      saveTutorialProgress(tutorial?.id, {
        stageIndex: prevStageIndex,
        totalStages: stages.length,
        completed: false,
      });
    }
  };

  const handleFinish = () => {
    saveTutorialProgress(tutorial?.id, {
      stageIndex: Math.max(0, stages.length - 1),
      totalStages: stages.length,
      completed: true,
    });
    setShowCompletion(true);
  };

  useEffect(() => {
    if (!workspace || stages.length === 0) return;
    const saved = getTutorialProgress(tutorial?.id);
    const startIdx = saved && !saved.completed && saved.stageIndex < stages.length ? saved.stageIndex : 0;
    setCurrentStageIndex(startIdx);
    // Only apply clearWorkspace / initial step 0 setup so learners build blocks themselves
    if (stages[0]?.actions) {
      const setupOnly = stages[0].actions.filter((a) => a.type === 'clearWorkspace');
      if (setupOnly.length > 0) applyActions(workspace, setupOnly);
    }
    requestAnimationFrame(() =>
      frameWorkspaceSafely(workspace, { isToolboxCollapsed, isCodePanelOpen })
    );
  }, [workspace, tutorial, isToolboxCollapsed, isCodePanelOpen]);

  useEffect(() => {
    const handleKeyPress = (event) => {
      if (
        event.target &&
        (event.target.tagName === 'INPUT' ||
          event.target.tagName === 'TEXTAREA' ||
          event.target.isContentEditable)
      ) {
        return;
      }
      if (event.key === 'n' || event.key === 'N') {
        if (hasNext) handleNext();
        else handleFinish();
      } else if (event.key === 'p' || event.key === 'P') {
        handleBack();
      } else if (event.key === 'Escape' && !showCompletion) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [currentStageIndex, hasNext, hasPrevious, showCompletion]);

  useEffect(() => {
    const lastAction = currentStage?.actions?.[currentStage.actions.length - 1];
    if (!workspace || !lastAction || lastAction.type !== 'addBlock' || !lastAction.blockXml) {
      return undefined;
    }
    const match = lastAction.blockXml.match(/id="([^"]+)"/);
    const blockId = match ? match[1] : null;
    if (!blockId) return undefined;

    let clearHighlightTimer = null;
    const addHighlightTimer = setTimeout(() => {
      const block = workspace.getBlockById(blockId);
      const blockSvg = block?.getSvgRoot();
      if (blockSvg) {
        blockSvg.classList.add('tutorial-highlight');
        clearHighlightTimer = setTimeout(() => {
          blockSvg.classList.remove('tutorial-highlight');
        }, 1800);
      }
    }, 100);

    return () => {
      clearTimeout(addHighlightTimer);
      clearTimeout(clearHighlightTimer);
    };
  }, [currentStageIndex, workspace, currentStage]);

  useEffect(() => {
    if (!workspace || !currentStage) return undefined;
    const lang = tutorial?.language || 'python';
    const evaluateStage = () => {
      const result = checkWorkspaceStageCompletion(workspace, currentStage, lang);
      setStageCheck((prev) => {
        if (!prev.ready && result.ready && result.targetBlockType) {
          playSuccessChime();
        }
        return result;
      });

      document.querySelectorAll('.tutorial-target-category').forEach((el) => {
        el.classList.remove('tutorial-target-category');
      });
      if (result.categoryName) {
        const labels = document.querySelectorAll('.blocklyTreeLabel, .blocklyToolboxCategoryLabel');
        labels.forEach((lbl) => {
          if (lbl.textContent?.trim() === result.categoryName) {
            lbl.closest('.blocklyTreeRow, .blocklyToolboxCategory')?.classList.add('tutorial-target-category');
          }
        });
      }
    };

    evaluateStage();
    workspace.addChangeListener(evaluateStage);
    return () => {
      workspace.removeChangeListener(evaluateStage);
      document.querySelectorAll('.tutorial-target-category').forEach((el) => {
        el.classList.remove('tutorial-target-category');
      });
    };
  }, [workspace, currentStage, tutorial?.language]);

  if (!tutorial || stages.length === 0) {
    return null;
  }

  return (
    <>
      <AnimatePresence mode="wait">
        {isCompact ? (
          /* Compact Docked Tutorial Bar */
          <motion.div
            key="compact"
            className="walkthrough-compact-bar"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2 }}
          >
            <button
              type="button"
              className="compact-info"
              onClick={() => setIsCompact(false)}
              aria-label="Expand walkthrough panel"
            >
              <TutorialsIcon size={16} className="compact-icon" />
              <span className="compact-title">{tutorial.title}</span>
              <span className="compact-step-pill">
                Step {currentStageIndex + 1} of {stages.length}
              </span>
            </button>

            <div className="compact-actions">
              {hasPrevious && (
                <button onClick={handleBack} className="compact-btn" title="Previous Step (P)">
                  <ArrowLeftIcon size={14} />
                </button>
              )}
              {hasNext ? (
                <button onClick={handleNext} className="compact-btn primary" title="Next Step (N)">
                  <span>Next</span>
                  <ArrowRightIcon size={14} />
                </button>
              ) : (
                <button onClick={handleFinish} className="compact-btn finish" title="Finish Tutorial">
                  <CheckIcon size={14} />
                  <span>Finish</span>
                </button>
              )}
              <button
                onClick={() => setIsCompact(false)}
                className="compact-btn"
                title="Expand Tutorial Panel"
              >
                <ExpandModalIcon size={14} />
              </button>
              <button onClick={onClose} className="compact-btn close" title="Exit Tutorial (Esc)">
                <CloseIcon size={14} />
              </button>
            </div>
          </motion.div>
        ) : (
          /* Full Docked Guided Walkthrough Panel */
          <motion.div
            key="full-panel"
            className="walkthrough-guide-panel"
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.98 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            role="dialog"
            aria-modal="false"
            aria-labelledby="walkthrough-title"
          >
            {/* Header */}
            <div className="walkthrough-header">
              <div className="walkthrough-title-wrap">
                <div className="walkthrough-badge">
                  <TutorialsIcon size={15} />
                  <span>Guided Tutorial</span>
                </div>
                <h3 id="walkthrough-title" className="walkthrough-title">
                  {tutorial.title}
                </h3>
              </div>

              <div className="walkthrough-window-controls">
                <button
                  onClick={() => setIsCompact(true)}
                  className="walkthrough-ctrl-icon-btn"
                  title="Minimize to Compact Bar"
                  aria-label="Minimize"
                >
                  <MinusIcon size={15} />
                </button>
                <button
                  onClick={onClose}
                  className="walkthrough-ctrl-icon-btn close"
                  title="Exit Tutorial (Esc)"
                  aria-label="Close"
                >
                  <CloseIcon size={15} />
                </button>
              </div>
            </div>

            {/* Stage Progress Bar & Dots */}
            <div className="walkthrough-stage-tracker">
              <div className="walkthrough-progress-meta">
                <span className="walkthrough-step-counter">
                  Step <strong>{currentStageIndex + 1}</strong> of <strong>{stages.length}</strong>
                </span>
                <span className="walkthrough-pct-counter">{progressPercent}% complete</span>
              </div>

              <div className="walkthrough-progress-track">
                <div
                  className="walkthrough-progress-fill"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* Stage Step Indicator Dots */}
              <div className="walkthrough-step-dots">
                {stages.map((_, idx) => (
                  <div
                    key={idx}
                    className={`walkthrough-step-dot ${
                      idx === currentStageIndex ? 'active' : idx < currentStageIndex ? 'completed' : ''
                    }`}
                  />
                ))}
              </div>

              {stageCheck.targetBlockType && (
                <div className={`walkthrough-readiness-pill ${stageCheck.ready ? 'ready' : ''}`}>
                  <CheckCircleIcon size={13} />
                  <span>
                    {stageCheck.ready
                      ? `Canvas verified: ${stageCheck.targetBlockType}`
                      : `Toolbox Category: ${stageCheck.categoryName || 'Blocks'}`}
                  </span>
                </div>
              )}
            </div>

            {/* Walkthrough Step Body */}
            <div className="walkthrough-body">
              <TutorialStep stage={currentStage} />
              {stepHintBanner && (
                <div className="walkthrough-step-nudge" role="status">
                  {stepHintBanner}
                </div>
              )}
            </div>

            {/* Controls Footer */}
            <div className="walkthrough-footer">
              <TutorialControls
                onNext={handleNext}
                onBack={handleBack}
                onGuideMe={currentStage?.actions?.some((a) => a.type !== 'clearWorkspace') ? handleGuideMe : null}
                onFinish={handleFinish}
                hasNext={hasNext}
                hasPrevious={hasPrevious}
                stepReady={!stageCheck.targetBlockType || stageCheck.ready}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tutorial Completion Modal (Native Top-Layer Dialog) */}
      <dialog
        ref={completionDialogRef}
        closedby="any"
        aria-labelledby="tutorial-completion-title"
        className="native-modal-dialog walkthrough-completion-modal"
      >
        <div className="completion-icon-wrap" aria-hidden="true">
          <CheckCircleIcon size={28} />
        </div>
        <h1 id="tutorial-completion-title">Tutorial Completed</h1>
        <p className="completion-subtitle">
          You have successfully completed all steps in <strong>{tutorial.title}</strong>.
        </p>

        <div className="completion-summary-card">
          <h2>Key Takeaways</h2>
          <ul>
            {stages.map((stg, i) => (
              <li key={i}>
                <CheckIcon size={14} className="summary-check-icon" />
                <span>{stg.title}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="completion-actions">
          <button
            type="button"
            className="completion-btn secondary"
            onClick={() => {
              setShowCompletion(false);
              onClose();
            }}
          >
            <CodeIcon size={15} />
            <span>Return to Workspace</span>
          </button>
          <button
            type="button"
            className="completion-btn primary"
            onClick={() => {
              setShowCompletion(false);
              onClose();
              onExploreMore?.();
            }}
          >
            <span>Open Next Tutorial</span>
            <ArrowRightIcon size={15} />
          </button>
        </div>
      </dialog>
    </>
  );
};

export default TutorialController;


