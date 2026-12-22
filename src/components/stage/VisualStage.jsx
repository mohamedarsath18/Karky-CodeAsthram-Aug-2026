import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftIcon,
  HeroRunPlayIcon,
  PauseIcon,
  StepOverIcon,
  RedoIcon,
} from '../icons/StudioIcons';
import { playSynthTone } from '../../engine/soundSynth';
import { resolveMazeDisplayState, resolvePilotDisplayState } from './stageDefaults';
import MemoryBoard from '../debugger/MemoryBoard';
import './VisualStage.css';

const NOTE_LANES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngleDeg(a, b, t) {
  const diff = ((((b - a) % 360) + 540) % 360) - 180;
  return a + diff * t;
}

function formatInputLabel(prompt = '') {
  return String(prompt || 'Input')
    .replace(/^enter\s+(?:the\s+)?(?:number\s+of\s+)?/i, '')
    .replace(/[:?\s]+$/g, '')
    .trim() || 'Input';
}

/**
 * Unified interactive HiDPI Canvas renderer providing smooth step-by-step
 * rAF-tweened motion across EVERY lab activity:
 * Maze, Turtle, Angle Pilot, Music Sequencer, Sorting Bars, Science Labs, and Loop/Memory Trace.
 */
export default function VisualStage({
  session,
  stageMeta = null,
  challengeConfig = null,
  onRunStage,
  onRequestConsoleInputs,
  onPreviewSampleStage,
  onHighlightCodeLine,
  onHighlightStageLine,
  isPlaying: externalPlaying,
  isChallengeMode = false,
}) {
  const canvasRef = useRef(null);
  const [frameIndex, setFrameIndex] = useState(0);
  const [tweenProgress, setTweenProgress] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [canvasLayoutTick, setCanvasLayoutTick] = useState(0);
  const lastSoundStepRef = useRef(-1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      setCanvasLayoutTick((n) => (n + 1) % 10000);
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  const frames = session?.frames || [];
  const activeFrame = frames[frameIndex] || frames[frames.length - 1] || null;
  const previousFrame = frameIndex > 0 ? frames[frameIndex - 1] : null;
  const detectedKind =
    challengeConfig?.kind || session?.detectedKind || stageMeta?.kind || (challengeConfig?.maze ? 'maze' : 'turtle');
  const simKind = session?.simulationKind || (stageMeta?.kind === 'science' ? stageMeta.domain : null);

  const stepDurationMs = useMemo(() => {
    const baseMs = detectedKind === 'music' ? 380 : detectedKind === 'sort' ? 420 : 460;
    return Math.max(90, Math.round(baseMs / speed));
  }, [detectedKind, speed]);

  useEffect(() => {
    setFrameIndex(0);
    lastSoundStepRef.current = -1;
    if (frames.length > 1) {
      setTweenProgress(0);
      setIsPlaying(true);
    } else {
      setTweenProgress(1);
      setIsPlaying(false);
    }
  }, [session, frames.length]);

  useEffect(() => {
    if (typeof externalPlaying === 'boolean') setIsPlaying(externalPlaying);
  }, [externalPlaying]);

  useEffect(() => {
    if (!isPlaying || frames.length <= 1) {
      setTweenProgress(1);
      return undefined;
    }

    let rafId = null;
    const startTs = performance.now();

    const tick = (now) => {
      const elapsed = now - startTs;
      const ratio = Math.min(1, elapsed / stepDurationMs);
      setTweenProgress(easeOutCubic(ratio));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (frameIndex < frames.length - 1) {
        setTweenProgress(0);
        setFrameIndex((prev) => prev + 1);
      } else {
        setIsPlaying(false);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isPlaying, frameIndex, frames.length, stepDurationMs]);

  useEffect(() => {
    if (onHighlightStageLine) {
      onHighlightStageLine(activeFrame?.line || null);
    }
    if (activeFrame?.codeLine && onHighlightCodeLine) {
      onHighlightCodeLine(activeFrame.codeLine, { focusBlock: false });
    }
  }, [activeFrame?.step, activeFrame?.line, activeFrame?.codeLine, onHighlightCodeLine, onHighlightStageLine]);

  useEffect(() => {
    if (!activeFrame?.note || activeFrame.note.isRest) return;
    if (lastSoundStepRef.current === activeFrame.step) return;
    lastSoundStepRef.current = activeFrame.step;
    playSynthTone(activeFrame.note.pitch, activeFrame.note.beats, { muted: isMuted });
  }, [activeFrame, isMuted]);

  const themeColors = useMemo(() => {
    const isDark =
      typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      isDark,
      bg: isDark ? '#111827' : '#F4F7FC',
      grid: isDark ? 'rgba(186, 204, 232, 0.14)' : 'rgba(59, 91, 219, 0.12)',
      axis: isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(100, 116, 139, 0.34)',
      text: isDark ? '#E2E8F0' : '#1E293B',
      muted: isDark ? '#94A3B8' : '#64748B',
      wallFill: isDark ? '#1A2232' : '#CBD5E1',
      wallStroke: isDark ? 'rgba(15, 23, 42, 0.85)' : '#94A3B8',
      pathFill: isDark ? '#2B3B59' : '#FFFFFF',
      tile: isDark ? '#1E293B' : '#FFFFFF',
      pathStroke: isDark ? 'rgba(96, 141, 242, 0.45)' : 'rgba(59, 91, 219, 0.28)',
    };
  }, [session, showGrid]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(240, Math.round(rect.width || 380));
    const cssH = Math.max(165, Math.round(rect.height || 215));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = themeColors.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    const t = tweenProgress;

    // 1) MAZE MODE RENDERER
    if (detectedKind === 'maze') {
      const maze = resolveMazeDisplayState(activeFrame?.maze || challengeConfig?.maze);
      const prevMaze = resolveMazeDisplayState(previousFrame?.maze || challengeConfig?.maze);
      const cellSize = Math.floor(Math.min((cssW - 32) / maze.cols, (cssH - 24) / maze.rows));
      const ox = Math.floor((cssW - cellSize * maze.cols) / 2);
      const oy = Math.floor((cssH - cellSize * maze.rows) / 2);

      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          const x = ox + c * cellSize;
          const y = oy + r * cellSize;
          const isWall = Boolean(maze.walls?.[r]?.[c]);

          drawRoundedRect(ctx, x + 2, y + 2, cellSize - 4, cellSize - 4, 8);
          ctx.fillStyle = isWall ? themeColors.wallFill : themeColors.pathFill;
          ctx.fill();
          ctx.strokeStyle = isWall ? themeColors.wallStroke : themeColors.pathStroke;
          ctx.lineWidth = isWall ? 1 : 1.4;
          ctx.stroke();

          if (isWall) {
            ctx.strokeStyle = themeColors.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.12)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x + 9, y + 9);
            ctx.lineTo(x + cellSize - 9, y + cellSize - 9);
            ctx.moveTo(x + cellSize - 9, y + 9);
            ctx.lineTo(x + 9, y + cellSize - 9);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(x + cellSize / 2, y + cellSize / 2, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = themeColors.isDark ? 'rgba(148,163,184,0.32)' : 'rgba(59,91,219,0.22)';
            ctx.fill();
          }
        }
      }

      const sx = ox + (maze.start?.col ?? maze.col) * cellSize + cellSize / 2;
      const sy = oy + (maze.start?.row ?? maze.row) * cellSize + cellSize / 2;
      ctx.beginPath();
      ctx.arc(sx, sy, cellSize * 0.24, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      const interpCol = previousFrame ? lerp(prevMaze.col, maze.col, t) : maze.col;
      const interpRow = previousFrame ? lerp(prevMaze.row, maze.row, t) : maze.row;
      const interpDeg = previousFrame
        ? lerpAngleDeg((prevMaze.dir % 4) * 90, (maze.dir % 4) * 90, t)
        : (maze.dir % 4) * 90;

      if (Array.isArray(maze.trail) && maze.trail.length > 1) {
        ctx.strokeStyle = '#60A5FA';
        ctx.lineWidth = Math.max(3, cellSize * 0.12);
        ctx.lineCap = 'round';
        ctx.beginPath();
        maze.trail.slice(0, -1).forEach((pt, idx) => {
          const px = ox + pt.col * cellSize + cellSize / 2;
          const py = oy + pt.row * cellSize + cellSize / 2;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.lineTo(ox + interpCol * cellSize + cellSize / 2, oy + interpRow * cellSize + cellSize / 2);
        ctx.stroke();
      }

      const gx = ox + maze.goal.col * cellSize + cellSize / 2;
      const gy = oy + maze.goal.row * cellSize + cellSize / 2;
      ctx.beginPath();
      ctx.arc(gx, gy, cellSize * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.24)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx, gy, cellSize * 0.17, 0, Math.PI * 2);
      ctx.fillStyle = '#10B981';
      ctx.fill();

      const rx = ox + interpCol * cellSize + cellSize / 2;
      const ry = oy + interpRow * cellSize + cellSize / 2;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate((interpDeg * Math.PI) / 180);
      if (maze.bumped) {
        ctx.beginPath();
        ctx.arc(0, 0, cellSize * 0.38, 0, Math.PI * 2);
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#3B5BDB';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cellSize * 0.24, 0);
      ctx.lineTo(-cellSize * 0.15, -cellSize * 0.18);
      ctx.lineTo(-cellSize * 0.08, 0);
      ctx.lineTo(-cellSize * 0.15, cellSize * 0.18);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();
      return;
    }

    // 2) PILOT VECTOR MODE
    if (detectedKind === 'pilot') {
      const pilot = resolvePilotDisplayState(activeFrame?.pilot || challengeConfig?.pilot);
      const prevPilot = resolvePilotDisplayState(previousFrame?.pilot || challengeConfig?.pilot);
      const pad = 20;
      const gw = cssW - pad * 2;
      const gh = cssH - pad * 2;
      const toPx = (x, y) => ({
        px: pad + (x / 100) * gw,
        py: cssH - pad - (y / 100) * gh,
      });

      if (showGrid) {
        ctx.strokeStyle = themeColors.grid;
        ctx.lineWidth = 1;
        for (let g = 0; g <= 100; g += 20) {
          const p1 = toPx(g, 0);
          const p2 = toPx(g, 100);
          ctx.beginPath();
          ctx.moveTo(p1.px, p1.py);
          ctx.lineTo(p2.px, p2.py);
          ctx.stroke();

          const h1 = toPx(0, g);
          const h2 = toPx(100, g);
          ctx.beginPath();
          ctx.moveTo(h1.px, h1.py);
          ctx.lineTo(h2.px, h2.py);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      (pilot.walls || []).forEach((w) => {
        const a = toPx(w.x1, w.y1);
        const b = toPx(w.x2, w.y2);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      });

      if (pilot.beacon && !pilot.hasBeacon) {
        const bp = toPx(pilot.beacon.x, pilot.beacon.y);
        ctx.beginPath();
        ctx.arc(bp.px, bp.py, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#F59E0B';
        ctx.fill();
      }

      const gp = toPx(pilot.goal.x, pilot.goal.y);
      ctx.beginPath();
      ctx.arc(gp.px, gp.py, 12, 0, Math.PI * 2);
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 3;
      ctx.stroke();

      const interpX = previousFrame ? lerp(prevPilot.x, pilot.x, t) : pilot.x;
      const interpY = previousFrame ? lerp(prevPilot.y, pilot.y, t) : pilot.y;
      const interpHeading = previousFrame
        ? lerpAngleDeg(prevPilot.heading, pilot.heading, t)
        : pilot.heading;

      if (pilot.trail?.length > 1) {
        ctx.strokeStyle = '#60A5FA';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        pilot.trail.slice(0, -1).forEach((pt, idx) => {
          const p = toPx(pt.x, pt.y);
          if (idx === 0) ctx.moveTo(p.px, p.py);
          else ctx.lineTo(p.px, p.py);
        });
        const curPt = toPx(interpX, interpY);
        ctx.lineTo(curPt.px, curPt.py);
        ctx.stroke();
      }

      const dp = toPx(interpX, interpY);
      ctx.save();
      ctx.translate(dp.px, dp.py);
      ctx.rotate(-(interpHeading * Math.PI) / 180);
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-9, -8);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-9, 8);
      ctx.closePath();
      ctx.fillStyle = pilot.crashed ? '#EF4444' : '#0F9488';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 3) MUSIC SEQUENCER MODE (smooth sweeping golden beat playhead + pulsing active note)
    if (detectedKind === 'music') {
      const notes = session?.finalState?.notes || [];
      const pad = 18;
      const leftPad = pad + 34;
      const laneAreaW = cssW - leftPad - pad;
      const laneH = (cssH - pad * 2) / NOTE_LANES.length;
      const totalBeats = Math.max(
        1,
        notes.reduce((sum, n) => sum + (n.beats || 1), 0)
      );

      NOTE_LANES.forEach((label, idx) => {
        const y = pad + (NOTE_LANES.length - 1 - idx) * laneH;
        ctx.fillStyle = themeColors.grid;
        ctx.fillRect(leftPad, y + laneH * 0.45, laneAreaW, 2);
        ctx.fillStyle = themeColors.muted;
        ctx.font = '700 11px monospace';
        ctx.fillText(label, pad, y + laneH * 0.58);
      });

      const activeNote = activeFrame?.note;
      notes.forEach((n) => {
        if (n.isRest) return;
        const laneIdx = Math.max(0, NOTE_LANES.indexOf(n.pitch));
        const x = leftPad + ((n.beatStart ?? 0) / totalBeats) * laneAreaW;
        const w = Math.max(12, ((n.beats || 1) / totalBeats) * laneAreaW - 4);
        const y = pad + (NOTE_LANES.length - 1 - laneIdx) * laneH + 4;
        const isCurrent = activeNote && activeNote.beatStart === n.beatStart;
        const lift = isCurrent ? Math.sin(t * Math.PI) * 3 : 0;

        drawRoundedRect(ctx, x, y - lift, w, Math.max(12, laneH - 8) + lift * 0.5, 6);
        ctx.fillStyle = isCurrent ? '#F59E0B' : '#EC4899';
        ctx.fill();
      });

      if (activeNote) {
        const beatPos = lerp(activeNote.beatStart ?? 0, activeNote.beatEnd ?? 1, t);
        const playheadX = leftPad + (beatPos / totalBeats) * laneAreaW;
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(playheadX, pad - 4);
        ctx.lineTo(playheadX, cssH - pad + 4);
        ctx.stroke();
      }
      return;
    }

    // 4) SORTING BAR VISUALIZER MODE (smooth bar height tween + swap & sorted highlighting)
    if (detectedKind === 'sort' && activeFrame?.sortSnapshot?.values?.length) {
      const vals = activeFrame.sortSnapshot.values;
      const prevVals = previousFrame?.sortSnapshot?.values || vals;
      const activeIndices = activeFrame.sortSnapshot.activeIndices || [];
      const sortedFrom = activeFrame.sortSnapshot.sortedFrom ?? vals.length;
      const maxVal = Math.max(1, ...vals.map((v) => Math.abs(v)));
      const pad = 22;
      const barW = Math.min(46, (cssW - pad * 2) / vals.length - 6);
      const startX = (cssW - vals.length * (barW + 6)) / 2;

      vals.forEach((v, idx) => {
        const prevV = prevVals[idx] !== undefined ? prevVals[idx] : v;
        const interpVal = lerp(Math.abs(prevV), Math.abs(v), t);
        const h = Math.max(14, (interpVal / maxVal) * (cssH - 68));
        const x = startX + idx * (barW + 6);
        const y = cssH - 32 - h;
        const isSwapping = activeIndices.includes(idx);
        const isSorted = idx >= sortedFrom;

        drawRoundedRect(ctx, x, y, barW, h, 6);
        ctx.fillStyle = isSwapping ? '#F59E0B' : isSorted ? '#10B981' : '#3B5BDB';
        ctx.fill();
        ctx.fillStyle = themeColors.text;
        ctx.font = '700 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(v), x + barW / 2, cssH - 14);
      });
      return;
    }

    // 5) INTERACTIVE SCIENCE SIMULATOR CANVAS (Rocket, Aquarium, Guitar, Magic Square)
    if (detectedKind === 'science' && simKind) {
      const vars = activeFrame?.variables || {};
      const prevVars = previousFrame?.variables || vars;

      if (simKind === 'rocket') {
        const safeNum = (raw, fallback) => {
          if (raw === null || raw === undefined || raw === '' || raw === 'None') return fallback;
          const v = Number(raw);
          return Number.isFinite(v) ? v : fallback;
        };
        const a = safeNum(vars.a, 5);
        const b = safeNum(vars.b, 3);
        const c = safeNum(vars.c, 2);
        const maxTime = Math.max(
          4,
          ...frames.map((f) => safeNum(f.variables?.time, 0))
        );
        const hasTelemetry =
          vars.time !== undefined &&
          vars.time !== 'None' &&
          Number.isFinite(Number(vars.time));
        const curT = safeNum(vars.time, 0);
        const curH = safeNum(vars.height, c);
        const prevH = safeNum(prevVars.height, curH);
        const prevT = safeNum(prevVars.time, curT);
        const maxH = Math.max(30, a * maxTime * maxTime + b * maxTime + c, curH);
        const interpH = lerp(prevH, curH, t);
        const interpT = lerp(prevT, curT, t);

        const padX = 36;
        const padY = 26;
        const plotW = cssW - padX * 2;
        const plotH = cssH - padY * 2;

        // Ground & altitude grid
        ctx.strokeStyle = themeColors.axis;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX, cssH - padY);
        ctx.lineTo(cssW - padX, cssH - padY);
        ctx.stroke();

        // Parabolic guide curve
        ctx.strokeStyle = themeColors.grid;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        for (let step = 0; step <= 24; step++) {
          const tt = (step / 24) * maxTime;
          const hh = a * tt * tt + b * tt + c;
          const px = padX + (tt / maxTime) * plotW;
          const py = cssH - padY - (hh / maxH) * plotH;
          if (step === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated flight trail
        ctx.strokeStyle = '#3B5BDB';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let step = 0; step <= 24; step++) {
          const tt = (step / 24) * Math.min(maxTime, interpT);
          const hh = a * tt * tt + b * tt + c;
          const px = padX + (tt / maxTime) * plotW;
          const py = cssH - padY - (hh / maxH) * plotH;
          if (step === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Rocket sprite with flame
        const rx = padX + (Math.min(maxTime, interpT) / maxTime) * plotW;
        const ry = cssH - padY - (Math.min(maxH, interpH) / maxH) * plotH;
        ctx.beginPath();
        ctx.moveTo(rx - 5, ry + 10);
        ctx.lineTo(rx, ry + 20 + Math.sin(t * Math.PI) * 5);
        ctx.lineTo(rx + 5, ry + 10);
        ctx.fillStyle = '#F59E0B';
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(rx, ry - 12);
        ctx.lineTo(rx + 7, ry + 8);
        ctx.lineTo(rx - 7, ry + 8);
        ctx.closePath();
        ctx.fillStyle = '#EC4899';
        ctx.fill();

        ctx.fillStyle = themeColors.text;
        ctx.font = '700 11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          hasTelemetry ? `t=${curT}s • h=${Math.round(curH)}m` : 'Initializing rocket telemetry…',
          padX + 4,
          20
        );
        return;
      }

      if (simKind === 'guitar') {
        const safeNum = (raw, fallback) => {
          if (raw === null || raw === undefined || raw === '' || raw === 'None') return fallback;
          const v = Number(raw);
          return Number.isFinite(v) ? v : fallback;
        };
        const n = Math.max(1, safeNum(vars.n, 1));
        const amp = Math.cos(t * Math.PI * 2) * 28;
        const midY = cssH / 2;
        ctx.strokeStyle = themeColors.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(24, midY);
        ctx.lineTo(cssW - 24, midY);
        ctx.stroke();

        ctx.strokeStyle = '#3B5BDB';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const norm = i / 60;
          const px = 24 + norm * (cssW - 48);
          const py = midY - Math.sin(n * Math.PI * norm) * amp;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.fillStyle = themeColors.text;
        ctx.font = '700 12px monospace';
        ctx.fillText(`Harmonic n=${n} • ${vars.frequency && vars.frequency !== 'None' ? vars.frequency : '--'} Hz`, 24, 24);
        return;
      }

      if (simKind === 'aquarium') {
        const safeNum = (raw, fallback) => {
          if (raw === null || raw === undefined || raw === '' || raw === 'None') return fallback;
          const v = Number(raw);
          return Number.isFinite(v) ? v : fallback;
        };
        const fishCount = Math.min(8, Math.max(0, safeNum(vars.fish, 0)));
        const plantsCount = Math.min(8, Math.max(0, safeNum(vars.plants, 0)));
        ctx.fillStyle = themeColors.isDark ? 'rgba(14, 116, 144, 0.28)' : 'rgba(56, 189, 248, 0.18)';
        drawRoundedRect(ctx, 18, 18, cssW - 36, cssH - 36, 12);
        ctx.fill();

        for (let p = 0; p < plantsCount; p++) {
          const px = 40 + (p / Math.max(1, plantsCount)) * (cssW - 80);
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, cssH - 22);
          ctx.quadraticCurveTo(px + Math.sin(t * Math.PI + p) * 8, cssH - 55, px, cssH - 82);
          ctx.stroke();
        }

        for (let f = 0; f < fishCount; f++) {
          const fx = 55 + ((f * 52 + (frameIndex + t) * 28) % (cssW - 110));
          const fy = 55 + ((f * 31) % (cssH - 110)) + Math.sin(t * Math.PI * 2 + f) * 5;
          ctx.beginPath();
          ctx.ellipse(fx, fy, 11, 6, 0, 0, Math.PI * 2);
          ctx.fillStyle = f % 2 === 0 ? '#F59E0B' : '#3B5BDB';
          ctx.fill();
        }
        const pumpsCount = Math.max(0, safeNum(vars.pumps ?? vars.oxygen_pumps, 0));
        const reqSupport = Math.max(0, safeNum(vars.required_support, Math.floor(fishCount / 2)));
        const ready = fishCount > 0;
        const balanced = ready && plantsCount >= reqSupport && pumpsCount >= reqSupport;
        ctx.fillStyle = themeColors.text;
        ctx.font = '700 11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          ready
            ? `Fish:${fishCount}  Plants:${plantsCount}  Pumps:${pumpsCount}  • ${balanced ? 'Balanced' : 'Check support'}`
            : 'Initializing aquarium inputs…',
          26,
          34
        );
        return;
      }

      // Magic Square fallback grid animation
      const cell = Math.min(46, Math.floor((cssH - 44) / 3));
      const ox = (cssW - cell * 3) / 2;
      const oy = (cssH - cell * 3) / 2;
      const nums = String(vars.grid || '').match(/-?\d+/g) || [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const idx = r * 3 + c;
          const active = idx <= frameIndex;
          const cxTile = ox + c * cell;
          const cyTile = oy + r * cell;
          drawRoundedRect(ctx, cxTile + 2, cyTile + 2, cell - 4, cell - 4, 7);
          ctx.fillStyle = active ? 'rgba(16, 185, 129, 0.22)' : themeColors.tile;
          ctx.fill();
          ctx.strokeStyle = active ? '#10B981' : themeColors.pathStroke;
          ctx.stroke();
          if (nums[idx]) {
            ctx.fillStyle = themeColors.text;
            ctx.font = '700 13px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(nums[idx], cxTile + cell / 2, cyTile + cell / 2 + 5);
          }
        }
      }
      return;
    }

    // 6) GENERAL LOOPS / MEMORY FLOW STEP STAGE
    if (detectedKind === 'memory' && frames.length > 0) {
      const progress = frames.length > 1 ? lerp(Math.max(0, frameIndex - 1), frameIndex, t) / (frames.length - 1) : 1;
      const barW = cssW - 48;
      drawRoundedRect(ctx, 24, cssH / 2 - 8, barW, 16, 999);
      ctx.fillStyle = themeColors.grid;
      ctx.fill();
      drawRoundedRect(ctx, 24, cssH / 2 - 8, Math.max(18, barW * progress), 16, 999);
      ctx.fillStyle = '#3B5BDB';
      ctx.fill();
      ctx.fillStyle = themeColors.text;
      ctx.font = '700 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(activeFrame?.actionLabel || 'Step Ready', cssW / 2, cssH / 2 - 22);
      return;
    }

    // 7) DEFAULT / TURTLE CANVAS MODE
    const cx = cssW / 2;
    const cy = cssH / 2;
    if (showGrid) {
      ctx.strokeStyle = themeColors.grid;
      ctx.lineWidth = 1;
      for (let gx = cx % 30; gx < cssW; gx += 30) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, cssH);
        ctx.stroke();
      }
      for (let gy = cy % 30; gy < cssH; gy += 30) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(cssW, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = themeColors.axis;
      ctx.beginPath();
      ctx.moveTo(cx, 8);
      ctx.lineTo(cx, cssH - 8);
      ctx.moveTo(8, cy);
      ctx.lineTo(cssW - 8, cy);
      ctx.stroke();
    }

    const ghostSegs = challengeConfig?.targetSegments || [];
    if (ghostSegs.length > 0) {
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = themeColors.isDark ? 'rgba(139, 164, 255, 0.38)' : 'rgba(59, 91, 219, 0.28)';
      ctx.lineWidth = 4;
      ghostSegs.forEach((seg) => {
        ctx.beginPath();
        ctx.moveTo(cx + seg.x1, cy - seg.y1);
        ctx.lineTo(cx + seg.x2, cy - seg.y2);
        ctx.stroke();
      });
      ctx.restore();
    }

    (activeFrame?.fills || []).forEach((poly) => {
      if (poly.points.length < 3) return;
      ctx.beginPath();
      poly.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(cx + pt.x, cy - pt.y);
        else ctx.lineTo(cx + pt.x, cy - pt.y);
      });
      ctx.closePath();
      ctx.fillStyle = poly.color || '#0F9488';
      ctx.globalAlpha = 0.28;
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    const lines = activeFrame?.lines || [];
    const prevLineCount = previousFrame?.lines?.length || 0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    lines.forEach((line, idx) => {
      const isNewSeg = idx >= prevLineCount && t < 1;
      const x2 = isNewSeg ? lerp(line.x1, line.x2, t) : line.x2;
      const y2 = isNewSeg ? lerp(line.y1, line.y2, t) : line.y2;
      ctx.strokeStyle = line.color || '#3B5BDB';
      ctx.lineWidth = line.width || 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + line.x1, cy - line.y1);
      ctx.lineTo(cx + x2, cy - y2);
      ctx.stroke();
    });

    const curX = activeFrame?.x || 0;
    const curY = activeFrame?.y || 0;
    const curH = activeFrame?.heading || 0;
    const prevX = previousFrame?.x ?? 0;
    const prevY = previousFrame?.y ?? 0;
    const prevH = previousFrame?.heading ?? 0;

    const tx = cx + (previousFrame ? lerp(prevX, curX, t) : curX);
    const ty = cy - (previousFrame ? lerp(prevY, curY, t) : curY);
    const tHeading = previousFrame ? lerpAngleDeg(prevH, curH, t) : curH;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(-(tHeading * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fillStyle = '#0F9488';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }, [
    activeFrame,
    previousFrame,
    tweenProgress,
    frames,
    frameIndex,
    detectedKind,
    challengeConfig,
    themeColors,
    showGrid,
    session,
    stageMeta,
    simKind,
    canvasLayoutTick,
  ]);

  const activeMetrics = Object.entries(activeFrame?.metrics || {});
  const variableCount = Object.keys(activeFrame?.variables || {}).length;
  const appliedInputs = session?.appliedInputs || [];
  const hasBelowCanvasContent =
    activeMetrics.length > 0 || variableCount > 0 || appliedInputs.length > 0;
  const stepLabel =
    frames.length > 0 && activeFrame?.actionLabel
      ? `${frames.length > 1 ? `${frameIndex + 1}/${frames.length} • ` : ''}${activeFrame.actionLabel}`
      : null;

  if (!isChallengeMode && session?.status === 'needs_inputs') {
    const prompts = session.prompts?.length ? session.prompts : stageMeta?.inputPrompts || [];
    return (
      <div className="visual-stage" key={stageMeta?.domain || 'inputs-gate'}>
        {stageMeta?.learningGoal && (
          <header className="stage-educative-header">
            <div className="stage-educative-top">
              <span className="stage-domain-pill">
                {(stageMeta.domain || detectedKind || 'lab').replace('_', ' ').toUpperCase()}
              </span>
              <strong className="stage-educative-title">{stageMeta.title}</strong>
            </div>
            <p className="stage-educative-goal">{stageMeta.learningGoal}</p>
          </header>
        )}
        <div className="stage-input-gate-card">
          <h4 className="stage-input-gate-title">Interactive Program — Enter Values in Console</h4>
          <p className="stage-input-gate-desc">
            This script asks for interactive values at runtime. Run it in the Console to type your
            answers, then watch the Stage simulate your exact scenario:
          </p>
          {prompts.length > 0 && (
            <ul className="stage-input-prompt-list">
              {prompts.map((promptText, idx) => (
                <li key={`${idx}-${promptText}`}>
                  <span className="stage-input-step-num">{idx + 1}</span>
                  <span>{promptText}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="stage-input-gate-actions">
            <button
              type="button"
              className="stage-ctrl-btn primary"
              onClick={() => onRequestConsoleInputs?.()}
            >
              <HeroRunPlayIcon size={12} />
              <span>Run &amp; Enter Inputs in Console</span>
            </button>
            <button
              type="button"
              className="stage-ctrl-btn"
              onClick={() => onPreviewSampleStage?.()}
            >
              <span>Preview Sample Values</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`visual-stage ${hasBelowCanvasContent ? 'has-below-content' : 'canvas-focused'}`}
      key={stageMeta?.domain || detectedKind}
    >
      {!isChallengeMode && stageMeta?.learningGoal && (
        <header className="stage-educative-header">
          <div className="stage-educative-top">
            <span className="stage-domain-pill">
              {(stageMeta.domain || detectedKind).replace('_', ' ').toUpperCase()}
            </span>
            <strong className="stage-educative-title">{stageMeta.title}</strong>
            {appliedInputs.length > 0 && !session?.usedSampleInputs ? (
              <span
                className="stage-real-inputs-pill"
                title="Simulated using the exact values you entered in Console."
              >
                Your Console inputs
              </span>
            ) : session?.usedSampleInputs ? (
              <span
                className="stage-sample-pill"
                title="Previewed using sample values. Click Run for interactive Console input."
              >
                Sample preview
              </span>
            ) : null}
          </div>
          <p className="stage-educative-goal">{stageMeta.learningGoal}</p>
        </header>
      )}
      <div className="visual-stage-toolbar">
        <div className="stage-playback-group">
          {(!isChallengeMode || frames.length > 1) && (
            <button
              type="button"
              className="stage-ctrl-btn primary"
              onClick={() => {
                if (frames.length <= 1) {
                  onRunStage?.();
                  return;
                }
                if (frameIndex >= frames.length - 1) {
                  setTweenProgress(0);
                  setFrameIndex(0);
                  setIsPlaying(true);
                } else {
                  setIsPlaying((p) => !p);
                }
              }}
              title={frames.length <= 1 ? 'Run on Stage' : isPlaying ? 'Pause' : 'Play Animation'}
            >
              {isPlaying ? <PauseIcon size={13} /> : <HeroRunPlayIcon size={12} />}
              <span>{frames.length <= 1 ? 'Simulate' : isPlaying ? 'Pause' : 'Play'}</span>
            </button>
          )}

          {frames.length > 1 && (
            <>
              <button
                type="button"
                className="stage-ctrl-btn"
                onClick={() => {
                  setIsPlaying(false);
                  setTweenProgress(1);
                  setFrameIndex((p) => Math.max(0, p - 1));
                }}
                disabled={frameIndex <= 0}
                title="Previous Step"
                aria-label="Previous Step"
              >
                <ArrowLeftIcon size={13} />
              </button>
              <button
                type="button"
                className="stage-ctrl-btn"
                onClick={() => {
                  setIsPlaying(false);
                  setTweenProgress(1);
                  setFrameIndex((p) => Math.min(frames.length - 1, p + 1));
                }}
                disabled={frameIndex >= frames.length - 1}
                title="Next Step"
                aria-label="Next Step"
              >
                <StepOverIcon size={13} />
              </button>
              <button
                type="button"
                className="stage-ctrl-btn"
                onClick={() => {
                  lastSoundStepRef.current = -1;
                  setTweenProgress(0);
                  setFrameIndex(0);
                  setIsPlaying(true);
                }}
                title="Replay Step-by-Step"
                aria-label="Replay"
              >
                <RedoIcon size={13} />
              </button>
            </>
          )}
        </div>

        <div className="stage-meta-group">
          <button
            type="button"
            className={`stage-chip-btn ${speed !== 1 ? 'is-on' : ''}`}
            onClick={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : s === 4 ? 0.5 : 1))}
            title="Cycle playback speed (0.5x slow -> 4x fast)"
            aria-label={`Simulation speed ${speed}x`}
          >
            {speed}×
          </button>
          <button
            type="button"
            className={`stage-chip-btn ${showGrid ? 'is-on' : ''}`}
            onClick={() => setShowGrid((g) => !g)}
            title="Toggle coordinate grid"
            aria-label={showGrid ? 'Hide coordinate grid' : 'Show coordinate grid'}
          >
            Grid
          </button>
          <button
            type="button"
            className={`stage-chip-btn ${!isMuted ? 'is-on' : ''}`}
            onClick={() => setIsMuted((m) => !m)}
            title="Toggle sound effects"
            aria-label={isMuted ? 'Unmute stage audio' : 'Mute stage audio'}
          >
            {isMuted ? 'Muted' : 'Audio'}
          </button>
        </div>
      </div>

      <div className="visual-stage-canvas-wrap">
        <canvas ref={canvasRef} className="visual-stage-canvas" aria-label="Interactive visual simulation stage" />
        {activeFrame?.bubble && (
          <div className="stage-speech-bubble" role="status">
            {activeFrame.bubble}
          </div>
        )}
        {detectedKind === 'turtle' && activeFrame && (
          <div className="stage-telemetry-hud">
            <span>x: {Math.round(activeFrame.x)}</span>
            <span>y: {Math.round(activeFrame.y)}</span>
            <span>{Math.round(activeFrame.heading)}°</span>
          </div>
        )}
        {detectedKind === 'pilot' && activeFrame?.pilot && (
          <div className="stage-telemetry-hud">
            <span>({activeFrame.pilot.x}, {activeFrame.pilot.y})</span>
            {Boolean(challengeConfig?.pilot?.beacon) && (
              <span>{activeFrame.pilot.hasBeacon ? 'Beacon Ready' : 'Find Beacon'}</span>
            )}
          </div>
        )}
        {stepLabel && (
          <div className="stage-step-hud" title={stepLabel}>
            {stepLabel}
          </div>
        )}
      </div>

      {!isChallengeMode && appliedInputs.length > 0 && (
        <div className="stage-inputs-used-strip" aria-label="Inputs used in simulation">
          {appliedInputs.map((item, idx) => (
            <span key={`${idx}-${item.prompt}`} className="stage-input-value-chip">
              <span>{formatInputLabel(item.prompt)}:</span>
              <b>{item.value}</b>
            </span>
          ))}
          {onRequestConsoleInputs && (
            <button
              type="button"
              className="stage-change-inputs-btn"
              onClick={() => onRequestConsoleInputs()}
            >
              Change in Console
            </button>
          )}
        </div>
      )}

      {activeMetrics.length > 0 && (
        <div className="stage-metrics-strip">
          {activeMetrics.map(([label, val]) => (
            <div key={label} className="stage-metric-card">
              <span className="metric-label">{label}</span>
              <strong className="metric-value">{String(val)}</strong>
            </div>
          ))}
        </div>
      )}

      <MemoryBoard
        variables={activeFrame?.variables || {}}
        previousVariables={previousFrame?.variables || null}
      />

      <p className="visually-hidden" aria-live="polite">
        {session?.status === 'error'
          ? session.error
          : stepLabel || `Stage mode ${detectedKind}, step ${frameIndex + 1} of ${Math.max(1, frames.length)}.`}
      </p>
    </div>
  );
}
