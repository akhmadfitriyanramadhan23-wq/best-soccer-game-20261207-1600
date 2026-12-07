// Deterministic staged scenes for screenshots: ?shot=<name>&seed=<n> puts the game
// into an exact state with no input, so every screenshot is reproducible.
import { PITCH, WEATHERS } from './config.js';
import { createMatch, awardGoal, spawnConfetti } from './match.js';
import { newCampaign, rollMarket, applyResult } from './campaign.js';
import { formationSpot } from './ai.js';
import { pitchCenterY } from './physics.js';

export function stageShot(name, seed) {
  const campaign = newCampaign(seed);
  campaign.coins = 640;
  campaign.results = [
    { rival: 'Saltwind Rovers', score: [2, 0], outcome: 'WON', earned: 360 },
    { rival: 'Cinder Quay Athletic', score: [3, 1], outcome: 'WON', earned: 385 },
    { rival: 'Northgate Falcons', score: [2, 1], outcome: 'WON', earned: 360 },
    { rival: 'Embervale United', score: [1, 0], outcome: 'WON', earned: 335 },
  ];
  campaign.round = 4;
  const rivalIdx = name === 'cover' || name === 'goal' ? 0 : 4;
  const weather = name === 'cover' ? WEATHERS[0] : WEATHERS[1];
  const state = createMatch(campaign, rivalIdx, weather, '4-3-3');
  state.campaign = campaign;

  if (name === 'cover') {
    // Mid-action, 2nd half, 67:24, Harbor Lights 2–1 Saltwind Rovers, ball mid-pass.
    state.screen = 'match';
    state.score = [2, 1];
    state.elapsedSec = 112.34; // 67:24
    state.half = 2;
    state.possession = 'loose';
    const passer = state.home[7];
    const receiver = state.home[9];
    state.ball.x = (passer.x + receiver.x) / 2;
    state.ball.y = (passer.y + receiver.y) / 2 - 10;
    state.ball.vx = 420;
    state.ball.vy = -60;
    state.ball.z = 0;
    state.passTarget = receiver;
    state.controlled = 9;
    state.morale = 78;
    state.crowd = 0.85;
    state.events = [
      "67' Kito Marlowe scores! 2-1",
      "61' Asha Lindqvist scores! 1-1",
      "54' Saltwind Rovers scores 0-1",
      "45' Half-time: subs made, talk: Attack",
      "23' Kito Marlowe hits the post!",
    ];
    state.home[9].goals = 1;
    state.home[10].goals = 1;
    state.home[9].rating = 8.4;
    state.home[10].rating = 8.1;
    state.home[5].stamina = 42;
    return { state, screen: 'match' };
  }

  if (name === 'goal') {
    // The moment after a goal: banner, crowd, confetti, celebration near the goal.
    state.screen = 'match';
    state.score = [2, 1];
    state.elapsedSec = 113.4; // 68:00
    state.half = 2;
    state.possession = 'home';
    state.goalBanner = "GOAL! Kito Marlowe 68'";
    state.goalScorer = 'Kito Marlowe';
    state.celebrate = 2.4;
    state.morale = 92;
    state.crowd = 1;
    state.events = [
      "68' Kito Marlowe scores! 2-1",
      "61' Asha Lindqvist scores! 1-1",
      "54' Saltwind Rovers scores 0-1",
    ];
    state.home[9].goals = 1;
    state.home[10].goals = 1;
    state.home[9].rating = 8.4;
    state.home[10].rating = 8.1;
    // Celebrating players clustered near the right-hand goal.
    const gx = PITCH.x + PITCH.w - 120;
    const cy = pitchCenterY();
    state.home[9].x = gx; state.home[9].y = cy - 20;
    state.home[10].x = gx - 40; state.home[10].y = cy + 30;
    state.home[7].x = gx - 80; state.home[7].y = cy - 50;
    state.home[6].x = gx - 90; state.home[6].y = cy + 60;
    state.ball.x = gx - 10; state.ball.y = cy + 90;
    state.ball.vx = 0; state.ball.vy = 0;
    spawnConfetti(state, campaign.rng, 110);
    return { state, screen: 'match' };
  }

  if (name === 'market') {
    rollMarket(campaign);
    state.screen = 'market';
    state.campaign.marketOffers = campaign.marketOffers;
    return { state, screen: 'market' };
  }

  if (name === 'trophy') {
    campaign.wonCup = true;
    campaign.results.push({ rival: 'Stormbreak City', score: [3, 1], outcome: 'WON', earned: 385 });
    state.screen = 'trophy';
    state.score = [3, 1];
    spawnConfetti(state, campaign.rng, 160);
    return { state, screen: 'trophy' };
  }

  if (name === 'play') {
    // A live match from kick-off; attract mode plays both sides.
    state.screen = 'match';
    state.attract = true;
    return { state, screen: 'match' };
  }

  // Unknown shot name: fall back to the cover scene.
  return stageShot('cover', seed);
}

// Spread the home XI across the pitch for a lively staged scene (used by cover).
export function spreadPlayers(state, rng) {
  state.home.forEach((p, i) => {
    if (i === 0) return; // keeper stays on the line
    const spot = formationSpot(state.formation, i, true, state.ball.x);
    p.x = spot.x + (rng() - 0.5) * 60;
    p.y = spot.y + (rng() - 0.5) * 80;
  });
  state.away.forEach((p, i) => {
    if (i === 0) return;
    const spot = formationSpot('4-4-2', i, false, state.ball.x);
    p.x = spot.x + (rng() - 0.5) * 60;
    p.y = spot.y + (rng() - 0.5) * 80;
  });
}
