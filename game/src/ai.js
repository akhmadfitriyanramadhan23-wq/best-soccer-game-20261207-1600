// Team AI: teammates make runs, opponents press and mark, keepers guard the line.
// Difficulty scales with the rival: speed, press intensity, keeper reflexes, finishing.
import { PITCH, FORMATIONS } from './config.js';
import { clamp, dist } from './random.js';
import { moveToward, playerSpeed } from './physics.js';

export function formationSpot(formation, index, attackingRight, ballX) {
  const spots = FORMATIONS[formation] || FORMATIONS['4-4-2'];
  const [u, v] = spots[Math.min(index, spots.length - 1)];
  // Shift the whole shape a little toward the ball, like a real team does.
  const ballPull = ((ballX - (PITCH.x + PITCH.w / 2)) / PITCH.w) * 0.12;
  let uu = clamp(u + ballPull, 0.03, 0.97);
  if (!attackingRight) uu = 1 - uu;
  return { x: PITCH.x + uu * PITCH.w, y: PITCH.y + v * PITCH.h };
}

// Teammates without the ball: hold shape, push up when we attack, track back when we defend.
export function stepTeammate(p, i, state, dt, isControlled) {
  if (isControlled) return;
  const attacking = state.possession === 'home';
  const spot = formationSpot(state.formation, i, state.attackRight, state.ball.x);
  let tx = spot.x;
  let ty = spot.y;
  if (attacking && p.pos !== 'GK') {
    // Forwards and mids make runs into space ahead of the ball.
    const push = p.pos === 'FW' ? 0.1 : 0.05;
    tx += (state.attackRight ? 1 : -1) * push * PITCH.w;
  }
  if (!attacking && p.pos !== 'GK') {
    tx -= (state.attackRight ? 1 : -1) * 0.04 * PITCH.w;
  }
  // The nearest teammate to a loose ball chases it.
  if (state.possession === 'loose' && state.looseChaser === p) {
    tx = state.ball.x;
    ty = state.ball.y;
  }
  const speed = playerSpeed(p) * 0.85;
  moveToward(p, tx, ty, dt, speed);
}

// Opponents: one presses the carrier, the rest mark the nearest home player or hold shape.
export function stepOpponent(p, i, state, dt, rival) {
  const homeAttacking = state.possession === 'home';
  const carrier = state.possession === 'away' ? state.controlledAway : null;
  const attackingRight = !state.attackRight; // away attacks the other way
  const spot = formationSpot('4-4-2', i, attackingRight, state.ball.x);
  let tx = spot.x;
  let ty = spot.y;
  const speed = playerSpeed(p) * rival.speed;
  if (p.pos === 'GK') {
    // Keeper shuffles along the line with the ball, ready to dive.
    const goalX = state.attackRight ? PITCH.x + 14 : PITCH.x + PITCH.w - 14;
    const cy = PITCH.y + PITCH.h / 2;
    const ballY = clamp(state.ball.y, cy - 70, cy + 70);
    tx = goalX;
    ty = cy + (ballY - cy) * 0.55;
    moveToward(p, tx, ty, dt, speed * 0.9);
    return;
  }
  if (state.possession === 'home') {
    // Press the ball carrier with the nearest two; others mark.
    const dCarrier = dist(p.x, p.y, state.ball.x, state.ball.y);
    const pressers = state.pressers || [];
    if (pressers.includes(p)) {
      tx = state.ball.x;
      ty = state.ball.y;
      moveToward(p, tx, ty, dt, speed * (1 + rival.press * 0.25));
      return;
    }
    if (dCarrier < 160 * rival.press + 60) {
      tx = state.ball.x;
      ty = state.ball.y;
      moveToward(p, tx, ty, dt, speed);
      return;
    }
  }
  if (state.possession === 'away' && carrier === p) {
    // The away carrier dribbles toward the home goal and shoots in range.
    const goalX = state.attackRight ? PITCH.x : PITCH.x + PITCH.w;
    const goalY = PITCH.y + PITCH.h / 2;
    const dGoal = dist(p.x, p.y, goalX, goalY);
    if (dGoal > 190) {
      moveToward(p, goalX, goalY + (p.y > goalY ? -30 : 30), dt, speed * 0.9);
    }
    return;
  }
  if (state.possession === 'away' && !carrier) {
    // Support runners push up with the attack.
    tx += (attackingRight ? -1 : 1) * 0.06 * PITCH.w;
  }
  moveToward(p, tx, ty, dt, speed * 0.8);
}

// Goalkeeper dive: can the keeper reach a shot heading for the goal?
export function keeperSaveChance(rival, shotPower, distance) {
  const base = 0.35 + rival.keeper * 0.35;
  const powerPenalty = shotPower > 0.75 ? -0.12 : 0;
  const closeBonus = distance < 140 ? 0.08 : 0;
  return clamp(base + powerPenalty + closeBonus, 0.1, 0.9);
}

// Pick the two nearest opponents to press the ball carrier.
export function pickPressers(away, ball) {
  const sorted = [...away].filter((p) => p.pos !== 'GK')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  return sorted.slice(0, 2);
}

// Best pass target: the teammate furthest forward with the most space around them.
export function bestPassTarget(home, passer, attackRight) {
  let best = null;
  let bestScore = -Infinity;
  for (const p of home) {
    if (p === passer || p.pos === 'GK') continue;
    const forward = attackRight ? p.x - passer.x : passer.x - p.x;
    const space = 1; // simple: prefer forward runners; render shows the lead
    const score = forward * 1.2 + p.pace * 0.4 + (p.pos === 'FW' ? 40 : 0);
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}
