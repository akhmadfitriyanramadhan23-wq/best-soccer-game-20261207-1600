// The cup campaign: bracket, Tide Coins, transfer market, tactics, morale, progression.
import { RIVALS, MARKET_POOL, COINS, HOME_SQUAD, HOME_BENCH, WEATHERS } from './config.js';
import { clamp } from './random.js';
import { createRandom, pick } from './random.js';

export function newCampaign(seed) {
  const rng = createRandom(seed);
  return {
    seed, rng,
    rivals: RIVALS,
    round: 0,
    squad: [...HOME_SQUAD.map((p) => ({ ...p })), ...HOME_BENCH.map((p) => ({ ...p }))],
    coins: 150,
    results: [], // { rival, score, outcome } per round played
    injured: [],
    weather: pick(rng, WEATHERS),
    formation: '4-4-2',
    teamTalk: 'Hold',
    marketOffers: [],
    bestResult: '',
    wonCup: false,
  };
}

export function rollWeather(campaign) {
  campaign.weather = pick(campaign.rng, WEATHERS);
  return campaign.weather;
}

// Coins earned from a finished match: win 300, draw 120, loss 40, +25 a goal, +10 clean sheet.
export function coinsForResult(score, conceded) {
  const [h, a] = score;
  const base = h > a ? COINS.win : h === a ? COINS.draw : COINS.loss;
  return base + h * COINS.perGoal + (a === 0 ? COINS.cleanSheet : 0);
}

export function applyResult(campaign, state) {
  const earned = coinsForResult(state.score, state.score[1]);
  campaign.coins += earned;
  const outcome = state.score[0] > state.score[1] ? 'WON' : state.score[0] === state.score[1] ? 'DREW' : 'LOST';
  campaign.results.push({ rival: state.rival.name, score: [...state.score], outcome, earned });
  campaign.injured = [...state.injuries];
  // Progression: scorers and the keeper on a clean sheet gain +1 in a stat.
  for (const p of state.home) {
    const squadP = campaign.squad.find((s) => s.name === p.name);
    if (!squadP) continue;
    if (p.goals > 0) squadP.shoot = Math.min(99, squadP.shoot + p.goals);
    if (state.score[1] === 0 && p.pos === 'GK') squadP.stamina = Math.min(99, squadP.stamina + 1);
  }
  if (outcome === 'WON') campaign.round += 1;
  if (campaign.round >= RIVALS.length) campaign.wonCup = true;
  return { earned, outcome };
}

// Offer three fresh market players (deterministic per round from the seeded RNG).
export function rollMarket(campaign) {
  const pool = [...MARKET_POOL];
  const offers = [];
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(campaign.rng() * pool.length);
    offers.push(pool.splice(idx, 1)[0]);
  }
  campaign.marketOffers = offers;
  return offers;
}

export function buyPlayer(campaign, offerIndex) {
  const offer = campaign.marketOffers[offerIndex];
  if (!offer) return { ok: false, reason: 'No such offer' };
  if (campaign.coins < offer.price) return { ok: false, reason: 'Not enough Tide Coins' };
  if (campaign.squad.length >= 18) return { ok: false, reason: 'Squad is full (18)' };
  campaign.coins -= offer.price;
  campaign.squad.push({
    name: offer.name, num: 16 + campaign.squad.length, pos: offer.pos,
    pace: offer.pace, shoot: offer.shoot, pass: offer.pass, stamina: offer.stamina,
  });
  campaign.marketOffers.splice(offerIndex, 1);
  return { ok: true, player: offer };
}

export function releasePlayer(campaign, squadIndex) {
  if (campaign.squad.length <= 11) return { ok: false, reason: 'Need at least 11 players' };
  const [gone] = campaign.squad.splice(squadIndex, 1);
  campaign.coins += 60;
  return { ok: true, player: gone };
}

export function setFormation(campaign, formation) {
  if (['4-4-2', '4-3-3', '3-5-2'].includes(formation)) campaign.formation = formation;
  return campaign.formation;
}

export function moraleLabel(morale) {
  if (morale >= 75) return 'Buzzing';
  if (morale >= 55) return 'Confident';
  if (morale >= 35) return 'Nervous';
  return 'Flat';
}
