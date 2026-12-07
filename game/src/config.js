// Tide Cup — Harbor Lights FC: every tuning number, name and table in one place.
// The game is a fixed 1280x720 logical canvas; the renderer scales it to the window.
export const W = 1280;
export const H = 720;
export const STEP = 1 / 60;

// Pitch rectangle (left) and HUD panel (right). Top bar sits above the pitch.
export const PITCH = { x: 24, y: 58, w: 892, h: 642 };
export const HUD = { x: 928, y: 58, w: 328, h: 642 };
export const TOPBAR = { x: 24, y: 8, w: 1232, h: 42 };
export const GOAL_MOUTH = 116; // goal height in pitch units
export const GOAL_DEPTH = 18;

// A full 90-minute match lasts about 150 real seconds: 0.6 match-minutes per second.
export const MINUTES_PER_SECOND = 0.6;
export const MATCH_SECONDS = 150;
export const HALF_SECONDS = 75;

export const PALETTE = {
  pitchA: '#3f9e4d', pitchB: '#379245', line: '#eaf6ec', home: '#14b8a6',
  homeDark: '#0f766e', homeNum: '#ffffff', away: '#e11d48', awayDark: '#9f1239',
  ball: '#f8fafc', panel: '#101a2e', panel2: '#16233c', text: '#eef2f7',
  muted: '#93a4bd', gold: '#f2c94c', accent: '#38bdf8', red: '#ef4444',
  yellow: '#facc15', green: '#4ade80', crowd: '#f472b6',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// Harbor Lights FC — the home XI. Stats are 55..92; stamina is 0..100 at kick-off.
export const HOME_SQUAD = [
  { name: 'Bram Kettle', num: 1, pos: 'GK', pace: 62, shoot: 40, pass: 68, stamina: 88 },
  { name: 'Maro Tindall', num: 2, pos: 'DF', pace: 74, shoot: 52, pass: 70, stamina: 84 },
  { name: 'Joss Harrow', num: 3, pos: 'DF', pace: 71, shoot: 48, pass: 66, stamina: 82 },
  { name: 'Ilya Voss', num: 4, pos: 'DF', pace: 76, shoot: 55, pass: 72, stamina: 85 },
  { name: 'Fenwick Hale', num: 5, pos: 'DF', pace: 73, shoot: 50, pass: 68, stamina: 83 },
  { name: 'Tomas Wren', num: 6, pos: 'MF', pace: 78, shoot: 66, pass: 82, stamina: 86 },
  { name: 'Sable Okafor', num: 7, pos: 'MF', pace: 84, shoot: 70, pass: 80, stamina: 87 },
  { name: 'Rook Calloway', num: 8, pos: 'MF', pace: 80, shoot: 68, pass: 84, stamina: 85 },
  { name: 'Nia Storme', num: 9, pos: 'MF', pace: 86, shoot: 72, pass: 78, stamina: 88 },
  { name: 'Kito Marlowe', num: 10, pos: 'FW', pace: 89, shoot: 88, pass: 74, stamina: 86 },
  { name: 'Asha Lindqvist', num: 11, pos: 'FW', pace: 87, shoot: 86, pass: 76, stamina: 85 },
];
export const HOME_BENCH = [
  { name: 'Perrin Sloane', num: 12, pos: 'MF', pace: 76, shoot: 64, pass: 78, stamina: 90 },
  { name: 'Dario Fenn', num: 13, pos: 'FW', pace: 82, shoot: 78, pass: 66, stamina: 88 },
  { name: 'Wrenna Cobb', num: 14, pos: 'DF', pace: 72, shoot: 46, pass: 64, stamina: 90 },
  { name: 'Otto Brine', num: 15, pos: 'GK', pace: 58, shoot: 38, pass: 62, stamina: 90 },
];

// The five Tide Cup rounds, in order. Difficulty rises: speed, press, keeper, finishing.
export const RIVALS = [
  { name: 'Saltwind Rovers', short: 'SALTWIND', colour: '#f59e0b', speed: 0.86, press: 0.45, keeper: 0.55, finish: 0.5, form: 'W D L W D', note: 'Slow back line, loose marking — run at them.' },
  { name: 'Cinder Quay Athletic', short: 'CINDER QUAY', colour: '#78716c', speed: 0.92, press: 0.6, keeper: 0.62, finish: 0.58, form: 'W W D L W', note: 'Presses in packs; pass around the first man.' },
  { name: 'Northgate Falcons', short: 'NORTHGATE', colour: '#6366f1', speed: 0.97, press: 0.68, keeper: 0.7, finish: 0.66, form: 'W W W D W', note: 'Organised defence, quick counters. Be patient.' },
  { name: 'Embervale United', short: 'EMBERVALE', colour: '#dc2626', speed: 1.02, press: 0.8, keeper: 0.78, finish: 0.74, form: 'W W W W D', note: 'High press, strong keeper. Use the wings.' },
  { name: 'Stormbreak City', short: 'STORMBREAK', colour: '#0ea5e9', speed: 1.08, press: 0.88, keeper: 0.86, finish: 0.84, form: 'W W W W W', note: 'The champions. Clinical, fast, ruthless.' },
];
export const ROUND_NAMES = ['First Round', 'Second Round', 'Quarter-Final', 'Semi-Final', 'THE FINAL'];
export const ROUND_LABELS = ['ROUND 1 · FIRST ROUND', 'ROUND 2 · SECOND ROUND', 'ROUND 3 · QUARTER-FINAL', 'ROUND 4 · SEMI-FINAL', 'ROUND 5 · THE FINAL'];

export const WEATHERS = [
  { id: 'clear', label: 'Clear', icon: '☀', ballFriction: 1.0, slip: 0, wind: 0, note: 'A perfect evening at Lantern Bay.' },
  { id: 'rain', label: 'Rain', icon: '☂', ballFriction: 0.55, slip: 0.06, wind: 0, note: 'Wet pitch — the ball slides further, players slip.' },
  { id: 'wind', label: 'Wind', icon: '≋', ballFriction: 0.9, slip: 0, wind: 60, note: 'A stiff sea wind pushes long balls sideways.' },
];

export const FORMATIONS = {
  '4-4-2': [
    [0.06, 0.5], [0.24, 0.14], [0.24, 0.38], [0.24, 0.62], [0.24, 0.86],
    [0.46, 0.14], [0.46, 0.38], [0.46, 0.62], [0.46, 0.86],
    [0.68, 0.36], [0.68, 0.64],
  ],
  '4-3-3': [
    [0.06, 0.5], [0.24, 0.14], [0.24, 0.38], [0.24, 0.62], [0.24, 0.86],
    [0.44, 0.25], [0.44, 0.5], [0.44, 0.75],
    [0.66, 0.2], [0.68, 0.5], [0.66, 0.8],
  ],
  '3-5-2': [
    [0.06, 0.5], [0.24, 0.22], [0.24, 0.5], [0.24, 0.78],
    [0.46, 0.1], [0.46, 0.32], [0.46, 0.5], [0.46, 0.68], [0.46, 0.9],
    [0.68, 0.36], [0.68, 0.64],
  ],
};

// Transfer market: fresh invented names, one flavour line each.
export const MARKET_POOL = [
  { name: 'Juno Tidewell', pos: 'FW', pace: 88, shoot: 84, pass: 70, stamina: 84, price: 420, flavour: 'Scores headers from nowhere.' },
  { name: 'Bramwell Odo', pos: 'MF', pace: 80, shoot: 72, pass: 90, stamina: 86, price: 380, flavour: 'A metronome with a left foot.' },
  { name: 'Cleo Vantyne', pos: 'DF', pace: 85, shoot: 55, pass: 74, stamina: 90, price: 340, flavour: 'Wins every race to the ball.' },
  { name: 'Haldor Pike', pos: 'FW', pace: 92, shoot: 82, pass: 64, stamina: 80, price: 460, flavour: 'Fastest feet on the coast.' },
  { name: 'Mira Solberg', pos: 'MF', pace: 83, shoot: 78, pass: 86, stamina: 84, price: 400, flavour: 'Sees passes nobody else sees.' },
  { name: 'Edric Marlowe', pos: 'DF', pace: 78, shoot: 50, pass: 70, stamina: 88, price: 300, flavour: 'Kito’s cousin. Same temper.' },
  { name: 'Sana Idris', pos: 'FW', pace: 86, shoot: 88, pass: 72, stamina: 82, price: 440, flavour: 'A finisher from twelve yards out.' },
  { name: 'Tove Halvorsen', pos: 'GK', pace: 64, shoot: 42, pass: 72, stamina: 90, price: 320, flavour: 'Hands like harbour cranes.' },
  { name: 'Kip Ashdown', pos: 'MF', pace: 88, shoot: 66, pass: 82, stamina: 92, price: 360, flavour: 'Runs all day, then runs more.' },
];

export const COINS = { win: 300, draw: 120, loss: 40, perGoal: 25, cleanSheet: 10 };
export const STADIUM = 'Lantern Bay Stadium';
export const COMPETITION = 'TIDE CUP';
export const BEST_KEY = 'tide-cup-best';
