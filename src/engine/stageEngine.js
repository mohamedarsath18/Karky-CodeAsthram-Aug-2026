/**
 * Unified Visual Stage Simulator for CodeAsthram.
 * Runs Python (via transpilePythonSubset) and JavaScript programs against an interactive
 * Turtle / Maze / Angle Pilot / Beat Sequencer / Algorithm Sort / Metrics runtime,
 * returning frame-by-frame animation snapshots without mutating DOM state.
 */

import { transpilePythonSubset } from '../utils/pythonFallbackRunner.js';
import { getFrequencyForNote } from './soundSynth.js';

const MAX_STAGE_FRAMES = 600;
const MAX_GUARD_POLLS = 1500;

const MAZE_DELTAS = [
  { dRow: 0, dCol: 1 }, // 0: East
  { dRow: 1, dCol: 0 }, // 1: South
  { dRow: 0, dCol: -1 }, // 2: West
  { dRow: -1, dCol: 0 }, // 3: North
];

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/**
 * Samples target line segments and computes the ratio [0..1] covered closely
 * by drawn turtle segments (used for Turtle Pattern Lab visual grading).
 */
export function computePathCoverage(drawnLines = [], targetSegments = [], tolerance = 8) {
  if (!Array.isArray(targetSegments) || targetSegments.length === 0) return 1;
  if (!Array.isArray(drawnLines) || drawnLines.length === 0) return 0;

  let totalSamples = 0;
  let matchedSamples = 0;

  for (const seg of targetSegments) {
    const segLen = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
    const steps = Math.max(4, Math.ceil(segLen / 10));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sx = seg.x1 + (seg.x2 - seg.x1) * t;
      const sy = seg.y1 + (seg.y2 - seg.y1) * t;
      totalSamples += 1;

      const hit = drawnLines.some(
        (line) => pointToSegmentDist(sx, sy, line.x1, line.y1, line.x2, line.y2) <= tolerance
      );
      if (hit) matchedSamples += 1;
    }
  }

  return totalSamples === 0 ? 0 : matchedSamples / totalSamples;
}

function detectScienceSimulation(code = '', variables = {}) {
  const src = String(code || '').toLowerCase();
  if (src.includes('rocket_height') || src.includes('rocket') || ('a' in variables && 'time' in variables && 'height' in variables)) {
    return 'rocket';
  }
  if (src.includes('aquarium') || 'required_support' in variables || 'pumps' in variables || 'oxygen_pumps' in variables) {
    return 'aquarium';
  }
  if (src.includes('magic') || ('grid' in variables && ('diag1' in variables || 'row1' in variables))) {
    return 'magic_square';
  }
  if (src.includes('harmonic') || 'wave_speed' in variables || 'frequency' in variables) {
    return 'guitar';
  }
  return null;
}

/**
 * Extracts user-facing input prompts from Python input(...) or JavaScript prompt(...) calls.
 */
