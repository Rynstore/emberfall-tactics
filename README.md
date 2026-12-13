# emberfall-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Rynstore/emberfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Rynstore/emberfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Tactics** — a complete turn-based tactics game in the browser. The Ash Horde has crossed
the Ember River; lead Kael (Ember Knight), Sora (Gale Archer), Mira (Tide Cleric) and Bram
(Stone Warden) across the ford, break **two waves** of raiders led by Varg the Ashlord — or make a
bold push and **seize the Ember Shrine** to win at once.

## How it plays

- **12×9 terrain grid**: meadow, emberwood forest and hills (cover: −2 damage taken, hills extend
  bow range), an impassable river crossed by two plank bridges, and the glowing Ember Shrine.
- **Initiative turn order** panel: fastest unit acts first each round; heroes and foes interleave.
- On a hero's turn: move once on the blue reachable tiles (terrain costs apply), then attack a
  red-ringed foe or use an ability — in any order — then Wait & Guard (half damage) or End turn.
- **Damage forecast** before every strike, including the defender's counterattack.
- **Four distinct abilities**: Shield Bash (knockback), Piercing Volley (cross-shaped AoE),
  Mend (heal an ally), Earth Slam (hits and shoves every adjacent foe).
- **Enemy AI** that picks tiles and targets by damage, kills, counterattack risk and cover —
  and hunts your healer. Wave 2 brings a horned boss; Normal and Hard difficulties.
- Mouse, or keyboard: `WASD`/arrows + `Enter`, `F` attack, `E` ability, `Space` end turn,
  `H` help, `R` restart. Synthesized WebAudio sound, no assets, no network.

## Run it

Play locally (static files, no build step):

```sh
node serve.ts   # then open the local address it prints
```

Hand the entry in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source layout: `game/src/config.js` (map, terrain, classes), `engine.js` (turns, movement,
combat, abilities, AI), `render.js` (canvas art), `audio.js` (synth SFX), `main.js` (UI + input).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
