import React, { useMemo, useState } from 'react';
import {
  CloseIcon,
  HeroRunPlayIcon,
  AwardIcon,
  TutorialsIcon,
} from '../components/icons/StudioIcons';
import { CHALLENGE_PACKS } from './packs/puzzlePacks';
import { loadChallengeProgress } from './challengeEngine';
import { useModalDialog } from '../utils/useModalDialog';
import './ChallengeHubModal.css';

function LevelPreviewThumb({ level, accent }) {
  const kind = level?.kind || 'maze';
  const maze = level?.stageContext?.maze;
  const pilot = level?.stageContext?.pilot;
  const segments = level?.targetSegments;
  const pitches = level?.expectedPitches;

  if (kind === 'maze' && maze) {
    const cellW = 112 / Math.max(1, maze.cols);
    const cellH = 66 / Math.max(1, maze.rows);
    const size = Math.min(cellW, cellH);
    const ox = (120 - size * maze.cols) / 2;
    const oy = (72 - size * maze.rows) / 2;
    const sr = maze.start?.row ?? 0;
    const sc = maze.start?.col ?? 0;

    return (
      <svg viewBox="0 0 120 72" className="level-thumb-svg" aria-hidden="true">
        {Array.from({ length: maze.rows }, (_, r) =>
          Array.from({ length: maze.cols }, (_, c) => {
            const wall = Boolean(maze.walls?.[r]?.[c]);
            return (
              <rect
                key={`${r}-${c}`}
                x={ox + c * size + 1}
                y={oy + r * size + 1}
                width={Math.max(2, size - 2)}
                height={Math.max(2, size - 2)}
                rx={2.5}
                fill={wall ? '#1E293B' : '#334155'}
                stroke={wall ? '#0F172A' : 'rgba(148,163,184,0.35)'}
                strokeWidth="0.8"
              />
            );
          })
        )}
        <circle
          cx={ox + maze.goal.col * size + size / 2}
          cy={oy + maze.goal.row * size + size / 2}
          r={Math.max(2.5, size * 0.24)}
          fill="#10B981"
        />
        <circle
          cx={ox + sc * size + size / 2}
          cy={oy + sr * size + size / 2}
          r={Math.max(2.5, size * 0.24)}
          fill="#60A5FA"
        />
      </svg>
    );
  }

  if (kind === 'turtle' && Array.isArray(segments) && segments.length > 0) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    segments.forEach((s) => {
      minX = Math.min(minX, s.x1, s.x2);
      minY = Math.min(minY, s.y1, s.y2);
      maxX = Math.max(maxX, s.x1, s.x2);
      maxY = Math.max(maxY, s.y1, s.y2);
    });
    const span = Math.max(10, maxX - minX, maxY - minY);
    const scale = 52 / span;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    return (
      <svg viewBox="0 0 120 72" className="level-thumb-svg" aria-hidden="true">
        {segments.map((s, idx) => (
          <line
            key={idx}
            x1={60 + (s.x1 - cx) * scale}
            y1={36 - (s.y1 - cy) * scale}
            x2={60 + (s.x2 - cx) * scale}
            y2={36 - (s.y2 - cy) * scale}
            stroke={accent || '#60A5FA'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ))}
      </svg>
    );
  }

  if (kind === 'pilot' && pilot) {
    return (
      <svg viewBox="0 0 120 72" className="level-thumb-svg" aria-hidden="true">
        {(pilot.walls || []).map((w, idx) => (
          <line
            key={idx}
            x1={10 + w.x1}
            y1={64 - w.y1 * 0.56}
            x2={10 + w.x2}
            y2={64 - w.y2 * 0.56}
            stroke="#F43F5E"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ))}
        {pilot.beacon && (
          <circle cx={10 + pilot.beacon.x} cy={64 - pilot.beacon.y * 0.56} r="4.5" fill="#F59E0B" />
        )}
        <circle
          cx={10 + pilot.goal.x}
          cy={64 - pilot.goal.y * 0.56}
          r="5"
          fill="none"
          stroke="#10B981"
          strokeWidth="2"
        />
        <circle cx={10 + pilot.start.x} cy={64 - pilot.start.y * 0.56} r="4" fill="#38BDF8" />
      </svg>
    );
  }

  const bars = Array.isArray(pitches) && pitches.length > 0 ? pitches : ['C4', 'E4', 'G4', 'C5'];
  const heights = { C4: 18, D4: 24, E4: 30, F4: 35, G4: 40, A4: 46, B4: 50, C5: 56 };
  return (
    <svg viewBox="0 0 120 72" className="level-thumb-svg" aria-hidden="true">
      {bars.slice(0, 8).map((n, idx) => {
        const h = heights[n] || 28;
        const w = 10;
        const step = 96 / Math.max(1, Math.min(bars.length, 8));
        return (
          <rect
            key={idx}
            x={14 + idx * step}
            y={64 - h}
            width={w}
            height={h}
            rx={3}
            fill={idx % 2 === 0 ? accent || '#EC4899' : '#A78BFA'}
          />
        );
      })}
    </svg>
  );
}

