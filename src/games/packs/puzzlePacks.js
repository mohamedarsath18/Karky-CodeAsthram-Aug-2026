/**
 * Handcrafted Play & Solve puzzle packs modeled after blockly.games + analytical debugging.
 * 5 packs across Maze, Geometry Turtle, Coordinate Pilot, Sound Loops, and Fix-the-Bug Detective.
 */

function buildPolygonSegments(sides, stepLen, turnDeg, startAngle = 0) {
  let x = 0;
  let y = 0;
  let heading = startAngle;
  const segments = [];
  for (let i = 0; i < sides; i++) {
    const rad = (heading * Math.PI) / 180;
    const nx = Math.round((x + stepLen * Math.cos(rad)) * 100) / 100;
    const ny = Math.round((y + stepLen * Math.sin(rad)) * 100) / 100;
    segments.push({ x1: x, y1: y, x2: nx, y2: ny });
    x = nx;
    y = ny;
    heading += turnDeg;
  }
  return segments;
}

export const CHALLENGE_PACKS = [
  {
    id: 'maze',
    title: 'Rover Maze',
    subtitle: 'Sequences, Loops & Sensor Decisions',
    accent: '#249E8E',
    conceptTag: 'Loops & Conditionals',
    levels: [
      {
        id: 'maze-1',
        packId: 'maze',
        kind: 'maze',
        levelNumber: 1,
        title: 'First Launch Steps',
        prompt: 'Guide the rover 3 tiles east to the glowing energy goal.',
        hint: 'Snap three "move forward" blocks together and run!',
        optimalBlocks: 3,
        allowedBlocks: ['stage_move_forward', 'stage_turn'],
        stageContext: {
          mode: 'maze',
          maze: {
            rows: 3,
            cols: 5,
            start: { row: 1, col: 0, dir: 0 },
            goal: { row: 1, col: 3 },
            walls: [
              [1, 1, 1, 1, 1],
              [0, 0, 0, 0, 1],
              [1, 1, 1, 1, 1],
            ],
          },
        },
      },
      {
        id: 'maze-2',
        packId: 'maze',
        kind: 'maze',
        levelNumber: 2,
        title: 'Right Angle Bend',
        prompt: 'Navigate around the canyon turn to reach the green beacon.',
        hint: 'Move forward twice, turn left toward North, then move forward twice.',
        optimalBlocks: 5,
        allowedBlocks: ['stage_move_forward', 'stage_turn'],
        stageContext: {
          mode: 'maze',
          maze: {
            rows: 4,
            cols: 4,
            start: { row: 2, col: 0, dir: 0 },
            goal: { row: 0, col: 2 },
            walls: [
              [1, 1, 0, 1],
              [1, 1, 0, 1],
              [0, 0, 0, 1],
              [1, 1, 1, 1],
            ],
          },
        },
      },
      {
        id: 'maze-3',
        packId: 'maze',
        kind: 'maze',
        levelNumber: 3,
        title: 'Power of Loops',
        prompt: 'Cross a 5-tile bridge using a Repeat loop instead of repeating blocks.',
        hint: 'Wrap a single "move forward" inside "repeat 5 times".',
        optimalBlocks: 3,
        allowedBlocks: ['stage_move_forward', 'stage_turn', 'controls_repeat_ext', 'essentials_num_literal'],
        stageContext: {
          mode: 'maze',
          maze: {
            rows: 3,
            cols: 6,
            start: { row: 1, col: 0, dir: 0 },
            goal: { row: 1, col: 5 },
            walls: [
              [1, 1, 1, 1, 1, 1],
              [0, 0, 0, 0, 0, 0],
              [1, 1, 1, 1, 1, 1],
            ],
          },
        },
      },
      {
        id: 'maze-4',
        packId: 'maze',
        kind: 'maze',
        levelNumber: 4,
        title: 'Staircase Pattern',
        prompt: 'Spot the repeating staircase pattern and climb all 3 steps!',
        hint: 'Inside "repeat 3 times": move forward, turn left, move forward, turn right.',
        optimalBlocks: 7,
        allowedBlocks: ['stage_move_forward', 'stage_turn', 'controls_repeat_ext', 'essentials_num_literal'],
        stageContext: {
          mode: 'maze',
          maze: {
            rows: 4,
            cols: 4,
            start: { row: 3, col: 0, dir: 0 },
            goal: { row: 0, col: 3 },
            walls: [
              [1, 1, 0, 0],
              [1, 0, 0, 1],
              [0, 0, 1, 1],
              [0, 0, 1, 1],
            ],
          },
        },
      },
      {
        id: 'maze-5',
        packId: 'maze',
        kind: 'maze',
        levelNumber: 5,
        title: 'Autonomous Wall Sensor',
        prompt: 'Use a while loop + path sensor so the rover solves the corridor itself.',
        hint: 'While not reached goal: if path clear ahead move forward, else turn right!',
        optimalBlocks: 7,
        allowedBlocks: [
          'stage_move_forward',
          'stage_turn',
          'stage_path_check',
          'stage_at_goal',
          'controls_whileUntil',
          'if_block',
          'essentials_logic_not',
        ],
        stageContext: {
          mode: 'maze',
          maze: {
            rows: 4,
            cols: 4,
            start: { row: 0, col: 0, dir: 0 },
            goal: { row: 3, col: 0 },
            walls: [
              [0, 0, 0, 0],
              [1, 1, 1, 0],
              [1, 1, 1, 0],
              [0, 0, 0, 0],
            ],
          },
        },
      },
      {
        id: 'maze-6',
        packId: 'maze',
        kind: 'maze',
        levelNumber: 6,
        title: 'Left-Hand Explorer',
        prompt: 'Solve a twisting labyrinth with both left and right corners.',
        hint: 'Check "path clear to the left" first, else "path clear ahead", else turn right.',
        optimalBlocks: 9,
        allowedBlocks: [
          'stage_move_forward',
          'stage_turn',
          'stage_path_check',
          'stage_at_goal',
          'controls_whileUntil',
          'if_block',
          'essentials_logic_not',
        ],
        stageContext: {
          mode: 'maze',
          maze: {
            rows: 5,
            cols: 5,
            start: { row: 4, col: 0, dir: 0 },
            goal: { row: 0, col: 2 },
            walls: [
              [1, 1, 0, 1, 1],
              [1, 1, 0, 0, 0],
              [1, 1, 1, 1, 0],
              [1, 0, 0, 0, 0],
              [0, 0, 1, 1, 1],
            ],
          },
        },
      },
    ],
  },
  {
    id: 'turtle',
    title: 'Turtle Pattern Lab',
    subtitle: 'Geometry, Angles & Loop Art',
    accent: '#3B5BDB',
    conceptTag: 'Angles & Geometry',
    levels: [
      {
        id: 'turtle-1',
        packId: 'turtle',
        kind: 'turtle',
        levelNumber: 1,
        title: 'Precision Square',
        prompt: 'Trace the 80px dashed square blueprint in 4 repeated sides.',
        hint: 'Repeat 4 times: move forward 80 pixels, then turn left 90 degrees.',
        optimalBlocks: 6,
        allowedBlocks: ['turtle_move_turn', 'turtle_pen_color', 'controls_repeat_ext', 'essentials_num_literal'],
        targetSegments: buildPolygonSegments(4, 80, 90, 0),
        stageContext: { mode: 'turtle' },
      },
      {
        id: 'turtle-2',
        packId: 'turtle',
        kind: 'turtle',
        levelNumber: 2,
        title: 'Angle Discovery: Triangle',
        prompt: 'Trace the equilateral triangle! Tip: exterior turns sum to 360°.',
        hint: '360° ÷ 3 sides = 120° external turn! Repeat 3 times: forward 90, left 120.',
        optimalBlocks: 6,
        allowedBlocks: ['turtle_move_turn', 'turtle_pen_color', 'controls_repeat_ext', 'essentials_num_literal'],
        targetSegments: buildPolygonSegments(3, 90, 120, 0),
        stageContext: { mode: 'turtle' },
      },
      {
        id: 'turtle-3',
        packId: 'turtle',
        kind: 'turtle',
        levelNumber: 3,
        title: 'Pentagon Seal',
        prompt: 'Trace the 5-sided pentagon. Divide 360° by 5 for the exact turn angle!',
        hint: 'Repeat 5 times: forward 65 pixels, turn left 72 degrees.',
        optimalBlocks: 6,
        allowedBlocks: ['turtle_move_turn', 'turtle_pen_color', 'controls_repeat_ext', 'essentials_num_literal'],
        targetSegments: buildPolygonSegments(5, 65, 72, 0),
        stageContext: { mode: 'turtle' },
      },
      {
        id: 'turtle-4',
        packId: 'turtle',
        kind: 'turtle',
        levelNumber: 4,
        title: '5-Point Cosmic Star',
        prompt: 'Draw the classic 5-point star by turning sharply 144° each spike.',
        hint: 'Repeat 5 times: forward 100 pixels, turn right 144 degrees.',
        optimalBlocks: 6,
        allowedBlocks: ['turtle_move_turn', 'turtle_pen_color', 'controls_repeat_ext', 'essentials_num_literal'],
        targetSegments: buildPolygonSegments(5, 100, -144, 0),
        stageContext: { mode: 'turtle' },
      },
      {
        id: 'turtle-5',
        packId: 'turtle',
        kind: 'turtle',
        levelNumber: 5,
        title: 'Hexagon Crystal',
        prompt: 'Build a symmetrical 6-sided crystal with 60px edges.',
        hint: '360° ÷ 6 = 60° turn! Repeat 6 times: forward 60, left 60.',
        optimalBlocks: 6,
        allowedBlocks: ['turtle_move_turn', 'turtle_pen_color', 'turtle_pen_size', 'controls_repeat_ext', 'essentials_num_literal'],
        targetSegments: buildPolygonSegments(6, 60, 60, 0),
        stageContext: { mode: 'turtle' },
      },
    ],
  },
  {
    id: 'pilot',
    title: 'Angle Pilot',
    subtitle: 'Coordinates, Headings & Multi-Branch Logic',
    accent: '#0F9488',
    conceptTag: 'Coordinates & Logic',
    levels: [
      {
        id: 'pilot-1',
        packId: 'pilot',
        kind: 'pilot',
        levelNumber: 1,
        title: 'Clear Sky Direct',
        prompt: 'Aim your drone directly Northeast (45°) toward the green landing ring.',
        hint: 'Use a repeat loop (or while not reached goal) with "fly heading 45°".',
        optimalBlocks: 4,
        allowedBlocks: ['stage_heading', 'stage_at_goal', 'controls_whileUntil', 'essentials_logic_not'],
        stageContext: {
          mode: 'pilot',
          pilot: {
            start: { x: 15, y: 15 },
            beacon: null,
            goal: { x: 80, y: 80 },
            walls: [],
          },
        },
      },
      {
        id: 'pilot-2',
        packId: 'pilot',
        kind: 'pilot',
        levelNumber: 2,
        title: 'Beacon Pickup & Return',
        prompt: 'First fly North (90°) to grab the amber beacon, then East (0°) to the landing ring!',
        hint: 'Inside while not at goal: if "does not have beacon?" fly 90°, else fly 0°.',
        optimalBlocks: 7,
        allowedBlocks: ['stage_heading', 'stage_has_item', 'stage_at_goal', 'if_block', 'controls_whileUntil', 'essentials_logic_not'],
        stageContext: {
          mode: 'pilot',
          pilot: {
            start: { x: 18, y: 18 },
            beacon: { x: 18, y: 82 },
            goal: { x: 82, y: 82 },
            walls: [{ x1: 35, y1: 50, x2: 75, y2: 50 }],
          },
        },
      },
      {
        id: 'pilot-3',
        packId: 'pilot',
        kind: 'pilot',
        levelNumber: 3,
        title: 'Coordinate Barrier',
        prompt: 'Use your live X & Y coordinates to fly around the red firewall!',
        hint: 'Check if my y position < 80 fly 90°, else fly 0° around the central wall.',
        optimalBlocks: 8,
        allowedBlocks: [
          'stage_heading',
          'stage_coord',
          'stage_at_goal',
          'essentials_num_compare',
          'essentials_num_literal',
          'if_block',
          'controls_whileUntil',
          'essentials_logic_not',
        ],
        stageContext: {
          mode: 'pilot',
          pilot: {
            start: { x: 18, y: 20 },
            beacon: { x: 20, y: 80 },
            goal: { x: 85, y: 20 },
            walls: [{ x1: 52, y1: 10, x2: 52, y2: 65 }],
          },
        },
      },
    ],
  },
  {
    id: 'music',
    title: 'Beat Sequencer',
    subtitle: 'Functions, Loops & Musical Timing',
    accent: '#DC5878',
    conceptTag: 'Patterns & Functions',
    levels: [
      {
        id: 'music-1',
        packId: 'music',
        kind: 'music',
        levelNumber: 1,
        title: 'Ascending Arpeggio',
        prompt: 'Compose the bright 4-note triad chime: C4 → E4 → G4 → C5.',
        hint: 'Stack four "play note" blocks matching C4, E4, G4, and C5.',
        optimalBlocks: 4,
        allowedBlocks: ['stage_play_note', 'stage_rest'],
        expectedPitches: ['C4', 'E4', 'G4', 'C5'],
        stageContext: { mode: 'music' },
      },
      {
        id: 'music-2',
        packId: 'music',
        kind: 'music',
        levelNumber: 2,
        title: 'Ostinato Loop Riff',
        prompt: 'Play the repeating pulse (C4 → G4) three times using a Repeat loop!',
        hint: 'Put C4 and G4 inside a "repeat 3 times" block instead of 6 separate blocks.',
        optimalBlocks: 5,
        allowedBlocks: ['stage_play_note', 'controls_repeat_ext', 'essentials_num_literal'],
        expectedPitches: ['C4', 'G4', 'C4', 'G4', 'C4', 'G4'],
        stageContext: { mode: 'music' },
      },
      {
        id: 'music-3',
        packId: 'music',
        kind: 'music',
        levelNumber: 3,
        title: 'Call & Response Chorus',
        prompt: 'Compose E4 → D4 → C4 → D4 → E4 → E4 using clean loops/sequences.',
        hint: 'Break the melody into reusable pieces and check the live synth bars.',
        optimalBlocks: 7,
        allowedBlocks: ['stage_play_note', 'stage_rest', 'controls_repeat_ext', 'essentials_num_literal'],
        expectedPitches: ['E4', 'D4', 'C4', 'D4', 'E4', 'E4'],
        stageContext: { mode: 'music' },
      },
    ],
  },
  {
    id: 'debug',
    title: 'Bug Detective',
    subtitle: 'Trace Failing Logic & Repair Broken Code',
    accent: '#C26518',
    conceptTag: 'Analytical Debugging',
    levels: [
      {
        id: 'debug-1',
        packId: 'debug',
        kind: 'turtle',
        levelNumber: 1,
        title: 'Unfinished Triangle',
        prompt: 'This triangle stops after only 2 sides! Spot the off-by-one bug and fix it.',
        hint: 'Look at the repeat count (2) vs a 3-sided triangle.',
        optimalBlocks: 5,
        allowedBlocks: ['turtle_move_turn', 'controls_repeat_ext', 'essentials_num_literal'],
        targetSegments: buildPolygonSegments(3, 90, 120, 0),
        stageContext: { mode: 'turtle' },
        starterXml: `<xml xmlns="https://developers.google.com/blockly/xml">
          <block type="controls_repeat_ext" x="30" y="30">
            <value name="TIMES"><block type="essentials_num_literal"><field name="NUM">2</field></block></value>
            <statement name="DO">
              <block type="turtle_move_turn">
                <field name="DIRECTION">FORWARD</field>
                <value name="VALUE"><block type="essentials_num_literal"><field name="NUM">90</field></block></value>
                <next>
                  <block type="turtle_move_turn">
                    <field name="DIRECTION">LEFT</field>
                    <value name="VALUE"><block type="essentials_num_literal"><field name="NUM">120</field></block></value>
                  </block>
                </next>
              </block>
            </statement>
          </block>
        </xml>`,
      },
      {
        id: 'debug-2',
        packId: 'debug',
        kind: 'maze',
        levelNumber: 2,
        title: 'Wrong Way Turn',
        prompt: 'The rover keeps slamming south into the wall at the corner. Fix the turn block!',
        hint: 'Run Stage once to see where it bumps, then switch "turn right" to "turn left".',
        optimalBlocks: 5,
        allowedBlocks: ['stage_move_forward', 'stage_turn'],
        stageContext: {
          mode: 'maze',
          maze: {
            rows: 4,
            cols: 4,
            start: { row: 2, col: 0, dir: 0 },
            goal: { row: 0, col: 2 },
            walls: [
              [1, 1, 0, 1],
              [1, 1, 0, 1],
              [0, 0, 0, 1],
              [1, 1, 1, 1],
            ],
          },
        },
        starterXml: `<xml xmlns="https://developers.google.com/blockly/xml">
          <block type="stage_move_forward" x="30" y="30">
            <next>
              <block type="stage_move_forward">
                <next>
                  <block type="stage_turn">
                    <field name="DIR">RIGHT</field>
                    <next>
                      <block type="stage_move_forward">
                        <next>
                          <block type="stage_move_forward"></block>
                        </next>
                      </block>
                    </next>
                  </block>
                </next>
              </block>
            </next>
          </block>
        </xml>`,
      },
      {
        id: 'debug-3',
        packId: 'debug',
        kind: 'pilot',
        levelNumber: 3,
        title: 'Reversed Beacon Check',
        prompt: 'The drone ignores the beacon and skips right past! Fix the beacon condition.',
        hint: 'Flip "has beacon?" to "does not have beacon?" so it heads North (90°) first.',
        optimalBlocks: 7,
        allowedBlocks: ['stage_heading', 'stage_has_item', 'stage_at_goal', 'if_block', 'controls_whileUntil', 'essentials_logic_not'],
        stageContext: {
          mode: 'pilot',
          pilot: {
            start: { x: 18, y: 18 },
            beacon: { x: 18, y: 82 },
            goal: { x: 82, y: 82 },
            walls: [],
          },
        },
        starterXml: `<xml xmlns="https://developers.google.com/blockly/xml">
          <block type="controls_whileUntil" x="30" y="30">
            <field name="MODE">WHILE</field>
            <value name="BOOL">
              <block type="essentials_logic_not">
                <value name="BOOL"><block type="stage_at_goal"></block></value>
              </block>
            </value>
            <statement name="DO">
              <block type="if_block">
                <value name="IF0"><block type="stage_has_item"><field name="STATE">HAS</field></block></value>
                <statement name="DO0"><block type="stage_heading"><field name="ANGLE">90</field></block></statement>
                <statement name="ELSE"><block type="stage_heading"><field name="ANGLE">0</field></block></statement>
              </block>
            </statement>
          </block>
        </xml>`,
      },
    ],
  },
];

export function getAllChallenges() {
  return CHALLENGE_PACKS.flatMap((pack) => pack.levels);
}

export function getChallengeById(id) {
  return getAllChallenges().find((c) => c.id === id) || null;
}