export function extractStageInputPrompts(code = '') {
  const src = String(code || '');
  const prompts = [];
  const callRe = /\b(?:input|prompt)\s*\(([^)]*)\)/g;
  let m;
  while ((m = callRe.exec(src)) !== null) {
    const arg = (m[1] || '').trim();
    const strMatch = arg.match(/^(['"`])([\s\S]*?)\1/);
    prompts.push(strMatch ? strMatch[2].trim() || `Input ${prompts.length + 1}` : `Input ${prompts.length + 1}`);
  }
  return prompts;
}

/**
 * Classifies whether a script or active mission warrants the interactive Visual Stage tab,
 * avoiding empty/irrelevant stage clutter on plain text/console programs and surfacing clear
 * educational metadata for applicable visual and simulation labs.
 */
export function classifyStageApplicability(code = '', language = 'python', activeChallenge = null) {
  if (activeChallenge) {
    const kind = activeChallenge.kind || 'maze';
    return {
      applicable: true,
      kind,
      domain: kind,
      requiresInputs: false,
      inputPrompts: [],
      title: activeChallenge.title || 'Interactive Mission',
      learningGoal:
        activeChallenge.description ||
        'Step through your solution blocks to observe how each command transforms Stage state.',
    };
  }

  const src = String(code || '');
  if (!src.trim() || language === 'java') {
    return { applicable: false, kind: null, domain: null, requiresInputs: false, inputPrompts: [], title: null, learningGoal: null };
  }

  const inputPrompts = extractStageInputPrompts(src);
  const requiresInputs = inputPrompts.length > 0;
  const withInputs = (meta) => ({ ...meta, requiresInputs, inputPrompts });

  const lower = src.toLowerCase();
  if (lower.includes('rocket_height') || lower.includes('rocket')) {
    return withInputs({
      applicable: true,
      kind: 'science',
      domain: 'rocket',
      title: 'Rocket Launch Trajectory',
      learningGoal:
        'Quadratic kinematics: observe how height h(t) = a*t^2 + b*t + c accelerates vertically over each second.',
    });
  }
  if (lower.includes('aquarium') || lower.includes('required_support') || lower.includes('oxygen_pumps')) {
    return withInputs({
      applicable: true,
      kind: 'science',
      domain: 'aquarium',
      title: 'Aquarium Ecosystem Balance',
      learningGoal:
        'Ecosystem ratios & conditionals: verify how plants and oxygen pumps sustain aquatic life.',
    });
  }
  if (lower.includes('wave_speed') || lower.includes('harmonic') || (lower.includes('frequency') && /\bmu\b/.test(lower))) {
    return withInputs({
      applicable: true,
      kind: 'science',
      domain: 'guitar',
      title: 'Guitar String Harmonics',
      learningGoal:
        'Wave physics: explore how string tension, density, and harmonic mode shape standing-wave nodes.',
    });
  }
  if (lower.includes('magic') || (lower.includes('diag1') && lower.includes('grid'))) {
    return withInputs({
      applicable: true,
      kind: 'science',
      domain: 'magic_square',
      title: 'Magic Square Detective',
      learningGoal:
        'Matrix invariants: inspect row, column, and diagonal sums across the 3x3 grid step by step.',
    });
  }
  if (/\bturtle\./.test(src)) {
    return withInputs({
      applicable: true,
      kind: 'turtle',
      domain: 'turtle',
      title: 'Turtle Geometry Canvas',
      learningGoal:
        'Coordinate geometry: trace headings, turns, and distances as each statement draws on the canvas.',
    });
  }
  if (/stage\.fly\(/.test(src)) {
    return withInputs({
      applicable: true,
      kind: 'pilot',
      domain: 'pilot',
      title: 'Vector Angle Flight',
      learningGoal:
        'Directional vectors: follow compass headings in degrees while avoiding obstacles.',
    });
  }
  if (/stage\.move_forward|stage\.moveForward/.test(src)) {
    return withInputs({
      applicable: true,
      kind: 'maze',
      domain: 'maze',
      title: 'Grid Navigation Lab',
      learningGoal:
        'Control flow & sensors: step through moves, turns, and loops across the grid tiles.',
    });
  }
  if (/stage\.play_note|stage\.playNote/.test(src)) {
    return withInputs({
      applicable: true,
      kind: 'music',
      domain: 'music',
      title: 'Live Beat Sequencer',
      learningGoal:
        'Timing & rhythm: track beat markers across pitch lanes as loops play musical phrases.',
    });
  }
  if (/\bsorted\s*\(|\.sort\s*\(/.test(src)) {
    return withInputs({
      applicable: true,
      kind: 'sort',
      domain: 'sort',
      title: 'Sorting Pass Visualizer',
      learningGoal:
        'Comparison sorting: watch adjacent bars swap step by step until every value is ordered.',
    });
  }

  return { applicable: false, kind: null, domain: null, requiresInputs, inputPrompts, title: null, learningGoal: null };
}

function inferStageKind(code, frames, context, simulationKind) {
  if (context?.mode) return context.mode;
  if (context?.maze) return 'maze';
  if (context?.pilot) return 'pilot';
  if (context?.music) return 'music';
  if (context?.turtleTarget) return 'turtle';

  const counts = { maze: 0, pilot: 0, music: 0, turtle: 0, sort: 0, metric: 0 };
  for (const f of frames) {
    if (f.kind && counts[f.kind] !== undefined) counts[f.kind] += 1;
  }
  if (counts.maze > 0) return 'maze';
  if (counts.pilot > 0) return 'pilot';
  if (counts.music > 0) return 'music';
  if (counts.turtle > 0) return 'turtle';
  if (counts.sort > 0) return 'sort';
  if (counts.metric > 0) return 'metric';
  if (simulationKind) return 'science';

  const src = String(code || '');
  if (/\bturtle\./.test(src)) return 'turtle';
  if (/stage\.play_note|stage\.playNote/.test(src)) return 'music';
  if (/stage\.fly\(/.test(src)) return 'pilot';
  if (/stage\.move_forward|stage\.moveForward/.test(src)) return 'maze';
  return 'memory';
}

export function executeStageProgram(code, language = 'python', context = {}) {
  let source = String(code || '');
  const overrides = context?.scienceOverrides || null;
  if (overrides && typeof overrides === 'object') {
    for (const [key, rawVal] of Object.entries(overrides)) {
      if (!/^[a-zA-Z_]\w*$/.test(key)) continue;
      const numVal = Number(rawVal);
      if (!Number.isFinite(numVal)) continue;
      const assignRe = new RegExp(`^([ \\t]*${key}\\s*=\\s*)-?\\d+(?:\\.\\d+)?`, 'm');
      if (assignRe.test(source)) {
        source = source.replace(assignRe, `$1${numVal}`);
      }
    }
  }
  const explicitInputs = Array.isArray(context?.userInputs) ? context.userInputs : null;
  const extractedPrompts = extractStageInputPrompts(source);
  if (
    context?.requireExplicitInputs &&
    extractedPrompts.length > 0 &&
    (!explicitInputs || explicitInputs.length === 0)
  ) {
    const meta = classifyStageApplicability(source, language, null);
    return {
      status: 'needs_inputs',
      prompts: extractedPrompts,
      frames: [],
      logs: [],
      error: null,
      usedSampleInputs: false,
      appliedInputs: [],
      hasStageVisuals: false,
      detectedKind: meta?.domain || meta?.kind || 'science',
      finalState: null,
    };
  }
  if (!source.trim()) {
    return {
      status: 'error',
      frames: [],
      logs: [],
      error: 'No blocks to simulate yet.',
      hasStageVisuals: false,
      detectedKind: context?.mode || 'memory',
      finalState: null,
    };
  }

  let jsBody = source;
  if (language === 'python') {
    try {
      jsBody = transpilePythonSubset(source, { trace: true });
    } catch (err) {
      return {
        status: 'error',
        frames: [],
        logs: [],
        error: `Python Syntax Error: ${err.message}`,
        hasStageVisuals: false,
        detectedKind: context?.mode || 'memory',
        finalState: null,
      };
    }
  } else if (language === 'java') {
    return {
      status: 'error',
      frames: [],
      logs: [],
      error: 'Visual Stage execution currently supports Python and JavaScript modes.',
      hasStageVisuals: false,
      detectedKind: context?.mode || 'memory',
      finalState: null,
    };
  }

  const mazeCfg = context?.maze || {
    rows: 5,
    cols: 5,
    start: { row: 4, col: 0, dir: 0 },
    goal: { row: 0, col: 4 },
    walls: Array.from({ length: 5 }, () => Array(5).fill(0)),
  };

  const pilotCfg = context?.pilot || {
    start: { x: 15, y: 15 },
    beacon: { x: 20, y: 80 },
    goal: { x: 85, y: 85 },
    walls: [],
  };

  const state = {
    x: 0,
    y: 0,
    heading: 0, // 0° = East, +degrees counter-clockwise math or standard turtle (left +, right -)
    penDown: true,
    penColor: '#3B5BDB',
    fillColor: '#0F9488',
    penWidth: 2.5,
    filling: false,
    fillPoly: [],
    lines: [],
    fills: [],
    notes: [],
    bubble: null,
    metrics: {},
    sortSnapshot: null,
    variables: {},
    logs: [],
    maze: {
      rows: mazeCfg.rows,
      cols: mazeCfg.cols,
      row: mazeCfg.start.row,
      col: mazeCfg.start.col,
      dir: mazeCfg.start.dir ?? 0,
      goal: { ...mazeCfg.goal },
      walls: mazeCfg.walls,
      reachedGoal:
        mazeCfg.start.row === mazeCfg.goal.row && mazeCfg.start.col === mazeCfg.goal.col,
      bumped: false,
      trail: [{ row: mazeCfg.start.row, col: mazeCfg.start.col }],
    },
    pilot: {
      x: pilotCfg.start.x,
      y: pilotCfg.start.y,
      heading: 0,
      beacon: pilotCfg.beacon ? { ...pilotCfg.beacon } : null,
      hasBeacon: !pilotCfg.beacon,
      goal: { ...pilotCfg.goal },
      walls: pilotCfg.walls || [],
      crashed: false,
      reachedGoal: false,
      trail: [{ x: pilotCfg.start.x, y: pilotCfg.start.y }],
    },
  };

  const frames = [];
  let pollCounter = 0;
  let pilotCrashCount = 0;
  let mazeStuckCount = 0;
  let currentTraceLine = null;
  let currentTraceCode = '';
  let beatCursor = 0;
  let lastStageStepCount = 0;
  let hasSortPass = false;

  const haltLoopError = (message, stoppedReason) => {
    const err = new Error(message);
    err.stoppedReason = stoppedReason;
    return err;
  };

  const guardPoll = () => {
    pollCounter += 1;
    if (pollCounter > MAX_GUARD_POLLS || frames.length >= MAX_STAGE_FRAMES) {
      throw haltLoopError(
        'Stage simulation stopped after max steps (check for an infinite loop).',
        'infinite_loop'
      );
    }
  };

  const snapshotFrame = (kind, actionLabel = 'Step', extra = {}) => {
    if (frames.length >= MAX_STAGE_FRAMES) {
      throw new Error('Stage simulation reached 600-step frame cap.');
    }
    frames.push({
      step: frames.length,
      line: extra.line || currentTraceLine || null,
      codeLine: extra.codeLine || currentTraceCode || '',
      actionLabel,
      kind,
      x: Math.round(state.x * 100) / 100,
      y: Math.round(state.y * 100) / 100,
      heading: ((state.heading % 360) + 360) % 360,
      penDown: state.penDown,
      penColor: state.penColor,
      penWidth: state.penWidth,
      lines: state.lines.map((l) => ({ ...l })),
      fills: state.fills.map((f) => ({ ...f })),
      maze: {
        ...state.maze,
        trail: state.maze.trail.map((p) => ({ ...p })),
      },
      pilot: {
        ...state.pilot,
        trail: state.pilot.trail.map((p) => ({ ...p })),
      },
      note: extra.note || null,
      bubble: state.bubble,
      metrics: { ...state.metrics },
      sortSnapshot: extra.sortSnapshot || state.sortSnapshot,
      variables: { ...state.variables },
      logs: [...state.logs],
    });
  };

  const isCellOpen = (row, col) => {
    if (row < 0 || col < 0 || row >= state.maze.rows || col >= state.maze.cols) return false;
    return !state.maze.walls?.[row]?.[col];
  };

  const moveTurtleTo = (nx, ny, label) => {
    const ox = state.x;
    const oy = state.y;
    const dist = Math.round(Math.hypot(nx - ox, ny - oy));
    state.x = nx;
    state.y = ny;
    if (state.penDown) {
      state.lines.push({
        x1: Math.round(ox * 100) / 100,
        y1: Math.round(oy * 100) / 100,
        x2: Math.round(nx * 100) / 100,
        y2: Math.round(ny * 100) / 100,
        color: state.penColor,
        width: state.penWidth,
      });
    }
    if (state.filling) {
      state.fillPoly.push({ x: nx, y: ny });
    }
    snapshotFrame('turtle', label || `Draw ${dist}px`);
  };

  const turtleApi = {
    Turtle: () => turtleApi,
    forward: (dist = 50) => {
      const d = Number(dist) || 0;
      const rad = (state.heading * Math.PI) / 180;
      moveTurtleTo(state.x + d * Math.cos(rad), state.y + d * Math.sin(rad), `Forward ${d}px`);
    },
    backward: (dist = 50) => {
      const d = Number(dist) || 0;
      const rad = (state.heading * Math.PI) / 180;
      moveTurtleTo(state.x - d * Math.cos(rad), state.y - d * Math.sin(rad), `Backward ${d}px`);
    },
    left: (deg = 90) => {
      state.heading += Number(deg) || 0;
      snapshotFrame('turtle', `Turn left ${Number(deg) || 0}°`);
    },
    right: (deg = 90) => {
      state.heading -= Number(deg) || 0;
      snapshotFrame('turtle', `Turn right ${Number(deg) || 0}°`);
    },
    goto: (x = 0, y = 0) => moveTurtleTo(Number(x) || 0, Number(y) || 0, `Go to (${Number(x) || 0}, ${Number(y) || 0})`),
    setx: (x = 0) => moveTurtleTo(Number(x) || 0, state.y),
    sety: (y = 0) => moveTurtleTo(state.x, Number(y) || 0),
    setheading: (deg = 0) => {
      state.heading = Number(deg) || 0;
      snapshotFrame('turtle', `Face ${state.heading}°`);
    },
    home: () => {
      state.heading = 0;
      moveTurtleTo(0, 0, 'Return home (0, 0)');
    },
    penup: () => {
      state.penDown = false;
    },
    pendown: () => {
      state.penDown = true;
    },
    isdown: () => state.penDown,
    pensize: (w = 2) => {
      state.penWidth = Math.max(1, Math.min(20, Number(w) || 2));
    },
    pencolor: (c = '#3B5BDB') => {
      state.penColor = String(c || '#3B5BDB');
    },
    fillcolor: (c = '#0F9488') => {
      state.fillColor = String(c || '#0F9488');
    },
    color: (p, f) => {
      if (p) state.penColor = String(p);
      if (f) state.fillColor = String(f);
    },
    begin_fill: () => {
      state.filling = true;
      state.fillPoly = [{ x: state.x, y: state.y }];
    },
    beginFill: () => turtleApi.begin_fill(),
    end_fill: () => {
      if (state.filling && state.fillPoly.length >= 3) {
        state.fills.push({ points: [...state.fillPoly], color: state.fillColor });
      }
      state.filling = false;
      state.fillPoly = [];
      snapshotFrame('turtle', 'Fill shape');
    },
    endFill: () => turtleApi.end_fill(),
    clearscreen: () => {
      state.lines = [];
      state.fills = [];
      state.x = 0;
      state.y = 0;
      state.heading = 0;
      snapshotFrame('turtle', 'Clear stage');
    },
    xcor: () => Math.round(state.x * 100) / 100,
    ycor: () => Math.round(state.y * 100) / 100,
    heading: () => ((state.heading % 360) + 360) % 360,
    position: () => [turtleApi.xcor(), turtleApi.ycor()],
    done: () => {},
  };

  const checkPilotCollision = (x1, y1, x2, y2) => {
    for (const wall of state.pilot.walls) {
      if (pointToSegmentDist((x1 + x2) / 2, (y1 + y2) / 2, wall.x1, wall.y1, wall.x2, wall.y2) <= 4) {
        return true;
      }
      if (pointToSegmentDist(x2, y2, wall.x1, wall.y1, wall.x2, wall.y2) <= 4) {
        return true;
      }
    }
    return x2 < 2 || x2 > 98 || y2 < 2 || y2 > 98;
  };

  const stageApi = {
    move_forward: () => {
      guardPoll();
      const delta = MAZE_DELTAS[state.maze.dir % 4];
      const nextR = state.maze.row + delta.dRow;
      const nextC = state.maze.col + delta.dCol;
      if (isCellOpen(nextR, nextC)) {
        mazeStuckCount = 0;
        state.maze.row = nextR;
        state.maze.col = nextC;
        state.maze.bumped = false;
        state.maze.trail.push({ row: nextR, col: nextC });
        if (nextR === state.maze.goal.row && nextC === state.maze.goal.col) {
          state.maze.reachedGoal = true;
        }
        snapshotFrame('maze', state.maze.reachedGoal ? 'Reached Goal!' : `Move forward → (${nextR}, ${nextC})`);
      } else {
        mazeStuckCount += 1;
        state.maze.bumped = true;
        if (mazeStuckCount === 1) {
          snapshotFrame('maze', 'Blocked by wall!');
        } else if (mazeStuckCount >= 6) {
          throw haltLoopError('Rover kept bumping into the wall inside a loop.', 'maze_stuck');
        }
      }
    },
    moveForward: () => stageApi.move_forward(),
    turn_left: () => {
      guardPoll();
      mazeStuckCount += 1;
      state.maze.dir = (state.maze.dir + 3) % 4;
      state.maze.bumped = false;
      snapshotFrame('maze', 'Turn left ↺');
      if (mazeStuckCount >= 16) {
        throw haltLoopError('Rover spun in place inside a loop without moving.', 'maze_spin');
      }
    },
    turnLeft: () => stageApi.turn_left(),
    turn_right: () => {
      guardPoll();
      mazeStuckCount += 1;
      state.maze.dir = (state.maze.dir + 1) % 4;
      state.maze.bumped = false;
      snapshotFrame('maze', 'Turn right ↻');
      if (mazeStuckCount >= 16) {
        throw haltLoopError('Rover spun in place inside a loop without moving.', 'maze_spin');
      }
    },
    turnRight: () => stageApi.turn_right(),
    path_clear: (dir = 'ahead') => {
      guardPoll();
      const key = String(dir).toLowerCase();
      let checkDir = state.maze.dir;
      if (key.includes('left')) checkDir = (state.maze.dir + 3) % 4;
      else if (key.includes('right')) checkDir = (state.maze.dir + 1) % 4;
      const d = MAZE_DELTAS[checkDir % 4];
      return isCellOpen(state.maze.row + d.dRow, state.maze.col + d.dCol);
    },
    pathClear: (d) => stageApi.path_clear(d),
    at_goal: () => {
      guardPoll();
      return state.maze.reachedGoal || state.pilot.reachedGoal;
    },
    atGoal: () => stageApi.at_goal(),
    fly: (deg = 0) => {
      guardPoll();
      const angle = Number(deg) || 0;
      state.pilot.heading = angle;
      const rad = (angle * Math.PI) / 180;
      const step = 12;
      const nx = Math.max(0, Math.min(100, state.pilot.x + step * Math.cos(rad)));
      const ny = Math.max(0, Math.min(100, state.pilot.y + step * Math.sin(rad)));
      if (checkPilotCollision(state.pilot.x, state.pilot.y, nx, ny)) {
        state.pilot.crashed = true;
        pilotCrashCount += 1;
        if (pilotCrashCount === 1) {
          snapshotFrame('pilot', `Hit wall at ${angle}°!`);
        } else {
          throw haltLoopError(`Drone hit wall at ${angle}°!`, 'pilot_crashed');
        }
        return;
      }
      pilotCrashCount = 0;
      state.pilot.x = Math.round(nx * 10) / 10;
      state.pilot.y = Math.round(ny * 10) / 10;
      state.pilot.trail.push({ x: state.pilot.x, y: state.pilot.y });
      if (
        !state.pilot.hasBeacon &&
        state.pilot.beacon &&
        Math.hypot(state.pilot.x - state.pilot.beacon.x, state.pilot.y - state.pilot.beacon.y) <= 10
      ) {
        state.pilot.hasBeacon = true;
      }
      if (
        state.pilot.hasBeacon &&
        Math.hypot(state.pilot.x - state.pilot.goal.x, state.pilot.y - state.pilot.goal.y) <= 10
      ) {
        state.pilot.reachedGoal = true;
      }
      snapshotFrame(
        'pilot',
        state.pilot.reachedGoal
          ? 'Landed on goal!'
          : `Fly ${angle}° → (${state.pilot.x}, ${state.pilot.y})`
      );
    },
    has_beacon: () => {
      guardPoll();
      return state.pilot.hasBeacon;
    },
    hasBeacon: () => stageApi.has_beacon(),
    get_x: () => state.pilot.x,
    getX: () => stageApi.get_x(),
    get_y: () => state.pilot.y,
    getY: () => stageApi.get_y(),
    play_note: (note = 'C4', beats = 1) => {
      guardPoll();
      const pitch = String(note || 'C4');
      const b = Math.max(0.125, Number(beats) || 1);
      const entry = {
        pitch,
        beats: b,
        hz: getFrequencyForNote(pitch),
        isRest: false,
        beatStart: beatCursor,
        beatEnd: beatCursor + b,
      };
      beatCursor += b;
      state.notes.push(entry);
      snapshotFrame('music', `Play ${pitch} (${b} beat${b === 1 ? '' : 's'})`, { note: entry });
    },
    playNote: (n, b) => stageApi.play_note(n, b),
    rest: (beats = 0.5) => {
      guardPoll();
      const b = Math.max(0.125, Number(beats) || 0.5);
      const entry = {
        pitch: 'REST',
        beats: b,
        hz: 0,
        isRest: true,
        beatStart: beatCursor,
        beatEnd: beatCursor + b,
      };
      beatCursor += b;
      state.notes.push(entry);
      snapshotFrame('music', `Rest ${b} beat${b === 1 ? '' : 's'}`, { note: entry });
    },
    say: (text = '') => {
      state.bubble = String(text ?? '');
      state.logs.push(state.bubble);
      snapshotFrame('say', `Say "${state.bubble}"`);
    },
    metric: (label = 'value', value = 0) => {
      const key = String(label || 'value');
      state.metrics[key] = Number(value) || value;
      snapshotFrame('metric', `${key}: ${state.metrics[key]}`);
    },
  };

  // Capture progressive step-by-step swap frames for Sorting arrays
  const recordSortValues = (arr, label = 'list') => {
    if (!Array.isArray(arr)) return;
    const nums = arr.map((v) => (typeof v === 'number' ? v : Number(v))).filter((n) => Number.isFinite(n));
    if (nums.length === 0) return;
    hasSortPass = true;
    const working = [...nums];
    state.sortSnapshot = { label, values: [...working], activeIndices: [], sortedFrom: working.length };
    snapshotFrame('sort', `Start ${label}: [${working.join(', ')}]`, { sortSnapshot: state.sortSnapshot });

    const n = working.length;
    for (let i = 0; i < n; i++) {
      let swapped = false;
      for (let j = 0; j < n - i - 1; j++) {
        if (working[j] > working[j + 1]) {
          const a = working[j];
          const b = working[j + 1];
          working[j] = b;
          working[j + 1] = a;
          swapped = true;
          state.sortSnapshot = {
            label,
            values: [...working],
            activeIndices: [j, j + 1],
            sortedFrom: n - i,
          };
          if (frames.length < MAX_STAGE_FRAMES - 2) {
            snapshotFrame('sort', `Swap ${a} ↔ ${b}`, { sortSnapshot: state.sortSnapshot });
          }
        }
      }
      if (!swapped) break;
    }
    state.sortSnapshot = { label, values: [...working], activeIndices: [], sortedFrom: 0 };
    if (frames.length < MAX_STAGE_FRAMES) {
      snapshotFrame('sort', `Sorted [${working.join(', ')}]`, { sortSnapshot: state.sortSnapshot });
    }
  };

  const formatVarSummary = (snap, prevSnap) => {
    const keys = Object.keys(snap || {});
    for (const k of keys) {
      if (prevSnap[k] !== snap[k]) {
        return `${k} = ${snap[k]}`;
      }
    }
    if (keys.length > 0) {
      const lastK = keys[keys.length - 1];
      return `${lastK} = ${snap[lastK]}`;
    }
    return currentTraceCode.trim() || `Line ${currentTraceLine || 1}`;
  };

  const traceStep = (line, codeLine, getVars) => {
    guardPoll();
    const prevVars = { ...state.variables };
    const beforeStageFrames = frames.length;
    currentTraceLine = line;
    currentTraceCode = codeLine || '';
    try {
      const snap = getVars?.() || {};
      state.variables = { ...snap };
      const listEntries = Object.entries(snap).filter(([, val]) => String(val).startsWith('['));
      if (!hasSortPass && listEntries.length > 0 && frames.length < MAX_STAGE_FRAMES) {
        const [listName, listText] = listEntries[listEntries.length - 1];
        try {
          const parsed = JSON.parse(String(listText).replace(/'/g, '"'));
          if (Array.isArray(parsed) && parsed.every((n) => typeof n === 'number')) {
            const prevVals = state.sortSnapshot?.values;
            if (!prevVals || JSON.stringify(prevVals) !== JSON.stringify(parsed)) {
              state.sortSnapshot = { label: listName, values: [...parsed], activeIndices: [], sortedFrom: parsed.length };
              snapshotFrame('sort', `${listName} = [${parsed.join(', ')}]`, { sortSnapshot: state.sortSnapshot });
            }
          }
        } catch {
          // Ignore non-numeric lists
        }
      }
    } catch {
      // Ignore variable inspection issues
    }
    // For scripts/loops/science templates without explicit turtle/stage moves, capture progressive trace frames
    if (
      lastStageStepCount === frames.length &&
      beforeStageFrames === frames.length &&
      frames.length < MAX_STAGE_FRAMES &&
      !context?.maze &&
      !context?.pilot &&
      !context?.music &&
      !context?.turtleTarget
    ) {
      const summary = formatVarSummary(state.variables, prevVars);
      const kind = detectScienceSimulation(source, state.variables) ? 'science' : 'memory';
      snapshotFrame(kind, summary);
    }
    lastStageStepCount = frames.length;
  };

  let usedSampleInputs = false;
  let sampleInputIndex = 0;
  let userInputCursor = 0;
  const appliedInputs = [];
  const sampleOverrides = context?.sampleOverrides || null;
  const resolveSampleInput = (promptText = '') => {
    const promptLabel = String(promptText || `Input ${appliedInputs.length + 1}`).trim();
    if (explicitInputs && userInputCursor < explicitInputs.length) {
      const provided = String(explicitInputs[userInputCursor] ?? '');
      userInputCursor += 1;
      appliedInputs.push({ prompt: promptLabel, value: provided });
      return provided;
    }

    usedSampleInputs = true;
    const lower = String(promptText || '').toLowerCase();
    let val;
    if (lower.includes('fish')) val = String(sampleOverrides?.fish ?? 6);
    else if (lower.includes('plant')) val = String(sampleOverrides?.plants ?? 4);
    else if (lower.includes('pump')) val = String(sampleOverrides?.pumps ?? 3);
    else if (lower.includes('tension')) val = String(sampleOverrides?.T ?? 80);
    else if (lower.includes('length')) val = String(sampleOverrides?.L ?? 0.65);
    else if (lower.includes('harmonic') || lower.includes('mode')) val = String(sampleOverrides?.n ?? 2);
    else {
      sampleInputIndex += 1;
      val = String(((sampleInputIndex - 1) % 9) + 1);
    }
    appliedInputs.push({ prompt: promptLabel, value: val });
    return val;
  };

  const pyHelpers = `
    function __pyRange(a, b, step) {
      let start = 0, stop = a, s = 1;
      if (b !== undefined) { start = a; stop = b; }
      if (step !== undefined) { s = step; }
      if (s === 0) throw new Error("range() step cannot be zero");
      const out = [];
      if (s > 0) { for (let i = start; i < stop; i += s) out.push(i); }
      else { for (let i = start; i > stop; i += s) out.push(i); }
      return out;
    }
    function __pyLen(v) { return Array.isArray(v) || typeof v === 'string' ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : 0); }
    function __pyPrint(...args) { __outLogs.push(args.map(__pyStr).join(' ')); }
    function __pyStr(v) { return v === null || v === undefined ? 'None' : v === true ? 'True' : v === false ? 'False' : Array.isArray(v) ? '[' + v.map(__pyStr).join(', ') + ']' : String(v); }
    function __pyInt(v) { const n = parseInt(v, 10); if (Number.isNaN(n)) throw new Error("Invalid integer"); return n; }
    function __pyFloat(v) { const n = parseFloat(v); if (Number.isNaN(n)) throw new Error("Invalid float"); return n; }
    function __pyBool(v) { return Boolean(Array.isArray(v) ? v.length : v); }
    function __pyMin(...a) { const list = a.length === 1 && Array.isArray(a[0]) ? a[0] : a; return Math.min(...list); }
    function __pyMax(...a) { const list = a.length === 1 && Array.isArray(a[0]) ? a[0] : a; return Math.max(...list); }
    function __pySum(a) { return Array.isArray(a) ? a.reduce((x, y) => x + Number(y), 0) : 0; }
    function __pySorted(a, opts) { const out = [...(Array.isArray(a) ? a : [])].sort((x, y) => (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y)))); if (opts && opts.reverse) out.reverse(); __recordSort(Array.isArray(a) ? a : out, 'sorted(...)'); return out; }
    function __pyIter(v) { return Array.isArray(v) || typeof v === 'string' ? v : (v && typeof v === 'object' ? Object.keys(v) : []); }
    function __pyIn(a, b) { return Array.isArray(b) || typeof b === 'string' ? b.includes(a) : Boolean(b && a in b); }
    function __pyInput(promptText) { return __sampleInput(promptText); }
    const math = Math;
    const random = { randint: (lo, hi) => Math.floor(Math.random() * (hi - lo + 1)) + lo, random: () => Math.random() };
  `;

  try {
    const safeConsole = {
      log: (...args) => state.logs.push(args.map((a) => String(a ?? '')).join(' ')),
      warn: (...args) => state.logs.push(args.map((a) => String(a ?? '')).join(' ')),
      error: (...args) => state.logs.push(args.map((a) => String(a ?? '')).join(' ')),
      info: (...args) => state.logs.push(args.map((a) => String(a ?? '')).join(' ')),
    };

    if (language === 'python') {
      const fn = new Function(
        'turtle',
        'stage',
        '__outLogs',
        '__traceStep',
        '__recordSort',
        '__sampleInput',
        `"use strict";\n${pyHelpers}\n(function(){\n${jsBody}\n})();`
      );
      fn(turtleApi, stageApi, state.logs, traceStep, recordSortValues, resolveSampleInput);
    } else {
      const fn = new Function(
        'turtle',
        'stage',
        'console',
        '__recordSort',
        'prompt',
        `"use strict";\n(async function(){\n${jsBody}\n})();`
      );
      fn(turtleApi, stageApi, safeConsole, recordSortValues, resolveSampleInput);
    }

    const simulationKind = detectScienceSimulation(source, state.variables);
    const detectedKind = inferStageKind(source, frames, context, simulationKind);
    if (frames.length === 0) {
      snapshotFrame(detectedKind, 'Ready (0 moves)');
    }

    return {
      status: 'success',
      frames,
      logs: state.logs,
      error: null,
      usedSampleInputs,
      appliedInputs,
      runStamp: Date.now(),
      hasStageVisuals:
        state.lines.length > 0 ||
        state.notes.length > 0 ||
        state.maze.trail.length > 1 ||
        state.pilot.trail.length > 1 ||
        Object.keys(state.metrics).length > 0 ||
        Boolean(state.sortSnapshot) ||
        Boolean(simulationKind) ||
        Boolean(state.bubble) ||
        frames.length > 1,
      detectedKind,
      simulationKind,
      finalState: {
        x: Math.round(state.x * 100) / 100,
        y: Math.round(state.y * 100) / 100,
        heading: ((state.heading % 360) + 360) % 360,
        lines: state.lines,
        fills: state.fills,
        notes: state.notes,
        bubble: state.bubble,
        metrics: state.metrics,
        sortSnapshot: state.sortSnapshot,
        variables: state.variables,
        maze: state.maze,
        pilot: state.pilot,
      },
    };
  } catch (err) {
    return {
      status: 'error',
      frames,
      logs: state.logs,
      error: err?.message || 'Stage execution failed.',
      stoppedReason: err?.stoppedReason || 'error',
      hasStageVisuals: frames.length > 0,
      detectedKind: inferStageKind(source, frames, context),
      finalState: state,
    };
  }
}
