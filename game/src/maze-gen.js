// maze-gen.js — seeded maze generation, placement of exit/keys/embers, and validation.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function generateMaze(spec) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const maze = buildMaze(spec, spec.seed + attempt * 7919);
    if (validateMaze(maze)) return maze;
  }
  return buildMaze(spec, spec.seed);
}

function buildMaze(spec, seed) {
  const { cols, rows } = spec;
  const rng = mulberry32(seed);
  const wall = new Uint8Array(cols * rows).fill(1);
  const at = (x, y) => y * cols + x;
  // recursive backtracker on odd lattice
  const stack = [[1, 1]];
  wall[at(1, 1)] = 0;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx * 2, ny = cy + dy * 2;
      if (nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && wall[at(nx, ny)]) options.push([dx, dy, nx, ny]);
    }
    if (!options.length) { stack.pop(); continue; }
    const [dx, dy, nx, ny] = options[Math.floor(rng() * options.length)];
    wall[at(cx + dx, cy + dy)] = 0;
    wall[at(nx, ny)] = 0;
    stack.push([nx, ny]);
  }
  // braid: knock extra walls to create loops
  const braidWalls = [];
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    if (!wall[at(x, y)]) continue;
    const horiz = !wall[at(x - 1, y)] && !wall[at(x + 1, y)];
    const vert = !wall[at(x, y - 1)] && !wall[at(x, y + 1)];
    if (horiz !== vert) braidWalls.push([x, y]);
  }
  shuffle(braidWalls, rng);
  const knock = Math.floor(braidWalls.length * spec.loop);
  for (let i = 0; i < knock; i++) wall[at(braidWalls[i][0], braidWalls[i][1])] = 0;

  const start = { x: 1, y: 1 };
  const dist = bfs(wall, cols, rows, start, null);
  let exit = start, best = -1;
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    const d = dist[at(x, y)];
    if (d > best) { best = d; exit = { x, y }; }
  }
  const solution = pathTo(dist, cols, rows, start, exit);
  const maze = { cols, rows, wall, start, exit, solution, seed,
    doors: [], keys: [], embers: [], flasks: [], portals: [], sentryPosts: [], crystals: [] };
  placeExitAndKeys(maze, spec, rng);
  placeExtras(maze, spec, rng);
  maze.par = Math.round(solution.length / 4.2 + spec.keys * 8);
  maze.oilBudget = Math.round(maze.par * 1.6 + 20);
  return maze;
}

export function placeExitAndKeys(maze, spec, rng) {
  const { cols, rows, wall, solution } = maze;
  const blocked = new Set();
  for (let i = 0; i < spec.keys; i++) {
    const frac = spec.keys === 1 ? 0.62 : 0.4 + (0.45 * i) / Math.max(1, spec.keys - 1);
    let idx = Math.floor(solution.length * frac);
    while (idx < solution.length - 2 && blocked.has(key(solution[idx]))) idx++;
    const door = solution[idx];
    maze.doors.push({ x: door.x, y: door.y, open: false, anim: 0 });
    blocked.add(key(door));
  }
  // each key: a dead-end reachable without passing its door (doors before it may be open)
  const used = new Set([key(maze.start), key(maze.exit), ...blocked]);
  for (let i = 0; i < spec.keys; i++) {
    const laterDoors = new Set(maze.doors.slice(i).map(key));
    const dist = bfs(wall, cols, rows, maze.start, laterDoors);
    const deadEnds = deadEndCells(maze).filter(c => dist[c.y * cols + c.x] > 6 && !used.has(key(c)));
    deadEnds.sort((a, b) => dist[b.y * cols + b.x] - dist[a.y * cols + a.x]);
    const pick = deadEnds[Math.floor(rng() * Math.min(4, deadEnds.length))] || solution[Math.floor(solution.length * 0.25)];
    maze.keys.push({ x: pick.x, y: pick.y, taken: false });
    used.add(key(pick));
  }
  maze.usedCells = used;
}

function placeExtras(maze, spec, rng) {
  const { cols, rows, wall, solution } = maze;
  const used = maze.usedCells;
  const onSolution = new Set(solution.map(key));
  const distSol = distanceToSolution(maze);
  // embers: dead ends far from the solution
  const emberSpots = deadEndCells(maze)
    .filter(c => !used.has(key(c)) && distSol[c.y * cols + c.x] >= 3)
    .sort((a, b) => distSol[b.y * cols + b.x] - distSol[a.y * cols + a.x]);
  for (let i = 0; i < 3 && emberSpots.length; i++) {
    const pick = emberSpots.splice(Math.floor(rng() * Math.min(3, emberSpots.length)), 1)[0];
    maze.embers.push({ x: pick.x, y: pick.y, taken: false });
    used.add(key(pick));
  }
  while (maze.embers.length < 3) {
    const c = randomFloor(maze, rng, used);
    if (!c) break;
    maze.embers.push({ x: c.x, y: c.y, taken: false }); used.add(key(c));
  }
  // flasks near 40% / 75% of the solution
  for (let i = 0; i < spec.flasks; i++) {
    const anchor = solution[Math.floor(solution.length * (0.35 + 0.2 * i)) % solution.length];
    const spot = nearbyFloor(maze, anchor, used, rng) || randomFloor(maze, rng, used);
    if (spot) { maze.flasks.push({ x: spot.x, y: spot.y, taken: false }); used.add(key(spot)); }
  }
  // portal pairs: far-apart floor cells
  for (let i = 0; i < spec.portals; i++) {
    const a = randomFloor(maze, rng, used);
    if (!a) break;
    used.add(key(a));
    const dist = bfs(wall, cols, rows, a, null);
    let b = null, bd = -1;
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
      const d = dist[y * cols + x];
      if (d > bd && !used.has(x + ',' + y)) { bd = d; b = { x, y }; }
    }
    if (b) { maze.portals.push({ a, b }); used.add(key(b)); }
  }
  // sentry posts: corridor cells far from start, patrol target far away
  const distStart = bfs(wall, cols, rows, maze.start, null);
  const candidates = [];
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    if (!wall[y * cols + x] && distStart[y * cols + x] > solution.length * 0.35 && !used.has(x + ',' + y)) candidates.push({ x, y });
  }
  shuffle(candidates, rng);
  for (let i = 0; i < spec.sentries && candidates.length; i++) {
    const post = candidates.pop();
    const dist = bfs(wall, cols, rows, post, null);
    let target = post, td = -1;
    for (const c of candidates) {
      const d = dist[c.y * cols + c.x];
      if (d >= 8 && d > td) { td = d; target = c; }
    }
    maze.sentryPosts.push({ post, target });
  }
  // crystal decor cells (layer III resonance + general sparkle)
  for (let i = 0; i < 14; i++) {
    const c = randomFloor(maze, rng, new Set());
    if (c) maze.crystals.push(c);
  }
}

