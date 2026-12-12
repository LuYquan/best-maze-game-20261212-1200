# best-maze-game-20261212-1200

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/LuYquan/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/LuYquan/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**EMBERDEEP** — a lantern-lit maze descent with a map that fills as you go. You are an ember sprite carrying a lantern through twelve seeded stone-cavern depths across four layers (Mossdeep, Amberworks, Crystalvault, Embercore). The parchment map fills cell by cell as you explore, the exit gate glows cyan through the fog, and every run is timed, step-counted, and rationed by lantern oil.

## How it plays

- **12 depths, 3 modes** — Descent campaign with stars and best times, Time Trial racing, Endless Descent procedural depths, plus a Daily Deep seeded maze. Challenge modifiers: DARKNESS (half light) and HASTE (0.7× oil).
- **Keys & stone gates** — gold keys hide in dead ends; gates block the solution path.
- **Fog wraiths** — sentries patrol corridors, chase on line of sight, and cost 8s of oil plus your key on touch.
- **Oil economy** — oil drains every second and on dash; ember stars in dead ends and oil flasks refill it. Each layer bends the rules (Lantern Bloom, Rich Amber, Resonance, Heat).
- **Portal rings** leap across the maze. Click any explored cell to walk a dashed path there; Tab opens the full map.

Controls: WASD / arrows move · Click sets a path · Shift / Space dash · Tab map · P pause · M mute · R restart.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Pure Canvas + WebAudio, zero dependencies, no network requests. All art and sound are procedural and original; mazes are seeded and validated at generation time (solvable, keys reachable before their gates).

![Cover](screenshots/1-cover.jpg)
![Depths](screenshots/2-depths.jpg)
![Crystalvault](screenshots/3-crystal.jpg)
![Victory](screenshots/4-victory.jpg)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
