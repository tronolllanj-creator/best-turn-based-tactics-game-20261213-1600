[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/tronolllanj-creator/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/tronolllanj-creator/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# EMBERFALL STANDARD

A turn-based tactics game: five named heroes hold a burning valley against ash wraiths rising from ember vents. Three campaign maps, victory stars by rounds used.

## How It Plays

- **Grid**: 12×9 tiles (46px each), fixed logical 1280×480, scales to window
- **Heroes (5)**: Kael Thorn & Bram Holt (Knights), Sera Quill (Archer), Mira Ashveil (Pyromancer), Noor Lantern (Cleric)
- **Enemies (7–8 per map)**: Ash Wraiths, Ash Brutes, Cinder Hexers
- **Initiative**: Turn order by SPD desc (ties by ID); every unit acts once per round
- **Terrain**: Plain, Forest (cover −20 hit, cost 2), Hill (+1 range if range>1, cost 2), River (slow cost 3), Ember Vent (3 dmg/round, cost 1)
- **Move range**: Translucent BLUE tiles (Dijkstra over terrain costs)
- **Attack range**: Translucent RED tiles (stronger on enemy tiles)
- **Ability range**: PURPLE tiles
- **Damage forecast**: Click enemy to preview hit% / damage / counter, click again to confirm
- **Abilities (with cooldowns)**:
  - **Charge** (Knight, CD 3): Dash to tile beside enemy within move+1, strike +4 dmg
  - **Volley** (Archer, CD 3): Arrows rain on tile within range 3, 7 dmg to enemies on/adjacent
  - **Ember Nova** (Pyromancer, CD 3): 10 dmg to all enemies on/adjacent to tile within range 2
  - **Mend** (Cleric, CD 2): Heal ally within range 3 for 12 HP
- **Enemy AI**: Move toward nearest hero (prefer forest/hill), attack weakest in range, forecast/counter applies
- **Victory**: All enemies defeated → stars (3 if rounds≤6, 2 if ≤9, else 1); unlocks next map
- **Defeat**: All heroes fall
- **Campaign**: 3 maps — 1 Emberfall Standard, 2 Cinder Ford, 3 The Ashen Crown

## Controls

| Key / Action | Effect |
|---|---|
| Click tile | Select / move / attack / target ability |
| Click enemy (again) | Confirm forecast → attack |
| **Q** | Ability mode |
| **E** | End turn |
| **Tab** | Cycle target (in forecast) |
| **Arrows** | Move cursor |
| **Enter** | Confirm (move/attack/ability) |
| **Esc** | Cancel mode / close panels |
| **1 / 2 / 3** | Select map on campaign screen |
| **R** | Restart current map |
| **M** | Mute / unmute audio |

## Scoring

- **3 stars**: Victory in ≤ 6 rounds
- **2 stars**: Victory in ≤ 9 rounds
- **1 star**: Victory in 10+ rounds
- Stars persist per map; next map unlocks on any victory

## Run Instructions

```bash
# Serve the repo root (game/ must be accessible as static files)
npx serve .
# or
python -m http.server 8080
```

Open `http://localhost:8080/` (or your server URL). No build step, no dependencies — plain ES modules under `game/src/`, entry at `game/main.ts`.

### URL Parameters
- `?seed=N` — deterministic RNG seed
- `?shot=play|aim|nova|victory` — stage a screenshot scene (used by the judge)

## Technical Notes
- **No network**, no `fetch`, no `Date`, no `Math.random` (seeded RNG only)
- **State shape** is canonical across all modules (see `world.js`)
- **Renderer** draws at 1280×480 logical, scales to canvas size
- **Audio** unlocks on first user interaction
- **Screenshots** staged via `shots.js` with real game state
