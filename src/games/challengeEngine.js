/**
 * Deterministic Challenge Evaluator, Focused Toolbox Builder, & Star Progress Store.
 */

import { executeStageProgram, computePathCoverage } from '../engine/stageEngine.js';

const CHALLENGE_PROGRESS_KEY = 'python-pop-challenge-progress';

export function buildChallengeToolboxConfig(allowedBlocks = []) {
  const unique = [...new Set(allowedBlocks)];
  return {
    kind: 'categoryToolbox',
    contents: [
      {
        kind: 'category',
        name: 'Puzzle Blocks',
        categorystyle: 'logic_category',
        contents: unique.map((type) => {
          if (type === 'controls_whileUntil') {
            return { kind: 'block', type, fields: { MODE: 'UNTIL' } };
          }
          if (type === 'controls_repeat_ext') {
            return {
              kind: 'block',
              type,
              inputs: {
                TIMES: { shadow: { type: 'essentials_num_literal', fields: { NUM: 4 } } },
              },
            };
          }
          if (type === 'turtle_move_turn') {
            return {
              kind: 'block',
              type,
              inputs: {
                VALUE: { shadow: { type: 'essentials_num_literal', fields: { NUM: 80 } } },
              },
            };
          }
          return { kind: 'block', type };
        }),
      },
    ],
  };
}

export function evaluateChallengeSolution(challenge, code, language = 'python', blockCount = 0) {
  const sim = executeStageProgram(code, language, challenge?.stageContext || {});
  const kind = challenge?.kind || sim.detectedKind;

  if (sim.status !== 'success') {
    const pilot = sim.finalState?.pilot;
    const maze = sim.finalState?.maze;
    const hasMissionBeacon = Boolean(challenge?.stageContext?.pilot?.beacon);
    let friendlyFeedback = sim.error || 'Could not simulate blocks — check for infinite loops or empty code.';

    if (kind === 'pilot' && pilot?.crashed) {
      friendlyFeedback =
        hasMissionBeacon && !pilot?.hasBeacon
          ? 'Drone hit the wall before picking up the amber beacon! Reverse the beacon condition so it heads North (90°) first.'
          : 'Drone hit a hazard or boundary wall! Adjust your flight angle or loop condition.';
    } else if (kind === 'maze' && (maze?.bumped || sim.stoppedReason === 'maze_stuck')) {
      friendlyFeedback =
        'Rover kept bumping into the wall! Check your turns or add a path sensor condition.';
    } else if (sim.stoppedReason === 'infinite_loop' || sim.stoppedReason === 'maze_spin') {
      friendlyFeedback =
        'Your loop kept repeating without finishing — check the repeat-until condition or add movement inside the loop.';
    }

    return {
      passed: false,
      stars: 0,
      feedback: friendlyFeedback,
      sim,
      coverage: 0,
    };
  }

  let passed = false;
  let coverage = 0;
  let feedback = '';
  if (!sim.hasStageVisuals && sim.frames.length <= 1) {
    return {
      passed: false,
      stars: 0,
      feedback: 'No moves ran yet! If using a loop, switch "while" to "until" (e.g. repeat until reached goal?).',
      sim,
      coverage: 0,
    };
  }

  if (kind === 'maze') {
    passed = Boolean(sim.finalState?.maze?.reachedGoal);
    feedback = passed
      ? 'Goal reached cleanly!'
      : sim.finalState?.maze?.bumped
      ? 'Rover bumped into a wall! Check your turns or add a path sensor.'
      : 'Rover stopped before reaching the green goal beacon.';
  } else if (kind === 'turtle') {
    coverage = computePathCoverage(sim.finalState?.lines || [], challenge?.targetSegments || [], 10);
    passed = coverage >= 0.9;
    const pct = Math.round(coverage * 100);
    feedback = passed
      ? `Blueprint matched (${pct}% accuracy)!`
      : `Drawn shape matched ${pct}% of the dashed blueprint — check side length or turn angle.`;
  } else if (kind === 'pilot') {
    const p = sim.finalState?.pilot;
    const hasMissionBeacon = Boolean(challenge?.stageContext?.pilot?.beacon);
    passed = Boolean(p?.reachedGoal && !p?.crashed);
    feedback = passed
      ? hasMissionBeacon
        ? 'Beacon secured and landed safely!'
        : 'Landed right on target!'
      : p?.crashed
      ? 'Drone hit a hazard or boundary wall! Adjust your angle condition.'
      : hasMissionBeacon && !p?.hasBeacon
      ? 'Fly to pick up the amber beacon before heading to the green landing ring.'
      : 'Keep looping — steer toward the green landing ring until reached goal?';
  } else if (kind === 'music') {
    const expected = challenge?.expectedPitches || [];
    const actual = (sim.finalState?.notes || []).filter((n) => !n.isRest).map((n) => n.pitch);
    passed = expected.length > 0 && actual.length === expected.length && expected.every((p, i) => actual[i] === p);
    feedback = passed
      ? 'Perfect melody sequence!'
      : `Played [${actual.join(', ')}], expected [${expected.join(', ')}].`;
  } else {
    passed = Boolean(sim.finalState?.maze?.reachedGoal || sim.finalState?.pilot?.reachedGoal);
    feedback = passed ? 'Simulation solved!' : 'Keep adjusting your blocks and test again.';
  }

  let stars = 0;
  if (passed) {
    const budget = challenge?.optimalBlocks || 99;
    if (blockCount <= budget) stars = 3;
    else if (blockCount <= budget + 2) stars = 2;
    else stars = 1;

    if (stars < 3) {
      feedback = `${feedback} (Tip: trim to ≤ ${budget} blocks using loops/reusable logic for 3★!)`;
    }
  }

  return {
    passed,
    stars,
    feedback,
    sim,
    coverage,
  };
}

export function loadChallengeProgress() {
  try {
    const raw = globalThis.localStorage?.getItem(CHALLENGE_PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveChallengeWin(challengeId, stars = 1) {
  try {
    const current = loadChallengeProgress();
    const prevStars = Number(current[challengeId]?.stars || 0);
    current[challengeId] = {
      solved: true,
      stars: Math.max(prevStars, stars),
      updatedAt: Date.now(),
    };
    globalThis.localStorage?.setItem(CHALLENGE_PROGRESS_KEY, JSON.stringify(current));
    return current;
  } catch {
    return {};
  }
}
