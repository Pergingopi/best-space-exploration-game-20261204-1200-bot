// Keyboard and mouse, read as edges: the game asks each frame what changed.
// WASD or arrows thrust and turn, Space confirms and scans, P pauses, R restarts,
// M mutes. A mouse press steers the ship toward the cursor; a click also sets a
// navigation target the ship will fly to on its own.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

const TURN_KEYS = new Set(['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD']);
const THRUST_KEYS = new Set(['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS']);

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseDown = false;
  let mouseX = 0;
  let mouseY = 0;
  let clicked = false;
  let clickX = 0;
  let clickY = 0;

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = codeOf(event);
    keys.add(code);
    if (code === 'Space' || code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
    else if (code === 'KeyR') actions |= ACTION_RESTART;
    else if (code === 'KeyM') actions |= ACTION_MUTE;
    if (TURN_KEYS.has(code) || THRUST_KEYS.has(code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(codeOf(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
    mouseDown = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    mouseX = event.clientX;
    mouseY = event.clientY;
    clicked = true;
    clickX = event.clientX;
    clickY = event.clientY;
  });
  canvas.addEventListener('pointermove', (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  /** -1 to turn left, 1 to turn right, from the keys held now. */
  function turn() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  /** Whether a thrust key is held now (up thrusts, down brakes). */
  function thrust() {
    const up = keys.has('ArrowUp') || keys.has('KeyW');
    const down = keys.has('ArrowDown') || keys.has('KeyS');
    if (up && !down) return 1;
    if (down && !up) return -1;
    return 0;
  }

  /** The one-frame actions since the last read, then cleared. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  /** The click since the last read (screen pixels), then cleared. */
  function takeClick() {
    if (!clicked) return null;
    clicked = false;
    return { x: clickX, y: clickY };
  }

  function mouse() {
    return { down: mouseDown, x: mouseX, y: mouseY };
  }

  return { turn, thrust, takeActions, takeClick, mouse };
}
