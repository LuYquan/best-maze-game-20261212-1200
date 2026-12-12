# EMBERDEEP

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/LuYquan/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/LuYquan/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**A lantern-lit maze descent with a map that fills as you go.**

You are an ember sprite carrying a lantern through stone-cavern mazes that sink
deeper layer by layer. Fog hides everything beyond your light — but everywhere
your lantern has been fills in on a parchment treasure map, cell by cell. Reach
the glowing Deep Gate before the lamp oil runs out.

![Cover](screenshots/1-cover.jpg)

## The descent

- **12 depths, 4 layers** — Mossdeep, Amberworks, Crystalvault and Embercore,
  each with its own palette and rule: Lantern Bloom (wider light), Rich Amber
  (richer flasks, cheaper dash), Resonance (crystals widen your light) and
  Heat (oil burns faster, embers pay more).
- **Fog of war + filling map** — full lantern light, dimmed explored memory,
  black unexplored; the parchment minimap tracks `MAP n%` live and the exit
  diamond is always marked.
- **Lamp-oil economy** — every depth has a par time and an oil budget derived
  from its solution length. Oil flasks and ember stars refill the lantern;
  dashing and wraith touches drain it.
- **Keys & stone gates** — gold keys hide in dead ends reachable before their
  gate; carrying one into a gate grinds it open.
- **Fog wraiths** — sentries patrol corridors, chase on line of sight, and a
  touch costs 8s of oil and knocks your key loose.
- **Portal rings, dash, click-to-walk** — violet rings leap across the depth,
  Shift dashes with an afterimage trail, and clicking explored ground draws a
  dashed path band you auto-walk.
- **3 extra modes** — Time Trial (oil never runs out), Endless Descent
  (procedural, ever deeper) and Daily Deep (one date-seeded maze per day),
  plus DARKNESS and HASTE challenge modifiers.

![Depth select](screenshots/2-depths.jpg)
![Crystalvault](screenshots/3-crystal.jpg)
![Victory](screenshots/4-victory.jpg)

## Controls

| Input | Action |
|---|---|
| WASD / arrow keys | Move (input-buffered, last direction wins) |
| Shift / Space | Dash (burns a little oil) |
| Click explored ground | Walk a dashed path there |
| Tab or click minimap | Big parchment map |
| P / Esc | Pause |
| R | Restart depth |
| M | Mute |

Progress (stars, best times, unlocks, endless record) persists locally.

## Run it

Open `game/index.html` in any desktop browser — no build step, no network.
Or serve the folder:

```sh
python3 -m http.server --directory game 8080
```

## Tech

Pure Canvas 2D + WebAudio, zero dependencies and zero external assets: every
sprite is drawn procedurally and every sound (cave wind, water drips, plucked
strings per layer, pickups, gates, wraiths) is synthesized. Mazes are seeded
(mulberry32 + recursive backtracker + braid loops) and validated at generation
time — solvable, keys reachable before their gates, embers reachable — so a
depth can never soft-lock. The whole maze always fits the viewport; tile size
adapts from 21px to 48px.

## License

MIT — see [LICENSE](LICENSE).
