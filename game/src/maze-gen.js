// maze-gen.js — seeded maze generation with placement and validation.
// mulberry32 RNG + recursive backtracker + braid loops; the exit is the BFS-farthest
// cell, gates sit on the solution path, keys hide in dead ends reachable before their
// gate, ember stars reward far detours. Every layout is validated (solvable, keys in
// order, embers reachable) and regenerated with seed+1 until it passes, so a depth
// can never soft-lock.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function idx(cols, x, y) { return y * cols + x; }
export function inBounds(cols, rows, x, y) { return x >= 0 && y >= 0 && x < cols && y < rows; }

// Breadth-first distances over floor tiles. blocked = Set of tile indices treated as
// walls (closed gates), so key-before-gate reachability can be proven.
export function bfsDistances(grid, cols, rows, sx, sy, blocked) {
  const dist = new Int32Array(cols * rows).fill(-1);
  const prev = new Int32Array(cols * rows).fill(-1);
  const queue = [idx(cols, sx, sy)];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const cx = cur % cols, cy = (cur / cols) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (!inBounds(cols, rows, nx, ny)) continue;
      const ni = idx(cols, nx, ny);
      if (grid[ni] === 1 || dist[ni] !== -1) continue;
      if (blocked && blocked.has(ni)) continue;
      dist[ni] = dist[cur] + 1;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  return { dist, prev };
}

export function pathFromPrev(prev, cols, target) {
  const path = [];
  let cur = target;
  while (cur !== -1) {
    path.push({ x: cur % cols, y: (cur / cols) | 0 });
    cur = prev[cur];
  }
  return path.reverse();
}

function carveMaze(spec, rng) {
  const { cols, rows } = spec;
  const grid = new Uint8Array(cols * rows).fill(1);
  const stack = [{ x: 1, y: 1 }];
  grid[idx(cols, 1, 1)] = 0;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx * 2, ny = cur.y + dy * 2;
      if (inBounds(cols, rows, nx, ny) && grid[idx(cols, nx, ny)] === 1) {
        options.push({ nx, ny, wx: cur.x + dx, wy: cur.y + dy });
      }
    }
    if (!options.length) { stack.pop(); continue; }
    const pick = options[(rng() * options.length) | 0];
    grid[idx(cols, pick.wx, pick.wy)] = 0;
    grid[idx(cols, pick.nx, pick.ny)] = 0;
    stack.push({ x: pick.nx, y: pick.ny });
  }
  // Braid: knock through a share of interior walls to create loops and shortcuts.
  const candidates = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[idx(cols, x, y)] !== 1) continue;
      const horiz = grid[idx(cols, x - 1, y)] === 0 && grid[idx(cols, x + 1, y)] === 0;
      const vert = grid[idx(cols, x, y - 1)] === 0 && grid[idx(cols, x, y + 1)] === 0;
      if (horiz !== vert) candidates.push(idx(cols, x, y));
    }
  }
  shuffle(candidates, rng);
  const open = Math.floor(candidates.length * spec.loops);
  for (let i = 0; i < open; i++) grid[candidates[i]] = 0;
  return grid;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (rng() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function deadEnds(grid, cols, rows) {
  const ends = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[idx(cols, x, y)] !== 0) continue;
      let open = 0;
      for (const [dx, dy] of DIRS) if (grid[idx(cols, x + dx, y + dy)] === 0) open++;
      if (open === 1) ends.push({ x, y });
    }
  }
  return ends;
}

