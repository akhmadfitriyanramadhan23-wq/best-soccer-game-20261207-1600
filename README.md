# best-soccer-game-20261207-1600

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/akhmadfitriyanramadhan23-wq/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/akhmadfitriyanramadhan23-wq/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Tide Cup — Harbor Lights FC**: a complete, original 2D soccer game for the make.fun "Make the best soccer game" bounty ($100). Lead Harbor Lights FC through the five-round Tide Cup at Lantern Bay Stadium — pass, shoot, sprint, tackle and lift the cup. Earn Tide Coins, buy named players on the transfer market, pick formations, and adapt to rain and wind. Every match can end: full-time, golden goal, then penalties.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — desktop Chrome, keyboard + mouse, no network requests, no build step. All art is drawn in code (canvas) and all sounds are synthesised with WebAudio. Or just open `game/index.html` from the files.

## Screenshots

![Cover — mid-action, 2nd half, Harbor Lights 2–1 Saltwind Rovers](screenshots/1-cover.jpg)
*Cover: 67:24, 2nd half — Kito Marlowe (#10) on the ball, Harbor Lights 2–1 up on Saltwind Rovers, dense HUD with stamina, coins, formation, named XI and the match-events log.*

![GOAL! Kito Marlowe 68'](screenshots/2-goal.jpg)
*GOAL! Kito Marlowe 68' — the Lantern Bay crowd erupts, confetti falls, the crowd meter fills.*

![Transfer market](screenshots/3-market.jpg)
*Transfer market: three named players on offer (Haldor Pike, Mira Solberg, Kip Ashdown) with Pace / Shoot / Pass / Stamina bars and prices in Tide Coins.*

![Champions](screenshots/4-trophy.jpg)
*CHAMPIONS — Harbor Lights FC win the Tide Cup 3–1 over Stormbreak City, with the full road to the cup.*

## How to play

- **Move:** Arrow keys / WASD (or click the pitch to run there). You control the player nearest the ball; control switches on passes and turnovers.
- **Pass:** Space — a lead pass to the best-placed teammate. **Shoot:** X — hold to charge power, release to strike (shots rise and curl with power). **Sprint:** Shift — drains stamina, recharges while jogging. **Slide tackle:** C — mistimed tackles foul and can earn cards.
- **Pause:** P. **Help:** H. Menus (title, bracket, pre-match, half-time, market, trophy) are mouse-clickable; Enter confirms.

## The campaign — 5 rounds of the Tide Cup

1. **Saltwind Rovers** — First Round, loose marking
2. **Cinder Quay Athletic** — Second Round, presses harder
3. **Northgate Falcons** — Quarter-Final, organised defence and quick counters
4. **Embervale United** — Semi-Final, high press and a strong keeper
5. **Stormbreak City** — The Final, the champions: fast and clinical

Win to advance; lose and replay the round. Draws go to golden goal, then a penalty shootout.

## Systems that interact

- **Stamina:** sprinting drains each player's bar; exhausted players slow down and misplace passes. Half-time subs bring fresh legs.
- **Weather:** Clear, Rain (the ball slides further, players slip) or Wind (pushes long balls) — rolled per match, shown pre-match and in the HUD.
- **Economy + transfers:** win 300 coins, draw 120, loss 40, +25 per goal, +10 per clean sheet. Spend them between rounds on named market players with real stats.
- **Tactics:** formations 4-4-2 / 4-3-3 / 3-5-2 change positioning and AI behaviour; half-time team talks (Attack / Hold / Defend) shift mentality.
- **Morale + crowd:** goals fill the crowd meter and lift morale (a small home boost); conceding drops it.
- **Cards + injuries:** mistimed tackles can foul, earn yellows (two = red), or injure a named player out for the next round.
- **Progression:** named players gain +1 in a stat after a good match (goal, assist, clean sheet).

## The team — Harbor Lights FC

Bram Kettle (GK); Maro Tindall, Joss Harrow, Ilya Voss, Fenwick Hale (DF); Tomas Wren, Sable Okafor, Rook Calloway, Nia Storme (MF); Kito Marlowe, Asha Lindqvist (FW). Bench: Perrin Sloane, Dario Fenn, Wrenna Cobb, Otto Brine. Home: Lantern Bay Stadium.

## Files

- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` (Node 22, stdlib only).
- `game/index.html` + `game/src/*.js` — the game, split by job: `config` (teams, players, weather, formations), `random` (seeded RNG), `audio` (WebAudio synth), `physics` (ball + movement), `ai` (teammates, opponents, keepers), `match` (clock, goals, fouls, penalties), `campaign` (cup, coins, market, tactics), `render` (canvas + HUD + screens), `input` (keyboard + mouse), `shots` (deterministic `?shot=` staging), `main` (boot + loop).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — tiny static server for local play. `shots.json` — the four staged screenshots.
- `screenshots/` — 4 real renders of the game's own code (1280×720).

## Staged screenshots

The game supports deterministic staging for screenshots: `game/index.html?shot=cover&seed=7` (mid-action 67:24, 2–1), `?shot=goal&seed=7` (goal moment), `?shot=market&seed=7` (transfer market), `?shot=trophy&seed=7` (champions). `?shot=play` starts a live match with attract-mode AI on both sides.

---

<sub>Entered on [make.fun](https://make.fun/?ref=4g7knchf&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
