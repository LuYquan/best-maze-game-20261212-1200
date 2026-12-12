// input.js — keyboard and mouse with input buffering and last-direction priority.
// Direction keys are kept as an ordered stack: the most recently pressed axis wins,
// releasing it falls back to the still-held key, and a 120ms buffer lets a turn
// pressed just before a junction take effect exactly at the junction.

const KEY_DIRS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput() {
  return {
    stack: [],            // [{code, dx, dy, at}] most recent last
    buffered: null,       // {dx, dy, until}
    dashQueued: false,
    mouse: { x: 0, y: 0, down: false },
    pressed: new Set(),   // one-shot action codes consumed by main
  };
}

export function bindKeyboard(input, onFirstInteract) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) {
      event.preventDefault();
    }
    if (onFirstInteract) onFirstInteract();
    if (event.repeat) return;
    const dir = KEY_DIRS[event.code];
    if (dir) {
      input.stack = input.stack.filter((entry) => entry.code !== event.code);
      input.stack.push({ code: event.code, dx: dir[0], dy: dir[1], at: performance.now() });
      input.buffered = { dx: dir[0], dy: dir[1], until: performance.now() + 120 };
      return;
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight' || event.code === 'Space') {
      input.dashQueued = true;
      input.pressed.add('dash');
      return;
    }
    input.pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.stack = input.stack.filter((entry) => entry.code !== event.code);
  });
  window.addEventListener('blur', () => {
    input.stack = [];
    input.pressed.add('blur');
  });
}

// The direction the player wants right now: newest held key, else a fresh buffer.
export function bufferedDirection(input) {
  const top = input.stack[input.stack.length - 1];
  if (top) return { dx: top.dx, dy: top.dy };
  if (input.buffered && performance.now() < input.buffered.until) {
    return { dx: input.buffered.dx, dy: input.buffered.dy };
  }
  return null;
}

export function bindMouse(input, canvas, toLogical, onClick, onFirstInteract) {
  canvas.addEventListener('mousemove', (event) => {
    const point = toLogical(event);
    input.mouse.x = point.x;
    input.mouse.y = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (onFirstInteract) onFirstInteract();
    const point = toLogical(event);
    input.mouse.x = point.x;
    input.mouse.y = point.y;
    input.mouse.down = true;
    if (onClick) onClick(point.x, point.y);
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('touchstart', (event) => {
    if (onFirstInteract) onFirstInteract();
    const touch = event.touches[0];
    const point = toLogical(touch);
    input.mouse.x = point.x;
    input.mouse.y = point.y;
    if (onClick) onClick(point.x, point.y);
    event.preventDefault();
  }, { passive: false });
}

export function consumePress(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}
