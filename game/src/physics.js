// Ball and player movement: friction, curl, post bounces, goal detection.
// Pure functions over plain objects, so Node can import and test them.
import { PITCH, GOAL_MOUTH, GOAL_DEPTH } from './config.js';
import { clamp } from './random.js';

export function pitchCenterY() {
  return PITCH.y + PITCH.h / 2;
}

export function goalMouthTop() {
  return pitchCenterY() - GOAL_MOUTH / 2;
}

export function goalMouthBottom() {
  return pitchCenterY() + GOAL_MOUTH / 2;
}

// Advance the ball one step. Wind pushes long, fast balls sideways; rain lowers friction.
export function stepBall(ball, dt, weather) {
  const friction = 0.92 * (weather ? weather.ballFriction : 1);
  // Friction per second, applied as a per-step decay.
  const decay = Math.pow(friction, dt * 60);
  ball.vx *= decay;
  ball.vy *= decay;
  if (weather && weather.wind) ball.vy += weather.wind * dt * 0.12 * (Math.abs(ball.vx) / 400);
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // The ball also has a little height (z) for shots: it rises, then falls.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  // Bounce off the top and bottom touchlines (the ball stays in play along the sides).
  if (ball.y < PITCH.y + 6) { ball.y = PITCH.y + 6; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > PITCH.y + PITCH.h - 6) { ball.y = PITCH.y + PITCH.h - 6; ball.vy = -Math.abs(ball.vy) * 0.55; }
  // Bounce off the goal posts (the two mouth corners), unless the ball is inside the mouth.
  bouncePost(ball, PITCH.x, goalMouthTop());
  bouncePost(ball, PITCH.x, goalMouthBottom());
  bouncePost(ball, PITCH.x + PITCH.w, goalMouthTop());
  bouncePost(ball, PITCH.x + PITCH.w, goalMouthBottom());
}

function bouncePost(ball, px, py) {
  const dx = ball.x - px;
  const dy = ball.y - py;
  const d2 = dx * dx + dy * dy;
  if (d2 < 100 && d2 > 0.01) {
    const d = Math.sqrt(d2);
    const nx = dx / d;
    const ny = dy / d;
    const dot = ball.vx * nx + ball.vy * ny;
    if (dot < 0) {
      ball.vx -= 2 * dot * nx;
      ball.vy -= 2 * dot * ny;
      ball.vx *= 0.8;
      ball.vy *= 0.8;
    }
    ball.x = px + nx * 10;
    ball.y = py + ny * 10;
  }
}

// Which goal, if any, has the ball just crossed? 'home' means Harbor Lights scored
// (ball crossed the right-hand line, inside the mouth); 'away' the opposite.
export function checkGoal(ball) {
  const top = goalMouthTop();
  const bottom = goalMouthBottom();
  if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH && ball.y > top && ball.y < bottom) return 'home';
  if (ball.x < PITCH.x - GOAL_DEPTH && ball.y > top && ball.y < bottom) return 'away';
  return null;
}

// True when the ball has left the pitch behind a goal line but outside the mouth.
export function behindGoal(ball) {
  const top = goalMouthTop();
  const bottom = goalMouthBottom();
  if (ball.x > PITCH.x + PITCH.w && (ball.y <= top || ball.y >= bottom)) return 'home-end';
  if (ball.x < PITCH.x && (ball.y <= top || ball.y >= bottom)) return 'away-end';
  return null;
}

export function ballSpeed(ball) {
  return Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
}

export function ballStopped(ball) {
  return ballSpeed(ball) < 4;
}

// Move a player toward a target at up to `speed`, with stamina shaping the pace.
export function moveToward(p, tx, ty, dt, speed) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) return;
  const step = Math.min(d, speed * dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.x = clamp(p.x, PITCH.x - 10, PITCH.x + PITCH.w + 10);
  p.y = clamp(p.y, PITCH.y + 6, PITCH.y + PITCH.h - 6);
}

// A player's top speed from pace and stamina: exhausted players are slow and clumsy.
export function playerSpeed(p) {
  const tired = p.stamina < 30 ? 0.62 : p.stamina < 55 ? 0.82 : 1;
  return (150 + p.pace * 1.35) * tired;
}

export function drainStamina(p, dt, sprinting) {
  if (sprinting) p.stamina = Math.max(0, p.stamina - dt * 7);
  else p.stamina = Math.min(100, p.stamina + dt * 1.6);
}
