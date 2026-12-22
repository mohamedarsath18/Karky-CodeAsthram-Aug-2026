import test from 'node:test';
import assert from 'node:assert/strict';
import * as Blockly from 'blockly';
import 'blockly/blocks';
import { pythonGenerator } from 'blockly/python';
import { javascriptGenerator } from 'blockly/javascript';

import '../src/generators/python.js';
import '../src/modules/stage_blocks.js';
import '../src/generators/python/stage.js';
import '../src/generators/javascript/stage.js';
import { existsSync, readFileSync } from 'node:fs';
import { getToolboxConfig } from '../src/toolbox/toolboxConfig.js';
import {
  executeStageProgram,
  computePathCoverage,
  classifyStageApplicability,
} from '../src/engine/stageEngine.js';
import {
  CHALLENGE_PACKS,
  getAllChallenges,
} from '../src/games/packs/puzzlePacks.js';
import {
  evaluateChallengeSolution,
  buildChallengeToolboxConfig,
} from '../src/games/challengeEngine.js';
import {
  computeCornerControlsLayout,
  computeSafeFramePlacement,
  shiftBlocksClearOfObstructions,
} from '../src/utils/canvasControls.js';
import { captureWorkspaceScreenshot, computeBlockExportFrame } from '../src/modules/screenshot.js';
import { executeJSCode } from '../src/utils/jsRunner.js';
import { analyzeProgramRuntime } from '../src/utils/runtimeClassifier.js';
import { createZipBlob, buildLocalIdeProjectEntries } from '../src/utils/projectBundler.js';
import { buildCommandPaletteItems } from '../src/utils/commandPaletteIndex.js';
import { installBlocklyModernDialogs } from '../src/utils/blocklyDialog.js';
import { exportClassroomBundle, importClassroomBundle, saveNamedProject } from '../src/utils/workspaceStorage.js';

test('Core Visual toolbox declutters Python to <= 10 categories while Pro mode restores advanced libraries', () => {
  const coreCfg = getToolboxConfig('python', { proMode: false });
  const coreCats = coreCfg.contents.filter((item) => item.kind === 'category').map((c) => c.name);

  assert.ok(coreCats.length <= 10, `Core Python toolbox has ${coreCats.length} categories (${coreCats.join(', ')}), expected <= 10`);
  assert.ok(coreCats.includes('Stage & Turtle'));
  assert.ok(coreCats.includes('Sensors & Maze'));
  assert.ok(!coreCats.includes('Pandas'), 'Core toolbox must hide Pandas by default');
  assert.ok(!coreCats.includes('Scikit-learn'), 'Core toolbox must hide Scikit-learn by default');
  assert.ok(!coreCats.includes('Requests'), 'Core toolbox must hide Requests by default');

  const proCfg = getToolboxConfig('python', { proMode: true });
  const proCats = proCfg.contents.filter((item) => item.kind === 'category').map((c) => c.name);
  assert.ok(proCats.includes('Pandas'), 'Pro toolbox restores Pandas');
  assert.ok(proCats.includes('NumPy'), 'Pro toolbox restores NumPy');
  assert.ok(proCats.includes('Scikit-learn'), 'Pro toolbox restores Scikit-learn');
});