export default function ChallengeHubModal({
  initialPackId = null,
  onSelectChallenge,
  onOpenGuidedTutorials,
  onClose,
}) {
  const [selectedPackId, setSelectedPackId] = useState(
    () => initialPackId || CHALLENGE_PACKS[0].id
  );
  const progress = useMemo(() => loadChallengeProgress(), []);

  const dialogRef = useModalDialog({
    isOpen: true,
    onClose,
    allowDismiss: true,
  });

  const activePack =
    CHALLENGE_PACKS.find((p) => p.id === selectedPackId) || CHALLENGE_PACKS[0];

  const stats = useMemo(() => {
    let earnedStars = 0;
    let totalStars = 0;
    let solvedCount = 0;
    let totalLevels = 0;
    CHALLENGE_PACKS.forEach((pack) => {
      pack.levels.forEach((lvl) => {
        totalLevels += 1;
        totalStars += 3;
        const entry = progress[lvl.id];
        if (entry?.solved) solvedCount += 1;
        earnedStars += Number(entry?.stars || 0);
      });
    });
    return { earnedStars, totalStars, solvedCount, totalLevels };
  }, [progress]);

  return (
    <dialog
      ref={dialogRef}
      className="native-modal-dialog challenge-hub-dialog"
      aria-labelledby="challenge-hub-title"
    >
      <div className="challenge-hub-shell">
        <header className="challenge-hub-header">
          <div className="challenge-hub-title-wrap">
            <span className="challenge-hub-eyebrow">CodeAsthram Play Lab · Python &amp; JavaScript</span>
            <h2 id="challenge-hub-title" className="challenge-hub-title">
              Interactive Logic &amp; Visual Missions
            </h2>
          </div>

          <div className="challenge-hub-meta">
            <span className="hub-star-badge" title="Stars earned across all packs">
              ★ {stats.earnedStars} / {stats.totalStars}
            </span>
            <span className="hub-solved-badge">
              {stats.solvedCount} / {stats.totalLevels} Solved
            </span>
            {onOpenGuidedTutorials && (
              <button
                type="button"
                className="hub-walkthrough-btn"
                onClick={onOpenGuidedTutorials}
              >
                <TutorialsIcon size={14} />
                <span>Walkthroughs</span>
              </button>
            )}
            <button
              type="button"
              className="hub-close-btn"
              onClick={onClose}
              aria-label="Close Play Lab"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </header>

        <div className="challenge-packs-strip" role="tablist" aria-label="Puzzle Packs">
          {CHALLENGE_PACKS.map((pack) => {
            const active = pack.id === activePack.id;
            const packSolved = pack.levels.filter((l) => progress[l.id]?.solved).length;
            return (
              <button
                key={pack.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`challenge-pack-tab ${active ? 'is-active' : ''}`}
                style={{ '--pack-accent': pack.accent }}
                onClick={() => setSelectedPackId(pack.id)}
              >
                <span className="pack-tab-name">{pack.title}</span>
                <span className="pack-tab-progress">
                  {packSolved}/{pack.levels.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="challenge-hub-body">
          <div className="challenge-pack-banner" style={{ '--pack-accent': activePack.accent }}>
            <div>
              <span className="pack-concept-pill">{activePack.conceptTag}</span>
              <h3 className="pack-banner-title">{activePack.title}</h3>
              <p className="pack-banner-sub">{activePack.subtitle}</p>
            </div>
            <AwardIcon size={28} />
          </div>

          <div className="challenge-levels-grid">
            {activePack.levels.map((lvl) => {
              const entry = progress[lvl.id];
              const stars = Number(entry?.stars || 0);
              return (
                <button
                  key={lvl.id}
                  type="button"
                  className={`challenge-level-card ${entry?.solved ? 'is-solved' : ''}`}
                  style={{ '--pack-accent': activePack.accent }}
                  onClick={() => onSelectChallenge?.(lvl)}
                >
                  <div className="level-thumb-stage">
                    <LevelPreviewThumb level={lvl} accent={activePack.accent} />
                    <span className="level-num-pill">Level {lvl.levelNumber}</span>
                    <span className="level-stars-pill" aria-label={`${stars} of 3 stars`}>
                      {[1, 2, 3].map((n) => (
                        <span key={n} className={n <= stars ? 'star-lit' : 'star-dim'}>
                          ★
                        </span>
                      ))}
                    </span>
                  </div>
                  <div className="level-card-content">
                    <h4 className="level-card-title">{lvl.title}</h4>
                    <p className="level-card-prompt">{lvl.prompt}</p>
                    <div className="level-card-footer">
                      <span className="level-budget-chip">
                        ≤ {lvl.optimalBlocks} blocks
                      </span>
                      {lvl.starterXml && (
                        <span className="level-starter-chip" title="Prefilled with broken starter code to fix">
                          Fix Bug
                        </span>
                      )}
                      <span className="level-play-cta">
                        <HeroRunPlayIcon size={11} />
                        <span>{entry?.solved ? 'Replay' : lvl.starterXml ? 'Debug' : 'Play'}</span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </dialog>
  );
}
