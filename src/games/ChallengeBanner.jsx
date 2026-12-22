import React, { useEffect, useState } from 'react';
import {
  ArrowRightIcon,
  CloseIcon,
  CodeIcon,
  HeroRunPlayIcon,
} from '../components/icons/StudioIcons';
import './ChallengeBanner.css';

/**
 * Compact Mission deck docked cleanly inside the top of the Stage Inspector
 * with an anchored non-shifting Hint popover so opening hints never crushes
 * or scrolls the Stage canvas beneath it.
 */
export default function ChallengeBanner({
  challenge,
  blockCount = 0,
  result = null,
  hasNext = false,
  onRunChallenge,
  onResetChallenge,
  onClearChallenge,
  onNextLevel,
  onExitChallenge,
  onOpenCodeBridge,
}) {
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setShowHint(false);
  }, [challenge?.id]);

  useEffect(() => {
    if (!showHint) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowHint(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showHint]);

  if (!challenge) return null;

  const overBudget = blockCount > (challenge.optimalBlocks || 99);
  const hasStarterCode = Boolean(challenge.starterXml);

  const handleRunChallenge = undefined; // Canonical Check lives in top Toolbar + Ctrl+Enter
  void handleRunChallenge;
  return (
    <section className="challenge-deck" aria-label="Active challenge mission">
      <div className="challenge-deck-top">
        <div className="challenge-deck-title-row">
          <span className="challenge-level-pill">
            {challenge.packId.toUpperCase()} • L{challenge.levelNumber}
          </span>
          {hasStarterCode && (
            <span
              className="challenge-starter-pill"
              title="Broken starter blocks are preloaded for this Bug Detective mission — spot and fix the bug!"
            >
              Starter Buggy Code
            </span>
          )}
          <strong className="challenge-deck-title">{challenge.title}</strong>
        </div>

        <div className="challenge-deck-actions">
          <span
            className={`challenge-budget-pill ${overBudget ? 'is-over' : 'is-optimal'}`}
            title={`Use <= ${challenge.optimalBlocks} blocks for 3 stars`}
          >
            {blockCount}/{challenge.optimalBlocks} blocks
          </span>
          {hasStarterCode && onResetChallenge && (
            <button
              type="button"
              className="challenge-btn ghost"
              onClick={onResetChallenge}
              title="Restore original broken starter blocks"
              aria-label="Reset starter blocks"
            >
              Reset
            </button>
          )}
          {!hasStarterCode && blockCount > 0 && onClearChallenge && (
            <button
              type="button"
              className="challenge-btn ghost"
              onClick={onClearChallenge}
              title="Clear workspace blocks in this level"
              aria-label="Clear level blocks"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className={`challenge-btn ghost ${showHint ? 'is-active' : ''}`}
            aria-expanded={showHint}
            aria-label={showHint ? 'Hide mission hint' : 'Show mission hint'}
            onClick={() => setShowHint((h) => !h)}
          >
            {showHint ? 'Hide Hint' : 'Hint'}
          </button>
        </div>
      </div>

      <p className="challenge-deck-prompt">{challenge.prompt}</p>

      {showHint && (
        <div className="challenge-hint-popover" role="note" aria-label="Mission hint">
          <div className="challenge-hint-body">
            <strong>Hint:</strong> <span>{challenge.hint}</span>
          </div>
          <button
            type="button"
            className="challenge-hint-close"
            onClick={() => setShowHint(false)}
            aria-label="Dismiss hint"
            title="Dismiss hint (Esc)"
          >
            <CloseIcon size={12} />
          </button>
        </div>
      )}

      {result && (
        <div className={`challenge-result-strip ${result.passed ? 'is-win' : 'is-retry'}`}>
          <div className="challenge-result-msg">
            {result.passed && (
              <span className="challenge-win-stars" aria-label={`${result.stars} stars earned`}>
                {[1, 2, 3].map((n) => (
                  <span key={n} className={n <= result.stars ? 'star-lit' : 'star-dim'}>
                    ★
                  </span>
                ))}
              </span>
            )}
            <span>{result.feedback}</span>
          </div>

          <div className="challenge-result-cta">
            {result.passed && onOpenCodeBridge && (
              <button type="button" className="challenge-btn ghost" onClick={onOpenCodeBridge}>
                <CodeIcon size={13} />
                <span>Code</span>
              </button>
            )}
            {result.passed && hasNext && (
              <button type="button" className="challenge-btn win" onClick={onNextLevel}>
                <span>Next</span>
                <ArrowRightIcon size={13} />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
