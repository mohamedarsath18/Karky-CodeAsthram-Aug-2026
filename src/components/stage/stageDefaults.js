/**
 * Pure initial state normalizers for VisualStage so Maze Rover and Angle Pilot
 * always render accurately at their start positions before the first run.
 */

export function resolveMazeDisplayState(rawMaze = null) {
  const m = rawMaze || {
    rows: 5,
    cols: 5,
    start: { row: 4, col: 0, dir: 0 },
    goal: { row: 0, col: 4 },
    walls: Array.from({ length: 5 }, () => Array(5).fill(0)),
  };
  return {
    rows: m.rows ?? 5,
    cols: m.cols ?? 5,
    row: m.row ?? m.start?.row ?? 0,
    col: m.col ?? m.start?.col ?? 0,
    dir: m.dir ?? m.start?.dir ?? 0,
    start: m.start ? { ...m.start } : { row: m.row ?? 0, col: m.col ?? 0, dir: m.dir ?? 0 },
    goal: m.goal ? { ...m.goal } : { row: 0, col: 0 },
    walls: m.walls || [],
    bumped: Boolean(m.bumped),
    reachedGoal: Boolean(m.reachedGoal),
    trail: Array.isArray(m.trail) ? m.trail : [],
  };
}

export function resolvePilotDisplayState(rawPilot = null) {
  const p = rawPilot || {
    start: { x: 15, y: 15 },
    beacon: { x: 20, y: 80 },
    goal: { x: 85, y: 85 },
    walls: [],
  };
  return {
    x: p.x ?? p.start?.x ?? 15,
    y: p.y ?? p.start?.y ?? 15,
    heading: p.heading ?? 0,
    beacon: p.beacon ? { ...p.beacon } : null,
    hasBeacon: p.hasBeacon ?? !p.beacon,
    goal: p.goal ? { ...p.goal } : { x: 85, y: 85 },
    walls: p.walls || [],
    crashed: Boolean(p.crashed),
    reachedGoal: Boolean(p.reachedGoal),
    trail: Array.isArray(p.trail) ? p.trail : [],
  };
}
