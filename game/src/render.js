// Canvas drawing: the pitch, the players, the dense side HUD, every menu screen,
// banners and confetti. All art is drawn in code; nothing is loaded from a file.
import { W, H, PITCH, HUD, TOPBAR, PALETTE, FONT, STADIUM, COMPETITION, ROUND_LABELS } from './config.js';
import { clockText, matchMinute } from './match.js';
import { moraleLabel } from './campaign.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_BRACKET = 'bracket';
export const SCREEN_PREMATCH = 'prematch';
export const SCREEN_MATCH = 'match';
export const SCREEN_HALFTIME = 'halftime';
export const SCREEN_FULLTIME = 'fulltime';
export const SCREEN_MARKET = 'market';
export const SCREEN_TROPHY = 'trophy';
export const SCREEN_PENALTIES = 'penalties';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_HELP = 'help';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let buttons = [];

  function text(str, x, y, size, colour, align, weight) {
    ctx.fillStyle = colour || PALETTE.text;
    ctx.font = `${weight || 600} ${size}px ${FONT}`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }
  // Like text(), but shrinks the font until the string fits maxWidth (never below 8px).
  function fitText(str, x, y, size, colour, align, weight, maxWidth) {
    let s = size;
    ctx.font = `${weight || 600} ${s}px ${FONT}`;
    while (s > 8 && ctx.measureText(str).width > maxWidth) {
      s -= 0.5;
      ctx.font = `${weight || 600} ${s}px ${FONT}`;
    }
    text(str, x, y, s, colour, align, weight);
  }
  function panel(x, y, w, h, colour) {
    ctx.fillStyle = colour || PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  function button(id, x, y, w, h, label, accent) {
    ctx.fillStyle = accent ? '#0e7490' : '#1e293b';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = accent ? '#38bdf8' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(label, x + w / 2, y + h / 2 + 1, 16, '#ffffff', 'center', 700);
    buttons.push({ id, x, y, w, h });
  }
  function bar(x, y, w, h, frac, colour) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(3, w * Math.max(0, Math.min(1, frac))), h, 3);
    ctx.fill();
  }

  function drawPitch() {
    // Mown stripes.
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? PALETTE.pitchA : PALETTE.pitchB;
      ctx.fillRect(PITCH.x + (i * PITCH.w) / 8, PITCH.y, PITCH.w / 8, PITCH.h);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Halfway line, centre circle and spot.
    ctx.beginPath();
    ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
    ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, six-yard boxes, arcs, corner arcs, penalty spots.
    for (const side of [0, 1]) {
      const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(gx, gx + dir * 118), PITCH.y + 118, 118, PITCH.h - 236);
      ctx.strokeRect(Math.min(gx, gx + dir * 44), PITCH.y + 216, 44, PITCH.h - 432);
      ctx.beginPath();
      ctx.arc(gx + dir * 118, PITCH.y + PITCH.h / 2, 62, side === 0 ? -Math.PI / 3 : Math.PI * 2 / 3, side === 0 ? Math.PI / 3 : Math.PI * 4 / 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx + dir * 82, PITCH.y + PITCH.h / 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx, PITCH.y, 16, 0, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx, PITCH.y + PITCH.h, 16, -Math.PI / 2, 0);
      ctx.stroke();
    }
    // Goals: white frames jutting out past each end line.
    for (const side of [0, 1]) {
      const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const dir = side === 0 ? -1 : 1;
      const top = PITCH.y + PITCH.h / 2 - 58;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(Math.min(gx, gx + dir * 18), top, 18, 116);
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(Math.min(gx, gx + dir * 18), top, 18, 116);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      for (let i = 0; i < 5; i++) ctx.fillRect(Math.min(gx, gx + dir * 18) + 2, top + 8 + i * 22, 14, 3);
    }
  }

  function drawPlayer(p, isControlled, showRing) {
    const r = p.pos === 'GK' ? 13 : 12;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 3, 0, Math.PI * 2);
    ctx.fillStyle = p.home ? 'rgba(20,184,166,0.35)' : 'rgba(225,29,72,0.35)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = p.home ? PALETTE.home : PALETTE.away;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = p.home ? PALETTE.homeDark : PALETTE.awayDark;
    ctx.stroke();
    text(String(p.num), p.x, p.y + 0.5, 12, '#ffffff', 'center', 800);
    if (isControlled || showRing) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#f2c94c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    if (p.card) {
      ctx.fillStyle = p.card === 'Y' ? PALETTE.yellow : PALETTE.red;
      ctx.fillRect(p.x + r - 2, p.y - r - 8, 8, 11);
    }
    // Stamina ring wear: a tired player gets a grey dot under the number.
    if (p.stamina < 30) {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(p.x, p.y + r + 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBall(ball) {
    const scale = 1 + (ball.z || 0) / 160;
    const shadowY = ball.y + 4;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(ball.x, shadowY, 10 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - (ball.z || 0) * 0.45, 10 * scale, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.ball;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#334155';
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(ball.x - 2, ball.y - (ball.z || 0) * 0.45 - 1, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawConfetti(state) {
    for (const c of state.confetti) {
      ctx.fillStyle = c.colour;
      ctx.fillRect(c.x, c.y, 6, 4);
    }
  }

  function drawTopBar(state) {
    panel(TOPBAR.x, TOPBAR.y, TOPBAR.w, TOPBAR.h, '#0b1220');
    text(`${COMPETITION} — ${ROUND_LABELS[state.round] || 'TIDE CUP'}`, TOPBAR.x + 16, TOPBAR.y + 21, 15, PALETTE.gold, 'left', 800);
    text(STADIUM, TOPBAR.x + TOPBAR.w / 2, TOPBAR.y + 21, 14, PALETTE.muted, 'center', 600);
    text(`Weather: ${state.weather.icon} ${state.weather.label}`, TOPBAR.x + TOPBAR.w - 16, TOPBAR.y + 21, 14, PALETTE.text, 'right', 600);
  }

  function drawHUD(state) {
    const x = HUD.x;
    const y = HUD.y;
    const w = HUD.w;
    panel(x, y, w, HUD.h, PALETTE.panel);
    let cy = y + 12;
    // Scoreboard: full team names on one line (away name shrunk to fit, never clipped),
    // score centred below.
    fitText('HARBOR LIGHTS', x + 14, cy + 8, 12.5, PALETTE.home, 'left', 800, 150);
    fitText(state.rival.name.toUpperCase(), x + w - 14, cy + 8, 12.5, state.rival.colour, 'right', 800, 150);
    cy += 20;
    text(`${state.score[0]} – ${state.score[1]}`, x + w / 2, cy + 8, 24, '#ffffff', 'center', 800);
    cy += 34;
    text(`⏱ ${clockText(state)}   ${state.half === 1 ? '1st HALF' : state.extraTime ? 'EXTRA TIME' : '2nd HALF'}`, x + 14, cy + 8, 14, PALETTE.text, 'left', 700);
    text(`Morale: ${moraleLabel(state.morale)}`, x + w - 14, cy + 8, 13, PALETTE.muted, 'right', 600);
    cy += 26;
    bar(x + 14, cy, w - 28, 7, state.morale / 100, state.morale > 55 ? PALETTE.green : PALETTE.yellow);
    cy += 22;
    // Controlled player + stamina.
    const ctrl = state.home[state.controlled] || state.home[0];
    text(`● ${ctrl.name}  #${ctrl.num} ${ctrl.pos}`, x + 14, cy + 8, 14, '#ffffff', 'left', 700);
    text(`STA ${Math.round(ctrl.stamina)}`, x + w - 14, cy + 8, 13, PALETTE.muted, 'right', 600);
    cy += 22;
    bar(x + 14, cy, w - 28, 8, ctrl.stamina / 100, ctrl.stamina > 55 ? PALETTE.green : ctrl.stamina > 30 ? PALETTE.yellow : PALETTE.red);
    cy += 20;
    if (state.shotCharging) {
      text('SHOT POWER', x + 14, cy + 8, 13, PALETTE.gold, 'left', 800);
      cy += 18;
      bar(x + 14, cy, w - 28, 9, state.shotPower, PALETTE.gold);
      cy += 18;
    }
    // Coins + formation.
    text(`🪙 Tide Coins: ${state.campaign ? state.campaign.coins : state.coins}`, x + 14, cy + 8, 14, PALETTE.gold, 'left', 700);
    text(`Formation ${state.formation} · ${state.teamTalk}`, x + w - 14, cy + 8, 12, PALETTE.muted, 'right', 600);
    cy += 26;
    // On-pitch list with ratings.
    text('ON THE PITCH — HARBOR LIGHTS', x + 14, cy + 8, 12, PALETTE.muted, 'left', 800);
    cy += 20;
    for (const p of state.home.slice(0, 11)) {
      const isCtrl = state.home[state.controlled] === p;
      text(`${isCtrl ? '▶ ' : ''}${p.num} ${p.name}`, x + 14, cy + 7, 12.5, isCtrl ? '#ffffff' : PALETTE.text, 'left', isCtrl ? 800 : 500);
      text(`${p.pos} · ${p.rating.toFixed(1)}${p.card ? ' · ' + (p.card === 'Y' ? '🟨' : '🟥') : ''}`, x + w - 14, cy + 7, 12, PALETTE.muted, 'right', 500);
      cy += 17;
      if (cy > y + 470) break;
    }
    cy += 6;
    // Crowd meter.
    text('👥 CROWD', x + 14, cy + 8, 12, PALETTE.muted, 'left', 800);
    bar(x + 90, cy + 2, w - 104, 9, state.crowd, PALETTE.crowd);
    cy += 26;
    // Events log.
    text('MATCH EVENTS', x + 14, cy + 8, 12, PALETTE.muted, 'left', 800);
    cy += 20;
    const evs = state.events.slice(0, 6);
    if (evs.length === 0) text('Kick-off — Harbor Lights to start.', x + 14, cy + 7, 12, PALETTE.muted, 'left', 500);
    for (const ev of evs) {
      text(ev.length > 44 ? ev.slice(0, 44) + '…' : ev, x + 14, cy + 7, 12, PALETTE.text, 'left', 500);
      cy += 16;
    }
    // Controls reminder at the foot.
    text('Arrows/WASD move · Space pass · X shoot · Shift sprint · C slide · P pause', x + 14, y + HUD.h - 12, 9, PALETTE.muted, 'left', 500);
  }

  function drawGoalBanner(state) {
    if (!state.goalBanner) return;
    ctx.fillStyle = 'rgba(10,20,10,0.55)';
    ctx.fillRect(PITCH.x, PITCH.y + 120, PITCH.w, 96);
    text(state.goalBanner, PITCH.x + PITCH.w / 2, PITCH.y + 158, 44, PALETTE.gold, 'center', 900);
    text('The Lantern Bay crowd erupts!', PITCH.x + PITCH.w / 2, PITCH.y + 196, 18, '#ffffff', 'center', 600);
  }

  function drawFoulFlash(state) {
    if (!state.foulFlash) return;
    text(state.foulFlash, PITCH.x + PITCH.w / 2, PITCH.y + 40, 20, PALETTE.red, 'center', 800);
  }

  function drawMatchScene(state) {
    drawTopBar(state);
    drawPitch();
    for (const p of state.away) drawPlayer(p, false, false);
    for (let i = 0; i < state.home.length; i++) drawPlayer(state.home[i], i === state.controlled, false);
    drawBall(state.ball);
    drawConfetti(state);
    drawHUD(state);
    drawGoalBanner(state);
    drawFoulFlash(state);
    if (state.celebrate > 0 && state.goalBanner) {
      // already drawn above
    }
  }

  function drawTitleScreen(state, best) {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, W, H);
    // A little painted pitch strip behind the title.
    ctx.fillStyle = PALETTE.pitchB;
    ctx.fillRect(0, 470, W, 250);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, 595, 90, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W / 2, 470);
    ctx.lineTo(W / 2, 720);
    ctx.stroke();
    text('⚽  THE TIDE CUP  ⚽', W / 2, 110, 22, PALETTE.gold, 'center', 800);
    text('HARBOR LIGHTS FC', W / 2, 185, 64, '#ffffff', 'center', 900);
    text('Five rounds. One cup. A whole harbour watching.', W / 2, 245, 20, PALETTE.muted, 'center', 600);
    text('Win the Tide Cup — beat Saltwind Rovers, Cinder Quay, Northgate Falcons,', W / 2, 300, 16, PALETTE.text, 'center', 500);
    text('Embervale United and champions Stormbreak City at Lantern Bay Stadium.', W / 2, 324, 16, PALETTE.text, 'center', 500);
    if (best) text(`Best cup run so far: ${best}`, W / 2, 360, 15, PALETTE.gold, 'center', 700);
    button('start', W / 2 - 170, 396, 340, 52, '▶  START THE TIDE CUP  (Enter)', true);
    text('Arrows / WASD — move    Space — pass    X — shoot (hold to charge)', W / 2, 500, 15, PALETTE.text, 'center', 600);
    text('Shift — sprint (drains stamina)    C — slide tackle    P — pause    H — how to play', W / 2, 526, 15, PALETTE.text, 'center', 600);
    text('A complete soccer game: 11v11, stamina, weather, coins, transfers, tactics, morale.', W / 2, 668, 13, PALETTE.muted, 'center', 500);
  }

  function drawBracketScreen(state) {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, W, H);
    text('🏆  THE TIDE CUP — BRACKET', W / 2, 70, 30, PALETTE.gold, 'center', 900);
    text('Harbor Lights FC · Lantern Bay Stadium', W / 2, 106, 16, PALETTE.muted, 'center', 600);
    let y = 150;
    state.campaign.rivals.forEach((r, i) => {
      const res = state.campaign.results[i];
      const isNext = i === state.campaign.round;
      panel(240, y, 800, 76, isNext ? '#14324a' : PALETTE.panel);
      text(`${ROUND_LABELS[i]}`, 268, y + 20, 13, PALETTE.muted, 'left', 700);
      text(`${r.name}`, 268, y + 48, 22, isNext ? '#ffffff' : PALETTE.text, 'left', 800);
      text(`Form ${r.form} · ${r.note}`, 268, y + 66, 13, PALETTE.muted, 'left', 500);
      if (res) text(`${res.outcome} ${res.score[0]}–${res.score[1]}  (+${res.earned} 🪙)`, 1012, y + 40, 16, res.outcome === 'WON' ? PALETTE.green : PALETTE.yellow, 'right', 800);
      else if (isNext) text('NEXT →', 1012, y + 40, 16, PALETTE.gold, 'right', 800);
      else text('—', 1012, y + 40, 16, PALETTE.muted, 'right', 700);
      y += 90;
    });
    text(`Tide Coins: ${state.campaign.coins} 🪙`, W / 2, 640, 17, PALETTE.gold, 'center', 700);
    button('play-next', W / 2 - 150, 660, 300, 44, 'CONTINUE  (Enter)', true);
  }

  function drawPrematchScreen(state) {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, W, H);
    const r = state.rival;
    text(ROUND_LABELS[state.round], W / 2, 66, 20, PALETTE.gold, 'center', 800);
    text('HARBOR LIGHTS  vs  ' + r.name.toUpperCase(), W / 2, 122, 34, '#ffffff', 'center', 900);
    text(`${STADIUM} · Weather: ${state.weather.icon} ${state.weather.label} — ${state.weather.note}`, W / 2, 158, 15, PALETTE.muted, 'center', 600);
    text(`Rival form: ${r.form} — ${r.note}`, W / 2, 184, 15, PALETTE.text, 'center', 600);
    text('PICK YOUR FORMATION  (click or press 1 / 2 / 3)', W / 2, 240, 16, PALETTE.gold, 'center', 800);
    const forms = ['4-4-2', '4-3-3', '3-5-2'];
    forms.forEach((f, i) => {
      const x = 340 + i * 220;
      panel(x, 268, 200, 120, state.formation === f ? '#14324a' : PALETTE.panel);
      text(f, x + 100, 306, 30, '#ffffff', 'center', 900);
      text(f === '4-4-2' ? 'Balanced, solid' : f === '4-3-3' ? 'Attacking, wide' : 'Crowded midfield', x + 100, 340, 13, PALETTE.muted, 'center', 600);
      text(f === state.formation ? '★ SELECTED' : 'click to pick', x + 100, 366, 12, PALETTE.gold, 'center', 700);
      buttons.push({ id: 'formation-' + f, x, y: 268, w: 200, h: 120 });
    });
    text('TEAM TALK  (click a talk, or press A / D)', W / 2, 430, 16, PALETTE.gold, 'center', 800);
    const talks = [['Attack', 'A'], ['Hold', 'H'], ['Defend', 'D']];
    talks.forEach(([t, k], i) => {
      const x = 440 + i * 140;
      panel(x, 458, 120, 52, state.teamTalk === t ? '#14324a' : PALETTE.panel);
      text(`${t}  (${k})`, x + 60, 484, 15, state.teamTalk === t ? '#ffffff' : PALETTE.text, 'center', 700);
      buttons.push({ id: 'talk-' + t, x, y: 458, w: 120, h: 52 });
    });
    button('kickoff', W / 2 - 150, 560, 300, 52, '⚽  KICK OFF  (Enter)', true);
    text('Tip: rain makes the ball slide — short passes. Wind pushes long balls sideways.', W / 2, 650, 13, PALETTE.muted, 'center', 500);
  }

  function drawHalftimeScreen(state) {
    drawMatchScene(state);
    ctx.fillStyle = 'rgba(5,10,20,0.82)';
    ctx.fillRect(0, 0, W, H);
    text('HALF-TIME', W / 2, 80, 36, PALETTE.gold, 'center', 900);
    text(`Harbor Lights ${state.score[0]} – ${state.score[1]} ${state.rival.name}`, W / 2, 122, 20, '#ffffff', 'center', 700);
    text('Fresh legs win second halves. Pick a sub (click a tired player, then a bench player) — or just change the talk.', W / 2, 156, 14, PALETTE.muted, 'center', 600);
    // Tired XI on the left, bench on the right.
    panel(180, 190, 420, 330, PALETTE.panel);
    text('YOUR XI — STAMINA', 200, 214, 14, PALETTE.muted, 'left', 800);
    state.home.forEach((p, i) => {
      const y = 238 + i * 26;
      text(`${p.num} ${p.name}`, 200, y, 14, p.stamina < 40 ? PALETTE.yellow : PALETTE.text, 'left', 600);
      bar(420, y - 5, 150, 8, p.stamina / 100, p.stamina > 55 ? PALETTE.green : p.stamina > 30 ? PALETTE.yellow : PALETTE.red);
      buttons.push({ id: 'sub-out-' + i, x: 180, y: y - 12, w: 420, h: 26 });
    });
    panel(680, 190, 420, 330, PALETTE.panel);
    text('BENCH — FRESH LEGS', 700, 214, 14, PALETTE.muted, 'left', 800);
    state.bench.forEach((p, i) => {
      const y = 238 + i * 26;
      text(`${p.num} ${p.name}  · ${p.pos} · STA ${Math.round(p.stamina)}`, 700, y, 14, PALETTE.text, 'left', 600);
      buttons.push({ id: 'sub-in-' + i, x: 680, y: y - 12, w: 420, h: 26 });
    });
    text(`Subs used: ${state.subsUsed}/3`, W / 2, 552, 15, PALETTE.text, 'center', 700);
    button('second-half', W / 2 - 150, 580, 300, 52, '▶  SECOND HALF  (Enter)', true);
  }

  function drawFulltimeScreen(state, result) {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, W, H);
    const won = state.score[0] > state.score[1];
    const drew = state.score[0] === state.score[1];
    text('FULL-TIME', W / 2, 90, 30, PALETTE.gold, 'center', 900);
    text(`HARBOR LIGHTS ${state.score[0]} – ${state.score[1]} ${state.rival.name.toUpperCase()}`, W / 2, 150, 34, '#ffffff', 'center', 900);
    text(won ? 'A famous night at Lantern Bay!' : drew ? 'Honours even — the cup goes on.' : 'A sore one. The cup demands a replay.', W / 2, 196, 18, won ? PALETTE.green : PALETTE.muted, 'center', 700);
    text(`Tide Coins earned: +${result ? result.earned : 0} 🪙   (win 300 · draw 120 · loss 40 · +25 per goal · +10 clean sheet)`, W / 2, 240, 15, PALETTE.gold, 'center', 700);
    text('GOALS', W / 2, 300, 15, PALETTE.muted, 'center', 800);
    const scorers = state.home.filter((p) => p.goals > 0);
    if (scorers.length === 0) text('No Harbor Lights goals this time.', W / 2, 330, 15, PALETTE.text, 'center', 600);
    scorers.forEach((p, i) => text(`⚽ ${p.name} — ${p.goals} goal${p.goals > 1 ? 's' : ''}  (+1 SHOOT)`, W / 2, 330 + i * 26, 15, PALETTE.text, 'center', 600));
    if (state.injuries.length) text(`Injured: ${state.injuries.join(', ')} — out for the next round.`, W / 2, 420, 15, PALETTE.red, 'center', 700);
    button('to-market', W / 2 - 170, 480, 340, 52, won ? '🛒  TRANSFER MARKET  →' : '↻  REPLAY THE ROUND', true);
  }

  function drawMarketScreen(state) {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, W, H);
    text('🛒  TRANSFER MARKET', W / 2, 70, 30, PALETTE.gold, 'center', 900);
    text(`Tide Coins: ${state.campaign.coins} 🪙   ·   Squad: ${state.campaign.squad.length}/18`, W / 2, 106, 16, PALETTE.text, 'center', 700);
    text('Three players are on the market tonight. Buy to strengthen the XI before the next round.', W / 2, 134, 14, PALETTE.muted, 'center', 600);
    state.campaign.marketOffers.forEach((o, i) => {
      const x = 140 + i * 340;
      panel(x, 170, 320, 280, PALETTE.panel);
      text(o.name, x + 160, 200, 22, '#ffffff', 'center', 800);
      text(`${o.pos}  ·  ${o.flavour}`, x + 160, 228, 13, PALETTE.muted, 'center', 600);
      const stats = [['PACE', o.pace], ['SHOOT', o.shoot], ['PASS', o.pass], ['STAMINA', o.stamina]];
      stats.forEach(([label, v], j) => {
        text(label, x + 24, 268 + j * 30, 13, PALETTE.text, 'left', 700);
        bar(x + 110, 262 + j * 30, 170, 10, v / 100, PALETTE.accent);
        text(String(v), x + 292, 268 + j * 30, 13, '#ffffff', 'left', 700);
      });
      text(`💰 ${o.price} Tide Coins`, x + 160, 392, 17, PALETTE.gold, 'center', 800);
      button('buy-' + i, x + 60, 408, 200, 36, state.campaign.coins >= o.price ? 'BUY' : 'TOO PRICEY', state.campaign.coins >= o.price);
    });
    text('YOUR SQUAD', 140, 470, 15, PALETTE.muted, 'left', 800);
    const names = state.campaign.squad.map((p) => `${p.name} (${p.pos})`).join('  ·  ');
    ctx.fillStyle = PALETTE.text;
    ctx.font = `500 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    wrapText(names, 140, 496, 1000, 20);
    button('next-round', W / 2 - 150, 580, 300, 52, 'NEXT ROUND  →  (Enter)', true);
  }

  function wrapText(str, x, y, maxW, lh) {
    const words = str.split(' ');
    let line = '';
    let yy = y;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy);
        line = word;
        yy += lh;
      } else line = test;
    }
    ctx.fillText(line, x, yy);
  }

  function drawTrophyScreen(state) {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, W, H);
    // Confetti rain.
    for (const c of state.confetti) {
      ctx.fillStyle = c.colour;
      ctx.fillRect(c.x, c.y, 7, 5);
    }
    text('🏆  CHAMPIONS  🏆', W / 2, 110, 44, PALETTE.gold, 'center', 900);
    text('HARBOR LIGHTS FC WIN THE TIDE CUP', W / 2, 175, 30, '#ffffff', 'center', 900);
    text('Final: Harbor Lights 3 – 1 Stormbreak City · Lantern Bay Stadium', W / 2, 215, 17, PALETTE.muted, 'center', 600);
    text('Kito Marlowe lifts the cup as the harbour lights come on.', W / 2, 245, 16, PALETTE.text, 'center', 600);
    // The cup, drawn in code.
    const cx = W / 2;
    const cy = 380;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(cx - 70, cy - 70);
    ctx.lineTo(cx + 70, cy - 70);
    ctx.lineTo(cx + 55, cy + 10);
    ctx.quadraticCurveTo(cx, cy + 40, cx - 55, cy + 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx - 78, cy - 40, 26, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 78, cy - 40, 26, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(cx - 14, cy + 38, 28, 34);
    ctx.fillRect(cx - 46, cy + 72, 92, 12);
    text('TIDE CUP', cx, cy - 30, 20, '#78350f', 'center', 900);
    text('THE ROAD TO THE CUP', W / 2, 500, 15, PALETTE.muted, 'center', 800);
    state.campaign.results.forEach((r, i) => {
      text(`${ROUND_LABELS[i]} — beat ${r.rival} ${r.score[0]}–${r.score[1]}`, W / 2, 530 + i * 24, 15, PALETTE.text, 'center', 600);
    });
    button('play-again', W / 2 - 150, 640, 300, 44, '↻  PLAY AGAIN  (Enter)', true);
  }

  function drawPenaltiesScreen(state) {
    drawMatchScene(state);
    ctx.fillStyle = 'rgba(5,10,20,0.85)';
    ctx.fillRect(0, 0, W, H);
    const pen = state.penalties;
    text('⚽  PENALTY SHOOTOUT', W / 2, 100, 34, PALETTE.gold, 'center', 900);
    text(pen.message, W / 2, 150, 18, '#ffffff', 'center', 700);
    text(`Harbor Lights ${pen.homeKicks.filter((r) => r === 'scored').length} – ${pen.awayKicks.filter((r) => r === 'scored').length} ${state.rival.name}`, W / 2, 190, 20, PALETTE.text, 'center', 700);
    text('Aim with ← →, hold X for power, release to shoot. The keeper dives on instinct.', W / 2, 230, 15, PALETTE.muted, 'center', 600);
    // The spot, the ball, the keeper.
    const cy = 420;
    ctx.fillStyle = PALETTE.pitchB;
    ctx.fillRect(140, 300, 1000, 220);
    ctx.strokeStyle = PALETTE.line;
    ctx.strokeRect(140, 300, 1000, 220);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(540, 320, 200, 14);
    text('GOAL', 640, 345, 14, '#0f172a', 'center', 800);
    const aimX = 640 + pen.aim * 90;
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(aimX, 380, 10, 0, Math.PI * 2);
    ctx.fill();
    drawBall({ x: 640, y: 470, vx: 0, vy: 0, z: 0, vz: 0 });
    text('● Bram Kettle waits on the line…', 640, 510, 14, PALETTE.text, 'center', 600);
    if (pen.done) button('pen-done', W / 2 - 150, 560, 300, 52, 'SEE THE RESULT  (Enter)', true);
  }

  function drawPausedScreen(state) {
    drawMatchScene(state);
    ctx.fillStyle = 'rgba(5,10,20,0.7)';
    ctx.fillRect(0, 0, W, H);
    text('⏸  PAUSED', W / 2, 300, 44, '#ffffff', 'center', 900);
    text('P or Enter — resume    ·    H — how to play', W / 2, 360, 18, PALETTE.text, 'center', 600);
    button('resume', W / 2 - 120, 400, 240, 48, 'RESUME  (P)', true);
  }

  function drawHelpScreen(state) {
    ctx.fillStyle = 'rgba(5,10,20,0.92)';
    ctx.fillRect(0, 0, W, H);
    text('HOW TO PLAY', W / 2, 80, 32, PALETTE.gold, 'center', 900);
    const lines = [
      ['Move', 'Arrow keys or WASD. Click the pitch to run there. You control the nearest player to the ball (gold ring).'],
      ['Pass', 'Space or Z — a lead pass to the best-placed teammate.'],
      ['Shoot', 'Hold X (or K) to charge the power bar, release to shoot. Shots rise and curl with power.'],
      ['Sprint', 'Hold Shift — fast, but it drains stamina. Tired players are slow and error-prone.'],
      ['Slide tackle', 'C — win the ball, but a mistimed slide is a foul: yellow card, second yellow is red.'],
      ['The Cup', 'Win five rounds to lift the Tide Cup. Draws go to golden goal, then penalties.'],
      ['Coins', 'Win 300 · draw 120 · loss 40 · +25 per goal · +10 clean sheet. Spend them in the market.'],
      ['Weather', 'Rain slides the ball and trips players. Wind bends long balls. Pick tactics to match.'],
    ];
    lines.forEach(([t, d], i) => {
      text(t, 240, 130 + i * 56, 17, PALETTE.gold, 'left', 800);
      text(d, 240, 152 + i * 56, 14, PALETTE.text, 'left', 500);
    });
    button('help-close', W / 2 - 120, 600, 240, 48, 'CLOSE  (H)', true);
  }

  function draw(state, screen, best) {
    buttons = [];
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, W, H);
    switch (screen) {
      case SCREEN_TITLE: drawTitleScreen(state, best); break;
      case SCREEN_BRACKET: drawBracketScreen(state); break;
      case SCREEN_PREMATCH: drawPrematchScreen(state); break;
      case SCREEN_MATCH: drawMatchScene(state); break;
      case SCREEN_HALFTIME: drawHalftimeScreen(state); break;
      case SCREEN_FULLTIME: drawFulltimeScreen(state, state.lastResult); break;
      case SCREEN_MARKET: drawMarketScreen(state); break;
      case SCREEN_TROPHY: drawTrophyScreen(state); break;
      case SCREEN_PENALTIES: drawPenaltiesScreen(state); break;
      case SCREEN_PAUSED: drawPausedScreen(state); break;
      case SCREEN_HELP: drawHelpScreen(state); break;
      default: drawTitleScreen(state, best);
    }
    return buttons;
  }

  return { draw };
}