export function validateMaze(maze) {
  const blocked = new Set(maze.doors.map(key));
  const distOpen = bfs(maze.wall, maze.cols, maze.rows, maze.start, null);
  if (distOpen[maze.exit.y * maze.cols + maze.exit.x] < 0) return false;
  if (maze.solution.length < maze.cols) return false;
  for (let i = 0; i < maze.keys.length; i++) {
    const later = new Set(maze.doors.slice(i).map(key));
    const dist = bfs(maze.wall, maze.cols, maze.rows, maze.start, later);
    const k = maze.keys[i];
    if (dist[k.y * maze.cols + k.x] < 0) return false;
  }
  for (const e of maze.embers) if (distOpen[e.y * maze.cols + e.x] < 0) return false;
  void blocked;
  return true;
}

export function bfs(wall, cols, rows, from, blocked) {
  const dist = new Int32Array(cols * rows).fill(-1);
  const queue = [from];
  dist[from.y * cols + from.x] = 0;
  for (let head = 0; head < queue.length; head++) {
    const c = queue[head];
    for (const [dx, dy] of DIRS) {
      const nx = c.x + dx, ny = c.y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (dist[ny * cols + nx] >= 0 || wall[ny * cols + nx]) continue;
      if (blocked && blocked.has(nx + ',' + ny)) continue;
      dist[ny * cols + nx] = dist[c.y * cols + c.x] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

export function findPath(maze, from, to, blocked) {
  const { cols, rows, wall } = maze;
  const dist = bfs(wall, cols, rows, to, blocked);
  if (dist[from.y * cols + from.x] < 0) return null;
  return pathTo(dist, cols, rows, to, from).reverse();
}

function pathTo(dist, cols, rows, from, to) {
  const path = [{ x: to.x, y: to.y }];
  let cur = to;
  while (!(cur.x === from.x && cur.y === from.y)) {
    const d = dist[cur.y * cols + cur.x];
    let moved = false;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (dist[ny * cols + nx] === d - 1) { cur = { x: nx, y: ny }; path.push(cur); moved = true; break; }
    }
    if (!moved) break;
  }
  return path.reverse();
}

function deadEndCells(maze) {
  const { cols, rows, wall } = maze;
  const out = [];
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    if (wall[y * cols + x]) continue;
    let open = 0;
    for (const [dx, dy] of DIRS) if (!wall[(y + dy) * cols + x + dx]) open++;
    if (open === 1) out.push({ x, y });
  }
  return out;
}

function distanceToSolution(maze) {
  const { cols, rows, wall, solution } = maze;
  const dist = new Int32Array(cols * rows).fill(-1);
  const queue = [];
  for (const c of solution) { dist[c.y * cols + c.x] = 0; queue.push(c); }
  for (let head = 0; head < queue.length; head++) {
    const c = queue[head];
    for (const [dx, dy] of DIRS) {
      const nx = c.x + dx, ny = c.y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (dist[ny * cols + nx] >= 0 || wall[ny * cols + nx]) continue;
      dist[ny * cols + nx] = dist[c.y * cols + c.x] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

function randomFloor(maze, rng, used) {
  for (let tries = 0; tries < 200; tries++) {
    const x = 1 + Math.floor(rng() * (maze.cols - 2));
    const y = 1 + Math.floor(rng() * (maze.rows - 2));
    if (!maze.wall[y * maze.cols + x] && !used.has(x + ',' + y)) return { x, y };
  }
  return null;
}

function nearbyFloor(maze, anchor, used, rng) {
  const options = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const x = anchor.x + dx, y = anchor.y + dy;
    if (x < 1 || y < 1 || x >= maze.cols - 1 || y >= maze.rows - 1) continue;
    if (!maze.wall[y * maze.cols + x] && !used.has(x + ',' + y)) options.push({ x, y });
  }
  return options.length ? options[Math.floor(rng() * options.length)] : null;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

export function cellKey(x, y) { return x + ',' + y; }
function key(c) { return c.x + ',' + c.y; }
