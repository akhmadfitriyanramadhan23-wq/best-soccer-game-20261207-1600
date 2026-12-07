// Match state machine: kick-off, clock, goals, fouls and cards, subs, golden goal,
// penalties, full-time. Pure-ish over a plain state object; the renderer and main.js
// read the same object, and audio is triggered by the events this returns.
import { PITCH, FORMATIONS, MINUTES_PER_SECOND, MATCH_SECONDS, HALF_SECONDS, WEATHERS } from './config.js';
import { clamp, dist } from './random.js';
import { stepBall, checkGoal, behindGoal, moveToward, playerSpeed, drainStamina, pitchCenterY } from './physics.js';
import { stepTeammate, stepOpponent, keeperSaveChance, pickPressers, bestPassTarget, formationSpot } from './ai.js';

const AWAY_NAMES = [
  'Hob Marlowe', 'Pike Anselm', 'Tomas Brine', 'Wick Harrow', 'Sal Fenwick',
  'Orin Kettle', 'Dunstan Rye', 'Moss Calloway', 'Bram Tindall', 'Joss Voss',
  'Fen Hale', 'Ilya Storme', 'Rook Wren', 'Sable Pike', 'Nia Cobb',
  'Asha Fenn', 'Kito Sloane', 'Perrin Okafor', 'Dario Lindqvist', 'Tomas Voss',
];

export function makePlayer(base, home, x, y) {
  return {
    name: base.name, num: base.num, pos: base.pos, home,
    pace: base.pace, shoot: base.shoot, pass: base.pass,
    stamina: base.stamina, x, y, vx: 0, vy: 0,
    card: '', fouls: 0, goals: 0, rating: 6.5, injured: false,
  };
}

export function makeAwaySquad(rival, rng, seedOffset) {
  const names = [...AWAY_NAMES];
  // Rotate the name pool per rival so each team feels different.
  for (let i = 0; i < seedOffset * 3; i++) names.push(names.shift());
  const squad = [];
  const positions = ['GK', 'DF', 'DF', 'DF', 'DF', 'MF', 'MF', 'MF', 'MF', 'FW', 'FW'];
  for (let i = 0; i < 11; i++) {
    const q = 62 + Math.floor(rng() * 24) + Math.round(rival.speed * 6);
    squad.push({
      name: names[i], num: i + 1, pos: positions[i],
      pace: clamp(q, 55, 92), shoot: clamp(q - 4 + Math.floor(rng() * 8), 50, 92),
      pass: clamp(q - 2 + Math.floor(rng() * 8), 55, 92), stamina: 82 + Math.floor(rng() * 10),
    });
  }
  return squad;
}

export function createMatch(campaign, roundIdx, weather, formation) {
  const rival = campaign.rivals[roundIdx];
  const rng = campaign.rng;
  const home = campaign.squad.slice(0, 11).map((base, i) => {
    const spot = formationSpot(formation, i, true, PITCH.x + PITCH.w / 2);
    return makePlayer(base, true, spot.x, spot.y);
  });
  const awayBase = makeAwaySquad(rival, rng, roundIdx);
  const away = awayBase.map((base, i) => {
    const spot = formationSpot('4-4-2', i, false, PITCH.x + PITCH.w / 2);
    return makePlayer(base, false, spot.x, spot.y);
  });
  const state = {
    screen: 'match', round: roundIdx, rival, weather, formation,
    teamTalk: 'Hold', score: [0, 0], elapsedSec: 0, half: 1,
    possession: 'home', attackRight: true,
    ball: { x: PITCH.x + PITCH.w / 2, y: pitchCenterY(), vx: 0, vy: 0, z: 0, vz: 0 },
    home, away, bench: campaign.squad.slice(11),
    controlled: 9, controlledAway: null, looseChaser: null, pressers: [],
    events: [], cards: {}, injuries: [], subsUsed: 0,
    morale: 60, crowd: 0.4, coins: campaign.coins,
    shotPower: 0, shotCharging: false, slideCooldown: 0,
    celebrate: 0, goalBanner: '', goalScorer: '', lastScorer: '',
    goldenGoal: false, extraTime: false, penalties: null,
    confetti: [], kickoffPause: 0, paused: false,
    foulFlash: '', minute: 0, campaign,
  };
  state.pressers = pickPressers(state.away, state.ball);
  state.celebrate = 0;
  state.goalBanner = '';
  return state;
}