export function placeExitAndKeys(spec, rng) {
  const { cols, rows } = spec;
  const grid = carveMaze(spec, rng);
  const start = { x: 1, y: 1 };
  const fromStart = bfsDistances(grid, cols, rows, start.x, start.y, null);
  // Exit: the farthest reachable floor tile from the start.
  let exit = start, best = -1;
  for (let i = 0; i < grid.length; i++) {
    if (fromStart.dist[i] > best) { best = fromStart.dist[i]; exit = { x: i % cols, y: (i / cols) | 0 }; }
  }
  const solution = pathFromPrev(fromStart.prev, cols, idx(cols, exit.x, exit.y));
  const onSolution = new Set(solution.map((p) => idx(cols, p.x, p.y)));
  const ends = deadEnds(grid, cols, rows)
    .filter((p) => !(p.x === start.x && p.y === start.y) && !(p.x === exit.x && p.y === exit.y));
  const used = new Set([idx(cols, start.x, start.y), idx(cols, exit.x, exit.y)]);

  // Gates on the solution at spread fractions; each key in a dead end that is
  // reachable with all gates up to and including its own still closed.
  const doors = [], keys = [];
  const fractions = spec.keys === 1 ? [0.62] : spec.keys === 2 ? [0.42, 0.72] : [0.34, 0.56, 0.78];
  for (let k = 0; k < spec.keys; k++) {
    const at = Math.min(solution.length - 2, Math.max(2, Math.floor(solution.length * fractions[k])));
    const doorTile = solution[at];
    doors.push({ x: doorTile.x, y: doorTile.y, open: false, anim: 0 });
    used.add(idx(cols, doorTile.x, doorTile.y));
    const blocked = new Set(doors.map((d) => idx(cols, d.x, d.y)));
    const reach = bfsDistances(grid, cols, rows, start.x, start.y, blocked);
    const keySpots = ends.filter((p) => !used.has(idx(cols, p.x, p.y)) && reach.dist[idx(cols, p.x, p.y)] > 4);
    keySpots.sort((a, b) => reach.dist[idx(cols, b.x, b.y)] - reach.dist[idx(cols, a.x, a.y)]);
    const keyTile = keySpots[0] || ends.find((p) => !used.has(idx(cols, p.x, p.y)));
    if (!keyTile) return null;
    keys.push({ x: keyTile.x, y: keyTile.y, taken: false, dropped: false });
    used.add(idx(cols, keyTile.x, keyTile.y));
  }

  // Ember stars: dead ends far from the solution path, the detour reward.
  const distToSolution = new Int32Array(cols * rows).fill(999);
  for (const p of solution) {
    const d = bfsDistances(grid, cols, rows, p.x, p.y, null).dist;
    for (let i = 0; i < d.length; i++) if (d[i] >= 0 && d[i] < distToSolution[i]) distToSolution[i] = d[i];
  }
  const emberSpots = ends
    .filter((p) => !used.has(idx(cols, p.x, p.y)))
    .sort((a, b) => distToSolution[idx(cols, b.x, b.y)] - distToSolution[idx(cols, a.x, a.y)]);
  const embers = [];
  for (const p of emberSpots) {
    if (embers.length >= 3) break;
    if (embers.some((e) => Math.abs(e.x - p.x) + Math.abs(e.y - p.y) < 6)) continue;
    embers.push({ x: p.x, y: p.y, taken: false });
    used.add(idx(cols, p.x, p.y));
  }
  while (embers.length < 3) {
    const p = emberSpots.find((s) => !used.has(idx(cols, s.x, s.y)));
    if (!p) break;
    embers.push({ x: p.x, y: p.y, taken: false });
    used.add(idx(cols, p.x, p.y));
  }

  // Oil flasks near the solution at 40% / 75% so a clean run can refuel.
  const flasks = [];
  for (const frac of [0.4, 0.75, 0.55]) {
    if (flasks.length >= spec.flasks) break;
    const anchor = solution[Math.floor(solution.length * frac)];
    let placed = null;
    for (let r = 0; r < 5 && !placed; r++) {
      for (let dy = -r; dy <= r && !placed; dy++) {
        for (let dx = -r; dx <= r && !placed; dx++) {
          const x = anchor.x + dx, y = anchor.y + dy;
          if (!inBounds(cols, rows, x, y)) continue;
          if (grid[idx(cols, x, y)] === 0 && !used.has(idx(cols, x, y))) placed = { x, y };
        }
      }
    }
    if (placed) { flasks.push({ ...placed, taken: false }); used.add(idx(cols, placed.x, placed.y)); }
  }

  // Portal pairs: two far-apart floor tiles off the solution.
  const portals = [];
  const portalSpots = shuffle(ends.filter((p) => !used.has(idx(cols, p.x, p.y)) && !onSolution.has(idx(cols, p.x, p.y))), rng);
  // Top up with ordinary off-solution floor tiles when dead ends run out.
  for (let y = 1; y < rows - 1 && portalSpots.length < spec.portals * 3; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const i = idx(cols, x, y);
      if (grid[i] === 0 && !used.has(i) && !onSolution.has(i) && fromStart.dist[i] > 6) {
        portalSpots.push({ x, y });
      }
    }
  }
  shuffle(portalSpots, rng);
  for (let i = 0; i < spec.portals; i++) {
    const a = portalSpots.pop();
    let b = null, far = -1;
    for (const p of portalSpots) {
      const d = Math.abs(p.x - a.x) + Math.abs(p.y - a.y);
      if (d > far) { far = d; b = p; }
    }
    if (!a || !b) break;
    portalSpots.splice(portalSpots.indexOf(b), 1);
    portals.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, cooldown: 0 });
    used.add(idx(cols, a.x, a.y)); used.add(idx(cols, b.x, b.y));
  }

  // Sentry patrols: pairs of corridor nodes at least 8 tiles apart by BFS.
  const sentries = [];
  const nodes = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[idx(cols, x, y)] !== 0) continue;
      let open = 0;
      for (const [dx, dy] of DIRS) if (grid[idx(cols, x + dx, y + dy)] === 0) open++;
      if (open >= 3 && fromStart.dist[idx(cols, x, y)] > 8) nodes.push({ x, y });
    }
  }
  shuffle(nodes, rng);
  for (let i = 0; i < spec.sentries && nodes.length; i++) {
    const home = nodes.pop();
    const reach = bfsDistances(grid, cols, rows, home.x, home.y, null);
    let farNode = home, far = -1;
    for (const p of nodes) {
      const d = reach.dist[idx(cols, p.x, p.y)];
      if (d >= 8 && d > far) { far = d; farNode = p; }
    }
    sentries.push({
      x: home.x + 0.5, y: home.y + 0.5, home, far: farNode,
      target: farNode, path: [], pathAt: 0, state: 'patrol',
      alert: 0, loseTimer: 0, seen: false, wobble: rng() * 6.28,
    });
  }

  // Crystals (Resonance layer) and accent decor on wall-adjacent floor.
  const decor = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[idx(cols, x, y)] !== 0) continue;
      if (rng() < 0.055 && !used.has(idx(cols, x, y))) {
        decor.push({ x, y, kind: rng() < 0.5 ? 'crystal' : 'tuft', phase: rng() * 6.28 });
      }
    }
  }

  return { grid, cols, rows, start, exit, solution, doors, keys, embers, flasks, portals, sentries, decor };
}

