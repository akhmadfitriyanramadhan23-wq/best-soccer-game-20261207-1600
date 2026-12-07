// Boot and the one loop: input every frame, the match advances in fixed 1/60 s steps,
// and the renderer paints what is there. Screens: title → bracket → prematch → match
// → half-time → full-time → market → next round → trophy. Penalties settle drawn cups.
//
// ?seed=N fixes the weather and market rolls. ?shot=cover|goal|market|trophy|play
// (with &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { STEP, BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createMatch, stepMatch, makeSubstitution, startPenalties, takePenalty } from './match.js';
import { newCampaign, rollWeather, applyResult, rollMarket, buyPlayer } from './campaign.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_HELP } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_BRACKET, SCREEN_PREMATCH, SCREEN_MATCH, SCREEN_HALFTIME, SCREEN_FULLTIME, SCREEN_MARKET, SCREEN_TROPHY, SCREEN_PENALTIES, SCREEN_PAUSED, SCREEN_HELP } from './render.js';
import { stageShot } from './shots.js';
import { unlockAudio, sfxKick, sfxWhistle, sfxClick, sfxGoal, sfxSave, setCrowd } from './audio.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return window.localStorage.getItem(BEST_KEY) || '';
  } catch {
    return '';
  }
}
function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, value);
  } catch {
    // Storage can be off: the best result then lasts this visit only.
  }
}

// Fake input for attract mode (?shot=play): the home side plays itself.
function attractInput(state) {
  let passTimer = 0;
  return {
    direction() {
      const ctrl = state.home[state.controlled];
      const carrying = state.possession === 'home';
      const target = carrying ? { x: 900, y: 380 } : { x: state.ball.x, y: state.ball.y };
      const dx = target.x - ctrl.x;
      const dy = target.y - ctrl.y;
      const d = Math.hypot(dx, dy) || 1;
      return { x: dx / d, y: dy / d };
    },
    sprint() { return false; },
    shootHeld() { return false; },
    consumePass() {
      passTimer += 1;
      if (state.possession === 'home' && passTimer > 240) { passTimer = 0; return true; }
      return false;
    },
    consumeSlide() { return false; },
    get clickTarget() { return null; },
    set clickTarget(_v) {},
  };
}