export function matchMinute(state) {
  const base = state.extraTime ? 90 : 0;
  return Math.min(90 + (state.extraTime ? 15 : 0), base + state.elapsedSec * MINUTES_PER_SECOND);
}

export function clockText(state) {
  const m = Math.floor(matchMinute(state));
  const s = Math.floor((matchMinute(state) - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function logEvent(state, text) {
  state.events.unshift(`${Math.floor(matchMinute(state))}' ${text}`);
  if (state.events.length > 9) state.events.pop();
}

function resetKickoff(state, scorerSide) {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = pitchCenterY();
  state.ball = { x: cx, y: cy, vx: 0, vy: 0, z: 0, vz: 0 };
  state.home.forEach((p, i) => {
    const spot = formationSpot(state.formation, i, state.attackRight, cx);
    p.x = spot.x; p.y = spot.y;
  });
  state.away.forEach((p, i) => {
    const spot = formationSpot('4-4-2', i, !state.attackRight, cx);
    p.x = spot.x; p.y = spot.y;
  });
  state.possession = scorerSide === 'home' ? 'away' : 'home';
  state.controlled = 6;
  state.controlledAway = 6;
  state.looseChaser = null;
  state.pressers = pickPressers(state.away, state.ball);
  state.celebrate = 0;
  state.goalBanner = '';
}

export function awardGoal(state, side, scorer, rng) {
  if (side === 'home') state.score[0] += 1;
  else state.score[1] += 1;
  scorer.goals += 1;
  scorer.rating = Math.min(10, scorer.rating + 0.8);
  state.lastScorer = scorer.name;
  state.goalScorer = scorer.name;
  state.goalBanner = `GOAL! ${scorer.name} ${Math.floor(matchMinute(state))}'`;
  state.celebrate = 2.6;
  state.morale = clamp(state.morale + (side === 'home' ? 18 : -14), 5, 100);
  state.crowd = 1;
  logEvent(state, `${scorer.name} scores! ${state.score[0]}-${state.score[1]}`);
  spawnConfetti(state, rng, side === 'home' ? 90 : 20);
  if (state.goldenGoal) {
    state.penalties = null;
    return 'golden-goal-win';
  }
  return side === 'home' ? 'goal-home' : 'goal-away';
}

export function spawnConfetti(state, rng, n) {
  for (let i = 0; i < n; i++) {
    state.confetti.push({
      x: PITCH.x + rng() * PITCH.w, y: PITCH.y + rng() * 120,
      vx: (rng() - 0.5) * 60, vy: 40 + rng() * 80,
      colour: ['#f2c94c', '#38bdf8', '#f472b6', '#4ade80', '#ffffff'][Math.floor(rng() * 5)],
      life: 2 + rng() * 1.5,
    });
  }
}

function nearestPlayer(players, x, y, excludeGK) {
  let best = null;
  let bd = Infinity;
  for (const p of players) {
    if (excludeGK && p.pos === 'GK') continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function ballCarrier(state) {
  if (state.possession === 'home') return state.home[state.controlled];
  if (state.possession === 'away' && state.controlledAway !== null) return state.away[state.controlledAway];
  return null;
}

function givePossession(state, side, player) {
  state.possession = side;
  if (side === 'home') {
    state.controlled = state.home.indexOf(player);
    state.looseChaser = null;
  } else if (side === 'away') {
    state.controlledAway = state.away.indexOf(player);
  }
}

// One fixed step of the match. Returns an array of event strings for main.js (sounds, screens).
export function stepMatch(state, input, dt, rng) {
  const out = [];
  state.elapsedSec += dt;
  state.minute = Math.floor(matchMinute(state));
  state.crowd = Math.max(0.35, state.crowd - dt * 0.05);
  state.morale = clamp(state.morale + dt * 0.2, 5, 100);
  // Confetti falls.
  for (const c of state.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.life -= dt; }
  state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < PITCH.y + PITCH.h);
  if (state.slideCooldown > 0) state.slideCooldown -= dt;

  // Goal celebration freeze: players stand and cheer, then kick-off resumes.
  if (state.celebrate > 0) {
    state.celebrate -= dt;
    stepBall(state.ball, dt, state.weather);
    if (state.celebrate <= 0) resetKickoff(state, state.lastScorerSide || 'home');
    return out;
  }

  // --- Clock: half-time, full-time, golden goal, penalties ---
  if (!state.extraTime && state.elapsedSec >= HALF_SECONDS && state.half === 1) {
    state.half = 2;
    state.attackRight = !state.attackRight;
    resetKickoff(state, 'away');
    out.push('halftime');
    return out;
  }
  if (!state.extraTime && state.elapsedSec >= MATCH_SECONDS) {
    if (state.score[0] === state.score[1]) {
      state.extraTime = true;
      state.goldenGoal = true;
      state.elapsedSec = MATCH_SECONDS;
      logEvent(state, 'Level at 90 — golden goal extra time!');
      out.push('golden-goal');
    } else {
      out.push('fulltime');
    }
    return out;
  }
  if (state.extraTime && state.elapsedSec >= MATCH_SECONDS + 25) {
    if (state.score[0] === state.score[1]) {
      state.penalties = startPenalties(state);
      out.push('penalties');
    } else {
      out.push('fulltime');
    }
    return out;
  }

  const carrier = ballCarrier(state);
  const ctrl = state.home[state.controlled];

  // --- Player-controlled movement (home carrier or nearest home player) ---
  if (state.possession !== 'away') {
    const dir = input.direction();
    const sprint = input.sprint() && ctrl.stamina > 5;
    const speed = playerSpeed(ctrl) * (sprint ? 1.35 : 1);
    if (dir.x !== 0 || dir.y !== 0) {
      moveToward(ctrl, ctrl.x + dir.x * 100, ctrl.y + dir.y * 100, dt, speed);
      drainStamina(ctrl, dt, sprint);
    } else {
      drainStamina(ctrl, dt, false);
    }
    if (input.clickTarget) {
      moveToward(ctrl, input.clickTarget.x, input.clickTarget.y, dt, speed);
      if (dist(ctrl.x, ctrl.y, input.clickTarget.x, input.clickTarget.y) < 12) input.clickTarget = null;
    }
  }
  // Everyone else's stamina recovers slowly.
  for (const p of [...state.home, ...state.away]) {
    if (p !== ctrl) p.stamina = Math.min(100, p.stamina + dt * 1.2);
  }

  // --- Ball follows its carrier; otherwise it is loose ---
  if (carrier) {
    const ahead = carrier === ctrl && input.direction ? input.direction() : { x: 0, y: 0 };
    state.ball.x = carrier.x + ahead.x * 14;
    state.ball.y = carrier.y + ahead.y * 14 + 6;
    state.ball.vx = 0;
    state.ball.vy = 0;
  } else {
    stepBall(state.ball, dt, state.weather);
  }

  // --- Passing ---
  if (carrier === ctrl && input.consumePass()) {
    const target = bestPassTarget(state.home, ctrl, state.attackRight);
    if (target) {
      const lead = state.attackRight ? 26 : -26;
      const tx = target.x + lead;
      const ty = target.y;
      const d = dist(state.ball.x, state.ball.y, tx, ty);
      const speed = Math.max(320, d * 2.4);
      state.ball.vx = ((tx - state.ball.x) / d) * speed;
      state.ball.vy = ((ty - state.ball.y) / d) * speed;
      state.ball.z = 0;
      state.possession = 'loose';
      state.looseChaser = target;
      state.passTarget = target;
      out.push('pass');
    }
  }

  // --- Shooting (hold X to charge, release to shoot) ---
  if (carrier === ctrl) {
    if (input.shootHeld()) {
      state.shotCharging = true;
      state.shotPower = Math.min(1, state.shotPower + dt / 0.8);
    } else if (state.shotCharging) {
      state.shotCharging = false;
      const goalX = state.attackRight ? PITCH.x + PITCH.w : PITCH.x;
      const goalY = pitchCenterY() + (rng() - 0.5) * (GOAL_MOUTH - 30);
      const d = dist(state.ball.x, state.ball.y, goalX, goalY);
      const power = 380 + state.shotPower * 420;
      state.ball.vx = ((goalX - state.ball.x) / d) * power;
      state.ball.vy = ((goalY - state.ball.y) / d) * power;
      state.ball.vz = 60 + state.shotPower * 160; // shots rise with power
      state.possession = 'loose';
      state.shooter = ctrl;
      state.shotPower = 0;
      out.push('shoot');
    }
  }

  // --- Slide tackle (risk: foul) ---
  if (input.consumeSlide() && state.slideCooldown <= 0 && state.possession === 'away') {
    state.slideCooldown = 1.2;
    const opp = ballCarrier(state);
    if (opp && dist(ctrl.x, ctrl.y, opp.x, opp.y) < 46) {
      if (rng() < 0.62) {
        givePossession(state, 'home', ctrl);
        out.push('tackle');
      } else {
        commitFoul(state, ctrl, opp, rng);
        out.push('foul');
      }
    } else {
      // A wild slide at nothing: stumble, lose a little stamina.
      ctrl.stamina = Math.max(0, ctrl.stamina - 8);
    }
  }

  // --- Loose ball: first player within reach takes it ---
  if (state.possession === 'loose') {
    const h = nearestPlayer(state.home, state.ball.x, state.ball.y, false);
    const a = nearestPlayer(state.away, state.ball.x, state.ball.y, false);
    const dh = h ? dist(h.x, h.y, state.ball.x, state.ball.y) : 9999;
    const da = a ? dist(a.x, a.y, state.ball.x, state.ball.y) : 9999;
    if (Math.min(dh, da) < 20 && state.ball.z < 26) {
      if (dh <= da) givePossession(state, 'home', h);
      else givePossession(state, 'away', a);
      if (state.shooter && state.possession === 'away') state.shooter = null;
    }
  }

  // --- Goal! ---
  const goal = checkGoal(state.ball);
  if (goal) {
    const scorer = goal === 'home' ? (state.shooter || state.home[state.controlled]) : (ballCarrier(state) || state.away[state.controlledAway ?? 0]);
    state.lastScorerSide = goal;
    const ev = awardGoal(state, goal, scorer, rng);
    out.push(ev);
    return out;
  }
  // Keeper save: a shot on target inside the box can be parried.
  if (state.possession === 'loose' && state.shooter) {
    const gk = state.away[0];
    const nearGoal = state.attackRight ? state.ball.x > PITCH.x + PITCH.w - 90 : state.ball.x < PITCH.x + 90;
    if (nearGoal && dist(gk.x, gk.y, state.ball.x, state.ball.y) < 34 && state.ball.z < 40) {
      if (rng() < keeperSaveChance(state.rival, 0.7, dist(state.shooter.x, state.shooter.y, PITCH.x + PITCH.w, pitchCenterY()))) {
        state.ball.vx = -state.ball.vx * 0.5 + (rng() - 0.5) * 200;
        state.ball.vy = (rng() - 0.5) * 260;
        state.ball.vz = 80;
        state.shooter = null;
        logEvent(state, `${gk.name} makes a fine save!`);
        out.push('save');
      }
    }
  }
  // Ball behind the goal line outside the mouth: goal kick / corner, reset to the keeper.
  const behind = behindGoal(state.ball);
  if (behind) {
    const gk = behind === 'home-end' ? state.away[0] : state.home[0];
    state.ball.x = gk.x + (behind === 'home-end' ? -24 : 24);
    state.ball.y = gk.y;
    state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0;
    givePossession(state, behind === 'home-end' ? 'away' : 'home', gk);
    logEvent(state, behind === 'home-end' ? 'Goal kick — Stormbreak clear it' : 'Goal kick — Harbor Lights restart');
  }

  // --- AI ---
  state.pressers = pickPressers(state.away, state.ball);
  for (let i = 0; i < state.home.length; i++) {
    stepTeammate(state.home[i], i, state, dt, i === state.controlled);
  }
  // Away carrier decision: dribble, pass under pressure, or shoot in range.
  if (state.possession === 'away' && state.controlledAway !== null) {
    const ac = state.away[state.controlledAway];
    const goalX = state.attackRight ? PITCH.x : PITCH.x + PITCH.w;
    const dGoal = dist(ac.x, ac.y, goalX, pitchCenterY());
    const nearestHome = nearestPlayer(state.home, ac.x, ac.y, true);
    const pressure = nearestHome ? dist(nearestHome.x, nearestHome.y, ac.x, ac.y) : 999;
    if (dGoal < 210 && rng() < dt * 1.1 * state.rival.finish) {
      // Away shot.
      const goalY = pitchCenterY() + (rng() - 0.5) * (GOAL_MOUTH - 20);
      const d = dist(state.ball.x, state.ball.y, goalX, goalY);
      const power = 420 + rng() * 260;
      state.ball.vx = ((goalX - state.ball.x) / d) * power;
      state.ball.vy = ((goalY - state.ball.y) / d) * power;
      state.ball.vz = 50 + rng() * 120;
      state.possession = 'loose';
      state.shooter = ac;
      out.push('shoot');
    } else if (pressure < 40 && rng() < dt * 1.4) {
      // Away pass to a teammate upfield.
      const mates = state.away.filter((p) => p !== ac && p.pos !== 'GK');
      const target = mates[Math.floor(rng() * mates.length)];
      const d = dist(state.ball.x, state.ball.y, target.x, target.y) || 1;
      const speed = Math.max(300, d * 2.2);
      state.ball.vx = ((target.x - state.ball.x) / d) * speed;
      state.ball.vy = ((target.y - state.ball.y) / d) * speed;
      state.possession = 'loose';
      state.looseChaser = target;
      out.push('pass');
    }
  }
  for (let i = 0; i < state.away.length; i++) {
    stepOpponent(state.away[i], i, state, dt, state.rival);
  }
  // Home keeper positions on the line.
  const hgk = state.home[0];
  const homeGoalX = state.attackRight ? PITCH.x + 14 : PITCH.x + PITCH.w - 14;
  const cy = pitchCenterY();
  moveToward(hgk, homeGoalX, cy + clamp(state.ball.y - cy, -70, 70) * 0.5, dt, playerSpeed(hgk) * 0.9);

  // Auto-switch: when we win the ball, control the nearest outfield player to it.
  if (state.possession === 'home') {
    const near = nearestPlayer(state.home, state.ball.x, state.ball.y, true);
    if (near && state.home.indexOf(near) !== state.controlled && dist(near.x, near.y, state.ball.x, state.ball.y) < 60) {
      state.controlled = state.home.indexOf(near);
    }
  }
  // Rain slips: occasionally a sprinting player goes down.
  if (state.weather.id === 'rain' && rng() < dt * state.weather.slip * 0.4) {
    const p = state.home[Math.floor(rng() * state.home.length)];
    p.stamina = Math.max(0, p.stamina - 4);
  }
  return out;
}

function commitFoul(state, tackler, victim, rng) {
  tackler.fouls += 1;
  const card = tackler.fouls >= 2 ? 'R' : 'Y';
  tackler.card = card;
  state.cards[tackler.name] = card;
  logEvent(state, `Foul! ${tackler.name} — ${card === 'R' ? 'SECOND YELLOW, sent off!' : 'yellow card'}`);
  state.foulFlash = `${tackler.name} — ${card === 'R' ? 'RED CARD' : 'YELLOW CARD'}`;
  if (card === 'R') {
    state.home = state.home.filter((p) => p !== tackler);
    state.controlled = Math.min(state.controlled, state.home.length - 1);
  }
  if (rng() < 0.12) {
    victim.injured = true;
    state.injuries.push(victim.name);
    logEvent(state, `${victim.name} is injured — out for the next round`);
  }
  // Free kick: ball to the fouled side at the spot.
  state.ball.x = victim.x;
  state.ball.y = victim.y;
  state.ball.vx = 0; state.ball.vy = 0;
  givePossession(state, 'away', victim);
}

// --- Penalties ---
export function startPenalties(state) {
  return {
    homeKicks: [], awayKicks: [], turn: 'home', round: 1,
    message: 'Penalties! Aim with ← →, hold X for power, release to shoot.',
    done: false, winner: null, aim: 0, power: 0, charging: false,
  };
}

// Resolve one penalty kick. Returns 'scored' | 'saved' | 'missed'.
export function takePenalty(state, rng) {
  const pen = state.penalties;
  const isHome = pen.turn === 'home';
  const shooter = isHome ? state.home[9] : state.away[9];
  const keeperSkill = isHome ? state.rival.keeper : 0.7;
  const power = pen.power || 0.6;
  const aim = pen.aim || 0;
  let result;
  if (Math.abs(aim) > 0.85 && rng() < 0.25) result = 'missed';
  else if (rng() < keeperSkill * (0.55 - power * 0.15)) result = 'saved';
  else result = 'scored';
  if (isHome) pen.homeKicks.push(result);
  else pen.awayKicks.push(result);
  pen.message = `${shooter.name} — ${result.toUpperCase()}!  (${pen.homeKicks.filter((r) => r === 'scored').length}–${pen.awayKicks.filter((r) => r === 'scored').length})`;
  logEvent(state, `Penalty: ${shooter.name} ${result}`);
  if (isHome) pen.turn = 'away';
  else { pen.turn = 'home'; pen.round += 1; }
  const hs = pen.homeKicks.filter((r) => r === 'scored').length;
  const as = pen.awayKicks.filter((r) => r === 'scored').length;
  const hr = 5 - pen.homeKicks.length;
  const ar = 5 - pen.awayKicks.length;
  if (pen.round > 5 || hs > as + ar || as > hs + hr) {
    if (hs !== as) {
      pen.done = true;
      pen.winner = hs > as ? 'home' : 'away';
      state.score = [hs, as];
      pen.message = hs > as ? 'HARBOR LIGHTS WIN THE SHOOTOUT!' : `${state.rival.name} win the shootout.`;
    }
  }
  return result;
}

// Substitute a bench player for an XI player (half-time).
export function makeSubstitution(state, outIndex, benchIndex) {
  if (state.subsUsed >= 3 || benchIndex >= state.bench.length) return false;
  const outPlayer = state.home[outIndex];
  const inPlayer = state.bench[benchIndex];
  const spot = formationSpot(state.formation, outIndex, state.attackRight, state.ball.x);
  const fresh = makePlayer(inPlayer, true, spot.x, spot.y);
  fresh.stamina = 100;
  state.home[outIndex] = fresh;
  state.bench[benchIndex] = outPlayer;
  state.subsUsed += 1;
  logEvent(state, `Sub: ${fresh.name} on for ${outPlayer.name}`);
  return true;
}