test('Interactive Stage & Sensor blocks generate valid Python and JavaScript code', () => {
  const ws = new Blockly.Workspace();
  try {
    const xml = `<xml xmlns="https://developers.google.com/blockly/xml">
      <block type="stage_move_forward" x="20" y="20">
        <next>
          <block type="stage_turn">
            <field name="DIR">RIGHT</field>
            <next>
              <block type="stage_play_note">
                <field name="NOTE">C4</field>
                <field name="BEATS">0.5</field>
              </block>
            </next>
          </block>
        </next>
      </block>
    </xml>`;
    Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(xml), ws);

    const py = pythonGenerator.workspaceToCode(ws);
    const js = javascriptGenerator.workspaceToCode(ws);
    assert.match(py, /stage\.move_forward\(\)/);
    assert.match(py, /stage\.turn_right\(\)/);
    assert.match(py, /stage\.play_note\(['"]C4['"],\s*0\.5\)/);

    assert.match(js, /stage\.moveForward\(\)/);
    assert.match(js, /stage\.turnRight\(\)/);
    assert.match(js, /stage\.playNote\(['"]C4['"],\s*0\.5\)/);
  } finally {
    ws.dispose();
  }
});

test('stageEngine simulates Python Turtle square, Maze sensor navigation, and Music notes', () => {
  const turtleCode = `
import turtle
for _ in range(4):
    turtle.forward(60)
    turtle.right(90)
`;
  const turtleRes = executeStageProgram(turtleCode, 'python');
  assert.equal(turtleRes.status, 'success');
  assert.equal(turtleRes.detectedKind, 'turtle');
  assert.ok(turtleRes.finalState.lines.length >= 4);
  const coverage = computePathCoverage(turtleRes.finalState.lines, [
    { x1: 0, y1: 0, x2: 60, y2: 0 },
    { x1: 60, y1: 0, x2: 60, y2: -60 },
    { x1: 60, y1: -60, x2: 0, y2: -60 },
    { x1: 0, y1: -60, x2: 0, y2: 0 },
  ]);
  assert.ok(coverage >= 0.95, `Expected square path coverage >= 0.95, got ${coverage}`);

  const mazeRes = executeStageProgram(
    `
while not stage.at_goal():
    if stage.path_clear('ahead'):
        stage.move_forward()
    else:
        stage.turn_left()
`,
    'python',
    {
      maze: {
        rows: 3,
        cols: 3,
        start: { row: 2, col: 0, dir: 0 }, // 0=East, 1=South, 2=West, 3=North
        goal: { row: 0, col: 2 },
        walls: [
          [0, 0, 0],
          [1, 1, 0],
          [0, 0, 0],
        ],
      },
    }
  );
  assert.equal(mazeRes.status, 'success');
  assert.equal(mazeRes.detectedKind, 'maze');
  assert.equal(mazeRes.finalState.maze.reachedGoal, true);

  const musicRes = executeStageProgram(
    `stage.play_note('C4', 1)\nstage.play_note('E4', 0.5)`,
    'python'
  );
  assert.equal(musicRes.status, 'success');
  assert.equal(musicRes.detectedKind, 'music');
  assert.equal(musicRes.finalState.notes.length, 2);
});

test('Play Arcade challengeEngine validates Maze, Turtle, Pilot, Music, and Bug Detective with 3-star budget scoring', () => {
  assert.equal(CHALLENGE_PACKS.length, 5);
  const all = getAllChallenges();
  assert.ok(all.length >= 20, `Expected >= 20 puzzle levels, got ${all.length}`);

  // 1. Challenge toolbox strictly focuses blocks to allowed list
  const maze1 = all.find((c) => c.id === 'maze-1');
  const microToolbox = buildChallengeToolboxConfig(maze1.allowedBlocks);
  const blockTypes = microToolbox.contents
    .flatMap((c) => c.contents || [])
    .map((b) => b.type);
  assert.deepEqual(blockTypes, maze1.allowedBlocks);

  // Pilot/Maze whileUntil defaults to UNTIL + repeat has shadow count
  const pilot1 = all.find((c) => c.id === 'pilot-1');
  const pilotToolbox = buildChallengeToolboxConfig(pilot1.allowedBlocks);
  const untilBlock = pilotToolbox.contents[0].contents.find((b) => b.type === 'controls_whileUntil');
  assert.equal(untilBlock?.fields?.MODE, 'UNTIL');

  // 0-move pilot run gives clear zero-move feedback without mentioning a non-existent beacon
  const pilotNoMoves = evaluateChallengeSolution(
    pilot1,
    'while stage.at_goal():\n    stage.fly(45)',
    'python',
    3
  );
  assert.equal(pilotNoMoves.passed, false);
  assert.ok(!/beacon/i.test(pilotNoMoves.feedback), 'pilot-1 has no beacon so feedback must not mention beacon');
  assert.match(pilotNoMoves.feedback, /No moves|until|goal/i);

  // 2. Solving maze-1 within optimal block budget yields 3 stars
  const mazeWin = evaluateChallengeSolution(
    maze1,
    'stage.move_forward()\nstage.move_forward()\nstage.move_forward()',
    'python',
    maze1.optimalBlocks
  );
  assert.equal(mazeWin.passed, true);
  assert.equal(mazeWin.stars, 3);

  // 3. Solving with bloated blocks yields fewer stars
  const mazeBloat = evaluateChallengeSolution(
    maze1,
    'stage.move_forward()\nstage.move_forward()\nstage.move_forward()',
    'python',
    maze1.optimalBlocks + 5
  );
  assert.equal(mazeBloat.passed, true);
  assert.equal(mazeBloat.stars, 1);

  // 4. Bug Detective pack supplies broken starterXml that initially fails
  const debugBug1 = all.find((c) => c.id === 'debug-1');
  assert.ok(debugBug1.starterXml?.includes('<xml'));
  const brokenAttempt = evaluateChallengeSolution(
    debugBug1,
    'import turtle\nfor _ in range(2):\n    turtle.forward(90)\n    turtle.left(120)',
    'python',
    4
  );
  assert.equal(brokenAttempt.passed, false);
  const fixedAttempt = evaluateChallengeSolution(
    debugBug1,
    'import turtle\nfor _ in range(3):\n    turtle.forward(90)\n    turtle.left(120)',
    'python',
    4
  );
  assert.equal(fixedAttempt.passed, true);

  // 5. Debug-1 starter XML has clean off-by-one bug without dummy 0-deg turns
  assert.ok(!debugBug1.starterXml.includes('>0</field>'));
});

test('Play Hub and Active Play UI prevent tab crushing, flyout overlap, and NaN initial rover', async () => {
  const hubCss = readFileSync('src/games/ChallengeHubModal.css', 'utf8');
  assert.match(hubCss, /\.challenge-hub-header[\s\S]*flex-shrink:\s*0/);
  assert.match(hubCss, /\.challenge-packs-strip[\s\S]*flex-shrink:\s*0/);
  assert.match(hubCss, /\.challenge-hub-body/);

  const appSrc = readFileSync('src/App.jsx', 'utf8');
  assert.match(appSrc, /in-challenge/);
  assert.match(appSrc, /onExitChallenge/);

  // Mission banner docks inside CodePanel instead of floating over flyout
  const bannerCss = readFileSync('src/games/ChallengeBanner.css', 'utf8');
  assert.doesNotMatch(bannerCss, /left:\s*252px/);

  // Stage normalizes maze start row/col cleanly so rover renders before clicking Run
  const stageMod = await import('../src/components/stage/stageDefaults.js');
  const normalizedMaze = stageMod.resolveMazeDisplayState({
    rows: 3,
    cols: 5,
    start: { row: 1, col: 0, dir: 0 },
    goal: { row: 1, col: 3 },
    walls: [],
  });
  assert.equal(normalizedMaze.row, 1);
  assert.equal(normalizedMaze.col, 0);
  assert.equal(normalizedMaze.dir, 0);

  // Step-by-step action labels + safe bottom toast placement (zero overlap with CodePanel header/Dock)
  const simSteps = executeStageProgram('stage.move_forward()\nstage.turn_left()', 'python');
  assert.ok(simSteps.frames.every((f) => typeof f.actionLabel === 'string' && f.actionLabel.length > 0));
  const toastCss = readFileSync('src/components/common/ToastNotification.css', 'utf8');
  assert.match(toastCss, /bottom:\s*\d+px/);

  // Smooth step-by-step animation frames across Sorting, Music beat sweep, Loops, and Science Labs
  const sortSim = executeStageProgram('nums = [8, 3, 6, 1]\nres = sorted(nums)', 'python');
  assert.equal(sortSim.status, 'success');
  assert.equal(sortSim.detectedKind, 'sort');
  assert.ok(sortSim.frames.length >= 3, `Expected multi-step sort swap frames, got ${sortSim.frames.length}`);
  assert.deepEqual(sortSim.frames[sortSim.frames.length - 1].sortSnapshot.values, [1, 3, 6, 8]);

  const musicBeatSim = executeStageProgram("stage.play_note('C4', 1)\nstage.rest(0.5)\nstage.play_note('E4', 1)", 'python');
  assert.equal(musicBeatSim.frames[2].note.beatStart, 1.5);
  assert.equal(musicBeatSim.frames[2].note.beatEnd, 2.5);

  const rocketLoopSim = executeStageProgram(
    'a = 5\nb = 3\nc = 2\ndef rocket_height(t):\n    return a * t * t + b * t + c\nfor time in range(4):\n    height = rocket_height(time)\n    print(height)',
    'python'
  );
  assert.equal(rocketLoopSim.status, 'success');
  assert.ok(rocketLoopSim.frames.length >= 4, `Expected multi-step frames for rocket loop, got ${rocketLoopSim.frames.length}`);
  assert.equal(rocketLoopSim.simulationKind, 'rocket');

  const visualStageSrc = readFileSync('src/components/stage/VisualStage.jsx', 'utf8');
  assert.match(visualStageSrc, /playheadX/);
  assert.match(visualStageSrc, /interpVal/);
  assert.match(visualStageSrc, /simKind === 'rocket'/);
  assert.match(visualStageSrc, /simKind === 'guitar'/);
  assert.match(visualStageSrc, /simKind === 'aquarium'/);
  assert.match(visualStageSrc, /detectedKind === 'memory'/);
});

test('Stage applicability hides Stage on text-only scripts, resets on template change, and simulates input-based science labs', () => {
  // 1. Text-only programs do not claim a Stage view
  const helloStage = classifyStageApplicability('print("Hello, World!")', 'python', null);
  assert.equal(helloStage.applicable, false);

  const digestiveStage = classifyStageApplicability(
    "digestive_path = ['Mouth', 'Esophagus', 'Stomach']\nfor part in digestive_path:\n    print(part)",
    'python',
    null
  );
  assert.equal(digestiveStage.applicable, false);

  // 2. Science, Sorting, Turtle, Maze, Pilot, Music claim Stage with concrete educational outcomes
  const rocketStage = classifyStageApplicability(
    'def rocket_height(t):\n    return 5 * t * t\nfor time in range(4):\n    height = rocket_height(time)',
    'python',
    null
  );
  assert.equal(rocketStage.applicable, true);
  assert.equal(rocketStage.domain, 'rocket');
  assert.ok(rocketStage.learningGoal.length > 15);

  // 3. Input-based Aquarium template simulates smoothly on Stage without int("") failure
  const aquaSim = executeStageProgram(
    "fish = int(input('Enter number of fish: '))\nplants = int(input('Enter number of aquatic plants: '))\npumps = int(input('Enter number of oxygen pumps: '))\nrequired_support = fish // 2\nprint(required_support)",
    'python'
  );
  assert.equal(aquaSim.status, 'success');
  assert.equal(aquaSim.simulationKind, 'aquarium');
  assert.ok(aquaSim.frames.length >= 2);

  // 4. CodePanel resets stageSession when switching templates/code and omits duplicate static SimulationStage
  const codePanelSrc = readFileSync('src/components/CodePanel.jsx', 'utf8');
  assert.match(codePanelSrc, /setStageSession\(null\)/);
  assert.doesNotMatch(codePanelSrc, /SimulationStage/);
});

test('Play Lab starter positioning clears open flyout, starter code belongs only to Bug Detective, and sandbox snapshots stay isolated', () => {
  const placement = computeSafeFramePlacement({
    bounds: { left: 30, top: 30, right: 200, bottom: 260 },
    containerWidth: 1280,
    containerHeight: 800,
    absLeft: 0,
    absTop: 0,
    isToolboxCollapsed: false,
    isCodePanelOpen: true,
    isChallengeActive: true,
    flyoutWidth: 200,
  });
  const screenLeft = 30 * placement.scale + placement.scrollX;
  assert.ok(
    screenLeft >= 248,
    `Expected Play Lab starter blocks screenLeft (${screenLeft}) to clear 200px Play Flyout safely`
  );

  // Non-debug packs must start clean without prefilled blocks; only debug pack provides starterXml
  for (const pack of CHALLENGE_PACKS) {
    for (const lvl of pack.levels) {
      if (pack.id === 'debug') {
        assert.ok(Boolean(lvl.starterXml), `Expected ${lvl.id} to provide starterXml`);
      } else {
        assert.equal(Boolean(lvl.starterXml), false, `Expected ${lvl.id} to start with empty canvas`);
      }
    }
  }

  const bannerSrc = readFileSync('src/games/ChallengeBanner.jsx', 'utf8');
  assert.match(bannerSrc, /Starter Buggy Code/);
  assert.match(bannerSrc, /onResetChallenge/);

  const appSrc = readFileSync('src/App.jsx', 'utf8');
  assert.match(appSrc, /sandboxSnapshotRef/);
  assert.match(appSrc, /if \(activeChallengeRef\.current\) return;/);

  const editorSrc = readFileSync('src/components/BlocklyEditor.jsx', 'utf8');
  assert.match(editorSrc, /flyout\.MARGIN = 16/);
  assert.match(editorSrc, /flyout\?\.scrollToStart\?\.\(\)/);
  assert.match(editorSrc, /frameWorkspaceSafely\(ws/);
});

test('Play Lab shows Home button instead of useless sidebar toggle, stops crash loops cleanly, and avoids stage internal scrollbars', () => {
  const toolbarSrc = readFileSync('src/components/Toolbar.jsx', 'utf8');
  assert.match(toolbarSrc, /inGuidedLab \?/);
  assert.match(toolbarSrc, /toolbar-home-btn/);
  assert.match(toolbarSrc, /toolbar-brand-link/);

  // Broken debug-3 starter loop must stop cleanly right after wall impact with actionable guidance instead of 175+ crash frames
  const debug3 = getAllChallenges().find((c) => c.id === 'debug-3');
  const buggyPilotCode =
    'while not stage.at_goal():\n    if stage.has_beacon():\n        stage.fly(90)\n    else:\n        stage.fly(0)';
  const res = evaluateChallengeSolution(debug3, buggyPilotCode, 'python', 7);
  assert.equal(res.passed, false);
  assert.ok(
    res.sim.frames.length <= 15,
    `Expected pilot crash halt <= 15 frames instead of runaway frames, got ${res.sim.frames.length}`
  );
  assert.match(res.feedback, /beacon|wall/i);

  const bannerSrc = readFileSync('src/games/ChallengeBanner.jsx', 'utf8');
  assert.match(bannerSrc, /challenge-hint-popover/);
  assert.match(bannerSrc, /Dismiss hint/);

  const stageCss = readFileSync('src/components/stage/VisualStage.css', 'utf8');
  assert.match(stageCss, /\.visual-stage\.canvas-focused\s*\{[\s\S]*overflow:\s*hidden/);
});

test('Block screenshot exporter frames blocks-only bounds with even padding across all project sizes', () => {
  // Empty canvas guard
  assert.equal(computeBlockExportFrame(null).empty, true);
  assert.equal(computeBlockExportFrame({ x: 0, y: 0, width: 0, height: 0 }).empty, true);

  // Small 2-block stack gets tight frame + uniform 48px outer padding at 2x Retina
  const small = computeBlockExportFrame({ x: 30, y: 30, width: 140, height: 80 }, { padding: 48 });
  assert.equal(small.empty, false);
  assert.equal(small.viewX, 30 - 48);
  assert.equal(small.viewY, 30 - 48);
  assert.equal(small.exportWidth, 140 + 96);
  assert.equal(small.exportHeight, 80 + 96);
  assert.equal(small.scale, 2);
  assert.equal(small.canvasWidth, (140 + 96) * 2);
  assert.equal(small.canvasHeight, (80 + 96) * 2);

  // Huge off-screen project with negative coords keeps even padding and clamps max dimension safely <= 4096
  const huge = computeBlockExportFrame(
    { left: -400, top: -150, right: 2400, bottom: 2550 },
    { padding: 48 }
  );
  assert.equal(huge.empty, false);
  assert.equal(huge.viewX, -448);
  assert.equal(huge.viewY, -198);
  assert.equal(huge.exportWidth, 2800 + 96);
  assert.equal(huge.exportHeight, 2700 + 96);
  assert.ok(huge.canvasWidth <= 4096 && huge.canvasHeight <= 4096);

  const screenshotSrc = readFileSync('src/modules/screenshot.js', 'utf8');
  assert.match(screenshotSrc, /\.blocklyBlockCanvas/);
  assert.match(screenshotSrc, /toBlob\(/);
  assert.doesNotMatch(screenshotSrc, /html-to-image/);
  assert.match(screenshotSrc, /format === 'svg'/);
});

test('Phases 1-4: JS prompt pause/resume, star coaching, What-If science overrides, Classroom JSON bundle, lazy loaders, and PWA files', async () => {
  // Interactive JavaScript prompt() pause and resume parity
  const promptProgram = 'const name = prompt("Name:");\nconsole.log("Hello " + name);';
  const paused = await executeJSCode(promptProgram, []);
  assert.equal(paused.status, 'await_input');
  assert.equal(paused.prompt, 'Name:');
  const resumed = await executeJSCode(promptProgram, ['Asthram']);
  assert.equal(resumed.status, 'success');
  assert.match(resumed.output, /Hello Asthram/);

  // 1-2 star coaching tip on valid but unoptimized solution
  const maze1 = getAllChallenges().find((c) => c.id === 'maze-1');
  const verboseWin = evaluateChallengeSolution(
    maze1,
    'stage.move_forward()\nstage.turn_left()\nstage.turn_right()\nstage.move_forward()\nstage.move_forward()',
    'python',
    6
  );
  assert.equal(verboseWin.passed, true);
  assert.ok(verboseWin.stars < 3);
  assert.match(verboseWin.feedback, /3★/);

  // Interactive Science What-If overrides update Stage variables cleanly
  const aqua = executeStageProgram(
    "fish = int(input('fish:'))\nplants = int(input('plants:'))\npumps = int(input('pumps:'))\nrequired_support = fish // 2",
    'python',
    { sampleOverrides: { fish: 10, plants: 7, pumps: 6 } }
  );
  assert.equal(aqua.status, 'success');
  assert.equal(aqua.finalState.variables.fish, '10');
  assert.equal(aqua.finalState.variables.required_support, '5');

  const rocket = executeStageProgram(
    'a = 5\nb = 3\nc = 2\nheight = a * 2 * 2 + b * 2 + c',
    'python',
    { scienceOverrides: { a: 8, b: 1 } }
  );
  assert.equal(rocket.status, 'success');
  assert.equal(rocket.finalState.variables.height, '36');

  // Command palette includes Play Lab missions and SVG export, and excludes Java inside challenges
  const palette = buildCommandPaletteItems({
    currentLanguage: 'python',
    challenges: getAllChallenges(),
    isChallengeActive: true,
  });
  assert.ok(palette.some((i) => i.category === 'Play Lab'));
  assert.ok(palette.some((i) => i.actionId === 'capture-svg'));
  assert.equal(palette.some((i) => i.id === 'lang-java'), false);

  // Classroom pack bundle export/import round-trip (mock localStorage)
  const store = {};
  globalThis.window = {
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
  };
  saveNamedProject({ name: 'Demo', language: 'python', xml: '<xml><block type="text_print"></block></xml>' });
  const bundleJson = exportClassroomBundle();
  delete store['codeasthram-projects-v1'];
  const imported = importClassroomBundle(bundleJson);
  assert.equal(imported.importedProjects, 1);

  // Dead package cleanup, ESM type, lazy loaders, and PWA files exist
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.dependencies['react-icons'], undefined);
  assert.equal(pkg.dependencies['html-to-image'], undefined);
  assert.equal(existsSync('public/manifest.webmanifest'), true);
  assert.equal(existsSync('public/sw.js'), true);
  assert.equal(existsSync('src/modules/lazyModuleLoader.js'), true);
  assert.equal(existsSync('src/components/LanguageSelector.jsx'), false);
  assert.equal(existsSync('src/components/stage/SimulationStage.jsx'), false);
  assert.equal(typeof captureWorkspaceScreenshot, 'function');

  // Global .sr-only must be defined in src/styles.css so live announcements never occupy layout space
  const globalCss = readFileSync('src/styles.css', 'utf8');
  assert.match(globalCss, /\.sr-only\s*\{[\s\S]*width:\s*1px/);
});

test('Regression: CodePanel Editor CJS interop, XML-safe screenshot, sidebar collapse/shift, and Console-first input flow', () => {
  // 1) ESM/CJS Editor interop guard against React Error #130
  const codePanelSrc = readFileSync('src/components/CodePanel.jsx', 'utf8');
  assert.match(codePanelSrc, /EditorModule\?\.default \|\| EditorModule/);

  // 2) Screenshot XML-safe vector serializer (no raw document.styleSheets scraping)
  const screenshotSrc = readFileSync('src/modules/screenshot.js', 'utf8');
  assert.doesNotMatch(screenshotSrc, /document\.styleSheets/);
  assert.match(screenshotSrc, /data:image\/svg\+xml/);

  // 3) Collapsing sidebar uses display: none + obstruction recovery shifts blocks cleanly
  const toolboxCss = readFileSync('src/styles/toolbox.css', 'utf8');
  assert.match(toolboxCss, /\.main-layout\.toolbox-collapsed[\s\S]*display:\s*none\s*!important/);
  assert.equal(typeof shiftBlocksClearOfObstructions, 'function');

  // 4) Dock and onboarding card avoid overlaps when panels are open
  const dockCss = readFileSync('src/components/StudioDock.css', 'utf8');
  assert.match(dockCss, /\.main-layout\.toolbox-visible\.code-panel-open \.dock-btn-label[\s\S]*display:\s*none/);
  const stylesCss = readFileSync('src/styles.css', 'utf8');
  assert.match(stylesCss, /\.code-panel-open[\s\S]*var\(--panel-width/);

  // 5) Console-first input gating & exact userInputs simulation on Stage
  const aquaCode =
    "fish = int(input('Enter number of fish:'))\nplants = int(input('Enter number of aquatic plants:'))\npumps = int(input('Enter number of oxygen pumps:'))\nrequired_support = fish // 2\nprint('Aquarium ready')";
  const meta = classifyStageApplicability(aquaCode, 'python');
  assert.equal(meta.requiresInputs, true);
  assert.deepEqual(meta.inputPrompts, [
    'Enter number of fish:',
    'Enter number of aquatic plants:',
    'Enter number of oxygen pumps:',
  ]);

  const gated = executeStageProgram(aquaCode, 'python', { requireExplicitInputs: true });
  assert.equal(gated.status, 'needs_inputs');
  assert.equal(gated.frames.length, 0);
  assert.equal(gated.prompts.length, 3);

  const realRun = executeStageProgram(aquaCode, 'python', {
    requireExplicitInputs: true,
    userInputs: ['12', '8', '7'],
  });
  assert.equal(realRun.status, 'success');
  assert.equal(realRun.usedSampleInputs, false);
  assert.equal(realRun.finalState.variables.fish, '12');
  assert.equal(realRun.finalState.variables.required_support, '6');
  assert.deepEqual(
    realRun.appliedInputs.map((i) => i.value),
    ['12', '8', '7']
  );

  // VisualStage renders input gate card, handles 'None' variables safely, and removes unrequested science sliders
  const stageSrc = readFileSync('src/components/stage/VisualStage.jsx', 'utf8');
  assert.match(stageSrc, /stage-input-gate-card/);
  assert.doesNotMatch(stageSrc, /supportsScienceSliders/);
  assert.match(stageSrc, /raw === 'None'/);
  assert.doesNotMatch(codePanelSrc, /onClick=\{\(\) => \{\s*setActiveTab\('stage'\);\s*if \(!stageSession && code\.trim\(\)\) \{\s*const sim = executeStageProgram\(\s*code,\s*currentLanguage,\s*activeChallenge\?\.stageContext \|\| \{\}\s*\)/);
});

test('Zero-server tiered execution classifier, Local-IDE ZIP bundler, and strict client-only UI gates', async () => {
  // Core Python, JS, and Java -> instant browser Web Worker
  const pyWorker = analyzeProgramRuntime('import math\nx = math.sqrt(25)\nprint(x)', 'python');
  assert.equal(pyWorker.tier, 'worker');
  assert.equal(pyWorker.canRunInBrowser, true);
  assert.equal(pyWorker.canStepDebug, true);

  const jsWorker = analyzeProgramRuntime('const arr = [1, 2, 3]; console.log(arr.length);', 'javascript');
  assert.equal(jsWorker.tier, 'worker');
  assert.equal(jsWorker.canRunInBrowser, true);

  const javaWorker = analyzeProgramRuntime(
    'import java.util.ArrayList;\npublic class Main { public static void main(String[] args) { System.out.println("ok"); } }',
    'java'
  );
  assert.equal(javaWorker.tier, 'worker');
  assert.equal(javaWorker.canRunInBrowser, true);

  // Scientific & Data Python -> Pyodide WebAssembly tier in browser
  const pySci = analyzeProgramRuntime(
    'import numpy as np\nimport pandas as pd\nimport matplotlib.pyplot as plt\nfrom sklearn.linear_model import LinearRegression\nplt.plot([1, 2], [3, 4])\nplt.show()',
    'python'
  );
  assert.equal(pySci.tier, 'pyodide');
  assert.equal(pySci.canRunInBrowser, true);
  assert.equal(pySci.canStepDebug, false);
  assert.deepEqual(pySci.pyodidePackages, ['numpy', 'pandas', 'matplotlib', 'scikit-learn']);

  // Native GPU/CUDA, Web Servers, CORS HTTP, OS shells & Desktop JDK -> Local-IDE gated (no browser Run)
  const pyLocal = analyzeProgramRuntime(
    'import torch\nimport fastapi\nimport cv2\nimport requests\nprint("local only")',
    'python'
  );
  assert.equal(pyLocal.tier, 'local-ide');
  assert.equal(pyLocal.canRunInBrowser, false);
  assert.equal(pyLocal.canStepDebug, false);
  assert.ok(pyLocal.pipPackages.includes('torch'));
  assert.ok(pyLocal.pipPackages.includes('fastapi'));
  assert.ok(pyLocal.pipPackages.includes('uvicorn'));
  assert.ok(pyLocal.pipPackages.includes('opencv-python'));
  assert.ok(pyLocal.pipPackages.includes('requests'));

  const javaLocal = analyzeProgramRuntime(
    'import java.io.File;\npublic class Main { public static void main(String[] args) { new File("a.txt"); } }',
    'java'
  );
  assert.equal(javaLocal.tier, 'local-ide');
  assert.equal(javaLocal.canRunInBrowser, false);

  const jsLocal = analyzeProgramRuntime("import express from 'express'; const app = express();", 'javascript');
  assert.equal(jsLocal.tier, 'local-ide');
  assert.equal(jsLocal.canRunInBrowser, false);

  // ZIP bundle contains valid PK signature + source, requirements.txt, and README.md
  const entries = buildLocalIdeProjectEntries('import torch\nprint(torch.__version__)', 'python', pyLocal);
  assert.deepEqual(entries.map((e) => e.name), ['script.py', 'README.md', 'requirements.txt']);
  const zipBlob = createZipBlob(entries);
  const bytes = new Uint8Array(await zipBlob.arrayBuffer());
  assert.equal(bytes[0], 0x50); // P
  assert.equal(bytes[1], 0x4b); // K
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);

  // CodePanel uses zero server /api/run calls and Toolbar renders Local IDE CTA for gated projects
  const codePanelSrc = readFileSync('src/components/CodePanel.jsx', 'utf8');
  assert.doesNotMatch(codePanelSrc, /axios|\/api\/run|postWithFallback/);
  assert.match(codePanelSrc, /executePythonPyodideAsync/);
  assert.match(codePanelSrc, /console-local-ide-card/);

  const toolbarSrc = readFileSync('src/components/Toolbar.jsx', 'utf8');
  assert.match(toolbarSrc, /tier === 'local-ide'/);
  assert.match(toolbarSrc, /is-local-ide/);

  // Vite CSP allows Pyodide WASM CDN and Java generator handles block-plus-minus elseIfCount_ / hasElse_
  const viteCfg = readFileSync('vite.config.mjs', 'utf8');
  assert.match(viteCfg, /script-src[^;\n]*https:\/\/cdn\.jsdelivr\.net/);
  assert.match(viteCfg, /script-src-elem[^;\n]*https:\/\/cdn\.jsdelivr\.net/);
  assert.match(viteCfg, /connect-src[^;\n]*https:\/\/cdn\.jsdelivr\.net/);

  const javaNativeGen = readFileSync('src/generators/java/blockly_natives.js', 'utf8');
  assert.match(javaNativeGen, /elseIfCount_/);
  assert.match(javaNativeGen, /hasElse_/);

  // App awaits startupModulesReady before mounting BlocklyEditor for saved Java/JS/Pro sessions
  const appSrc = readFileSync('src/App.jsx', 'utf8');
  assert.match(appSrc, /startupModulesReady\s*&&\s*\(/);
});

test('Modern Glass Horizon Blockly native dialogs, flyout button, and context menu overrides', () => {
  const registered = {};
  const fakeBlockly = {
    dialog: {
      setAlert: (fn) => { registered.alert = fn; },
      setConfirm: (fn) => { registered.confirm = fn; },
      setPrompt: (fn) => { registered.prompt = fn; },
    },
  };
  assert.equal(installBlocklyModernDialogs(fakeBlockly), true);
  assert.equal(typeof registered.alert, 'function');
  assert.equal(typeof registered.confirm, 'function');
  assert.equal(typeof registered.prompt, 'function');

  const dlgSrc = readFileSync('src/utils/blocklyDialog.js', 'utf8');
  assert.match(dlgSrc, /showModal\(\)/);
  assert.match(dlgSrc, /closedby['"],\s*['"]any['"]/);

  const toolboxCss = readFileSync('src/styles/toolbox.css', 'utf8');
  assert.match(toolboxCss, /\.blocklyFlyoutButtonBackground/);
  assert.match(toolboxCss, /\.blocklyWidgetDiv \.blocklyMenu/);
  assert.match(toolboxCss, /\.blocklyDropDownDiv/);

  const stylesCss = readFileSync('src/styles.css', 'utf8');
  assert.match(stylesCss, /dialog\.blockly-modern-dialog/);
});

test('UI/UX Audit Pass & SVG Brand Logos: vector marks, coin flip, edge spark, external links, and zero-overlap fixes', () => {
  // Brand logos converted to SVG with subtle perimeter spark, coin-flip hover, and external URLs
  const brandSrc = readFileSync('src/components/icons/BrandLogos.jsx', 'utf8');
  assert.match(brandSrc, /CodeAsthramLogo/);
  assert.match(brandSrc, /KarkyAcademyLogo/);
  assert.match(brandSrc, /brand-code-coin/);
  assert.match(brandSrc, /logo-edge-spark/);
  assert.match(brandSrc, /kta-edge-spark/);

  const toolbarSrc = readFileSync('src/components/Toolbar.jsx', 'utf8');
  assert.match(toolbarSrc, /href="https:\/\/tarcin\.in"/);
  assert.match(toolbarSrc, /href="https:\/\/academy\.karky\.in\/about\.html"/);
  assert.match(toolbarSrc, /rel="noopener noreferrer"/);

  const toolbarCss = readFileSync('src/components/Toolbar.css', 'utf8');
  assert.match(toolbarCss, /rotateY\(360deg\)/);
  assert.match(toolbarCss, /brandEdgeSparkLoop/);
  assert.match(toolbarCss, /ktaOrbitSparkLoop/);

  // Corner controls prevent Trashcan / Backpack overlap and viewport bleed
  const layout1366 = computeCornerControlsLayout({
    viewMetrics: { width: 1142, height: 768 },
    absoluteMetrics: { left: 224, top: 0 },
  });
  assert.ok(layout1366.backpack.left + layout1366.backpack.width < layout1366.trash.left);
  assert.ok(layout1366.trash.left + layout1366.trash.width <= 1366);
  assert.ok(layout1366.trash.top + layout1366.trash.height <= 768);

  // Corner controls keep a calm fixed bottom-right home without chasing CodePanel across blocks
  const layoutPanel1366 = computeCornerControlsLayout(
    {
      viewMetrics: { width: 1142, height: 768 },
      absoluteMetrics: { left: 224, top: 0 },
    },
    { containerWidth: 1366, containerHeight: 768, isCodePanelOpen: true, codePanelWidth: 488 }
  );
  assert.equal(layoutPanel1366.trash.left, layout1366.trash.left);
  assert.equal(layoutPanel1366.backpack.left, layout1366.backpack.left);
  assert.ok(layoutPanel1366.trash.top + layoutPanel1366.trash.height <= 768);

  // Narrow viewport (`768x900`) still keeps bottom clearance above the single-row dock
  const layoutNarrow768 = computeCornerControlsLayout(
    {
      viewMetrics: { width: 768, height: 900 },
      absoluteMetrics: { left: 0, top: 0 },
    },
    { containerWidth: 768, containerHeight: 900 }
  );
  assert.ok(layoutNarrow768.trash.top + layoutNarrow768.trash.height <= 900 - 70);

  // Student-facing runtime classifier uses plain language without WASM/Sandbox jargon
  const pyWasmCheck = analyzeProgramRuntime('import numpy as np\nprint(np.array([1, 2]))', 'python');
  assert.equal(pyWasmCheck.tier, 'pyodide');
  assert.doesNotMatch(pyWasmCheck.badgeLabel, /WASM|Sandbox|Worker/i);
  assert.doesNotMatch(pyWasmCheck.reason, /WASM|WebAssembly|server load/i);

  // CodePanel separates empty state vs output DOM keys and header metadata cleanly
  const codePanelJsx = readFileSync('src/components/CodePanel.jsx', 'utf8');
  assert.match(codePanelJsx, /key="console-output"/);
  assert.match(codePanelJsx, /key="console-empty"/);
  assert.doesNotMatch(codePanelJsx, /Python WASM|Awaiting Stdin|Console Idle/);

  // Light Mode inline console uses dark ink without darkening dark Execution Console modal text
  const mainCss = readFileSync('src/styles.css', 'utf8');
  assert.match(mainCss, /\[data-theme="light"\]\s+\.console-inline-wrapper\s+\.execution-output/);
  assert.match(mainCss, /\[data-theme="light"\]\s+\.code-execution-modal\s+\.execution-output\s*\{[\s\S]*#EEF2F7/);

  // Split View header stays on top, Light Mode Console stays light, Hint is inline non-occluding
  const codePanelCss = readFileSync('src/CodePanel.css', 'utf8');
  assert.match(codePanelCss, /\.code-panel-header\s*\{[\s\S]*order:\s*-3/);
  assert.match(codePanelCss, /\[data-theme="light"\]\s+\.console-inline-wrapper\s*\{[\s\S]*background:\s*#F8FAFC/);

  const bannerCss = readFileSync('src/games/ChallengeBanner.css', 'utf8');
  assert.match(bannerCss, /\.challenge-hint-popover\s*\{[\s\S]*position:\s*relative/);

  const turtleBlocksSrc = readFileSync('src/modules/turtle/blocks.js', 'utf8');
  assert.doesNotMatch(turtleBlocksSrc, /turn %1 by %2 pixels/);
});