function runShot(name) {
  const { state, screen } = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(state, screen, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  if (name === 'play') {
    // Attract mode: let the match run so the clock advances for the play-test.
    const input = attractInput(state);
    let last = performance.now();
    let acc = 0;
    window.__shotReady = true;
    function frame(now) {
      requestAnimationFrame(frame);
      acc += Math.min((now - last) / 1000, MAX_FRAME);
      last = now;
      while (acc >= STEP) {
        stepMatch(state, input, STEP, state.campaign.rng);
        acc -= STEP;
      }
      renderer.draw(state, 'match', readBest());
      window.__clockSeconds = state.elapsedSec;
    }
    requestAnimationFrame(frame);
    return;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const rng = createRandom(seed);
  let campaign = newCampaign(seed);
  let state = null;
  let screen = SCREEN_TITLE;
  let screenBeforeHelp = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let buttons = [];
  let pendingSubOut = null;
  let penTimer = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    rollWeather(campaign);
    state = createMatch(campaign, campaign.round, campaign.weather, campaign.formation);
    state.campaign = campaign;
    screen = SCREEN_MATCH;
    sfxWhistle(false);
    announce(`Kick-off! Harbor Lights against ${state.rival.name}.`);
  }

  function handleMatchEvents(events) {
    for (const ev of events) {
      if (ev === 'goal-home') { sfxGoal(); announce(state.goalBanner); }
      else if (ev === 'goal-away') { sfxGoal(); announce(`${state.rival.name} score.`); }
      else if (ev === 'golden-goal-win') { sfxGoal(); finishMatch(); }
      else if (ev === 'shoot' || ev === 'pass') sfxKick(0.5);
      else if (ev === 'save') sfxSave();
      else if (ev === 'halftime') { sfxWhistle(false); screen = SCREEN_HALFTIME; announce('Half-time.'); }
      else if (ev === 'golden-goal') { announce('Golden goal extra time!'); }
      else if (ev === 'penalties') { screen = SCREEN_PENALTIES; announce('Penalties!'); }
      else if (ev === 'fulltime') { finishMatch(); }
    }
  }

  function finishMatch() {
    if (state.penalties && state.penalties.done) {
      // The shootout decides it: a win in the shootout is a cup win.
      state.score = state.penalties.winner === 'home' ? [1, 0] : [0, 1];
    }
    const result = applyResult(campaign, state);
    state.lastResult = result;
    if (result.outcome === 'WON') {
      const label = `Reached ${['Round 2', 'Quarter-final', 'Semi-final', 'Final', 'CHAMPIONS'][campaign.round - 1] || 'Round 2'}`;
      best = campaign.wonCup ? 'TIDE CUP CHAMPIONS' : label;
      saveBest(best);
    }
    sfxWhistle(true);
    screen = SCREEN_FULLTIME;
    announce(`Full-time: Harbor Lights ${state.score[0]}–${state.score[1]} ${state.rival.name}.`);
  }

  function step() {
    if (screen !== SCREEN_MATCH || !state) return;
    const events = stepMatch(state, input, STEP, rng);
    handleMatchEvents(events);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_HELP) {
      if (screen === SCREEN_HELP) screen = screenBeforeHelp;
      else { screenBeforeHelp = screen; screen = SCREEN_HELP; }
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_MATCH) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_MATCH;
      return;
    }
    if (!(actions & ACTION_CONFIRM)) return;
    unlockAudio();
    sfxClick();
    if (screen === SCREEN_TITLE) screen = SCREEN_BRACKET;
    else if (screen === SCREEN_BRACKET) screen = SCREEN_PREMATCH;
    else if (screen === SCREEN_PREMATCH) startMatch();
    else if (screen === SCREEN_HALFTIME) screen = SCREEN_MATCH;
    else if (screen === SCREEN_FULLTIME) goAfterFulltime();
    else if (screen === SCREEN_MARKET) screen = SCREEN_BRACKET;
    else if (screen === SCREEN_TROPHY) { campaign = newCampaign(seed); screen = SCREEN_TITLE; }
    else if (screen === SCREEN_PENALTIES && state.penalties && state.penalties.done) finishMatch();
    else if (screen === SCREEN_PAUSED) screen = SCREEN_MATCH;
  }

  function goAfterFulltime() {
    if (!state) return;
    if (campaign.wonCup) { screen = SCREEN_TROPHY; return; }
    if (state.lastResult && state.lastResult.outcome === 'WON') {
      rollMarket(campaign);
      screen = SCREEN_MARKET;
    } else {
      // Lost the round: replay it.
      screen = SCREEN_PREMATCH;
    }
  }

  function handleClick(point) {
    if (!point) return;
    unlockAudio();
    for (const b of buttons) {
      if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) {
        sfxClick();
        clickButton(b.id);
        return;
      }
    }
    // A click on the pitch during a match runs the controlled player there.
    if (screen === SCREEN_MATCH && state && point.x < 916) {
      input.clickTarget = { x: point.x, y: point.y };
    }
  }

  function clickButton(id) {
    if (id === 'start') screen = SCREEN_BRACKET;
    else if (id === 'play-next') screen = SCREEN_PREMATCH;
    else if (id === 'kickoff') startMatch();
    else if (id === 'second-half') screen = SCREEN_MATCH;
    else if (id === 'to-market') goAfterFulltime();
    else if (id === 'next-round') screen = SCREEN_BRACKET;
    else if (id === 'play-again') { campaign = newCampaign(seed); screen = SCREEN_TITLE; }
    else if (id === 'resume') screen = SCREEN_MATCH;
    else if (id === 'help-close') screen = screenBeforeHelp;
    else if (id === 'pen-done' && state.penalties && state.penalties.done) finishMatch();
    else if (id.startsWith('formation-')) {
      const f = id.slice('formation-'.length);
      campaign.formation = f;
      if (state) state.formation = f;
    } else if (id.startsWith('talk-')) {
      const t = id.slice('talk-'.length);
      campaign.teamTalk = t;
      if (state) state.teamTalk = t;
    } else if (id.startsWith('buy-')) {
      const i = Number(id.slice(4));
      const res = buyPlayer(campaign, i);
      if (res.ok) announce(`Signed ${res.player.name}!`);
    } else if (id.startsWith('sub-out-')) {
      pendingSubOut = Number(id.slice(8));
    } else if (id.startsWith('sub-in-')) {
      if (pendingSubOut !== null && state) {
        makeSubstitution(state, pendingSubOut, Number(id.slice(7)));
        pendingSubOut = null;
      }
    }
  }

  function handleMenuKeys() {
    // Formation keys on the pre-match screen, team-talk keys, half-time subs by number.
    const k = input.keys;
    if (screen === SCREEN_PREMATCH) {
      if (k.has('1')) campaign.formation = '4-4-2';
      if (k.has('2')) campaign.formation = '4-3-3';
      if (k.has('3')) campaign.formation = '3-5-2';
      if (k.has('a')) campaign.teamTalk = 'Attack';
      if (k.has('d')) campaign.teamTalk = 'Defend';
      if (state) state.formation = campaign.formation;
      if (state) state.teamTalk = campaign.teamTalk;
    }
    if (screen === SCREEN_PENALTIES && state && state.penalties && !state.penalties.done) {
      const pen = state.penalties;
      if (pen.turn === 'home') {
        if (k.has('ArrowLeft')) pen.aim = Math.max(-1, pen.aim - 0.03);
        if (k.has('ArrowRight')) pen.aim = Math.min(1, pen.aim + 0.03);
        if (k.has('x') || k.has('X')) { pen.charging = true; pen.power = Math.min(1, pen.power + 0.016); }
        else if (pen.charging) {
          pen.charging = false;
          takePenalty(state, rng);
          pen.power = 0;
        }
      } else {
        // The rival takes its kick after a beat.
        penTimer += 1;
        if (penTimer > 70) {
          penTimer = 0;
          pen.aim = (rng() - 0.5) * 1.6;
          pen.power = 0.4 + rng() * 0.5;
          takePenalty(state, rng);
          pen.power = 0;
          if (pen.done) announce(pen.message);
        }
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleMenuKeys();
    handleClick(input.takeClick());
    if (screen === SCREEN_MATCH) {
      while (accumulator >= STEP && screen === SCREEN_MATCH) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // The renderer's screens read the live state; on menu screens use the campaign shell.
    const view = state || { campaign, rival: campaign.rivals[0], weather: campaign.weather, formation: campaign.formation, teamTalk: campaign.teamTalk, score: [0, 0], half: 1, events: [], home: [], away: [], ball: { x: 470, y: 380, vx: 0, vy: 0, z: 0, vz: 0 }, controlled: 0, morale: 60, crowd: 0.4, coins: campaign.coins, confetti: [], round: campaign.round };
    buttons = renderer.draw(view, screen, best);
  }

  announce('Tide Cup. Press Enter to start the cup.');
  setCrowd(0.3);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