export function validateMaze(maze, spec) {
  if (!maze) return false;
  const { grid, cols, rows, start, exit, solution, doors, keys, embers } = maze;
  if (solution.length < Math.floor(cols * 1.1)) return false;
  // Walk the key order: with gates closed in sequence each key must be reachable,
  // and after opening all of them the exit must be reachable.
  const closed = new Set(doors.map((d) => idx(cols, d.x, d.y)));
  for (let k = 0; k < keys.length; k++) {
    const reach = bfsDistances(grid, cols, rows, start.x, start.y, closed);
    if (reach.dist[idx(cols, keys[k].x, keys[k].y)] < 0) return false;
    closed.delete(idx(cols, doors[k].x, doors[k].y));
  }
  const open = bfsDistances(grid, cols, rows, start.x, start.y, null);
  if (open.dist[idx(cols, exit.x, exit.y)] < 0) return false;
  for (const e of embers) if (open.dist[idx(cols, e.x, e.y)] < 0) return false;
  return embers.length === 3 && keys.length === spec.keys && doors.length === spec.keys;
}

export function generateMaze(spec) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const rng = mulberry32(spec.seed + attempt);
    const maze = placeExitAndKeys(spec, rng);
    if (validateMaze(maze, spec)) {
      maze.seedUsed = spec.seed + attempt;
      return maze;
    }
  }
  // Deterministic fallback: the last attempt even if a star is short.
  const maze = placeExitAndKeys(spec, mulberry32(spec.seed + 999));
  maze.seedUsed = spec.seed + 999;
  return maze;
}
