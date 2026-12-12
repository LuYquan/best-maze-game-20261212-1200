// input.js — keyboard buffering with last-direction priority, plus mouse waypoint clicks.
const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function bindKeyboard(game, actions) {
  const held = [];
  game.input = { held, buffered: null, bufferedAt: 0, dashQueued: false };
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) event.preventDefault();
    actions.anyKey(event);
    const dir = KEY_DIRS[event.code];
    if (dir) {
      if (!held.includes(event.code)) held.push(event.code);
      game.input.buffered = dir;
      game.input.bufferedAt = performance.now();
      actions.moveKey();
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight' || event.code === 'Space') {
      game.input.dashQueued = true;
      actions.dashKey();
    }
    if (event.code === 'Tab') actions.toggleMap();
    if (event.code === 'KeyP' || event.code === 'Escape') actions.pauseKey();
    if (event.code === 'KeyM') actions.muteKey();
    if (event.code === 'KeyR') actions.restartKey();
    if (event.code === 'Enter') actions.confirmKey();
  });
  window.addEventListener('keyup', (event) => {
    const idx = held.indexOf(event.code);
    if (idx >= 0) held.splice(idx, 1);
  });
  window.addEventListener('blur', () => { held.length = 0; actions.blur(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) actions.blur(); });
}

export function bufferedDirection(game) {
  const input = game.input;
  if (!input) return null;
  // freshest held key wins (last-direction priority)
  for (let i = input.held.length - 1; i >= 0; i--) {
    const dir = KEY_DIRS[input.held[i]];
    if (dir) return dir;
  }
  // 120ms input buffer: a tap just before a junction still turns
  if (input.buffered && performance.now() - input.bufferedAt < 120) return input.buffered;
  return null;
}

export function bindMouse(canvas, game, actions) {
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 800;
    actions.click(x, y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    game.mouse = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  });
}
