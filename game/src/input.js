// input.js — keyboard state for both players, with edge detection and a small
// input buffer so an attack pressed a few frames early still comes out.
// P1: A/D move, W jump, S block, F jab, G heavy, H sweep, T super.
// P2: Arrow keys move/jump/block, "," jab, "." heavy, "/" sweep, "'" super.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', sweep: 'KeyH', super: 'KeyT',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', sweep: 'Slash', super: 'Quote',
};

const held = new Set();
const pressed = new Set();

export function installKeyboard() {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });
}

export function isHeld(code) {
  return held.has(code);
}

export function wasPressed(code) {
  return pressed.has(code);
}

// Call once per frame, after the game has read the presses.
export function endFrame() {
  pressed.clear();
}

// One player's view of the keyboard: direction -1/0/1, jump/block booleans,
// and which attack buttons were pressed this frame.
export function readPlayer(keys) {
  let dir = 0;
  if (held.has(keys.left)) dir -= 1;
  if (held.has(keys.right)) dir += 1;
  return {
    dir,
    jump: pressed.has(keys.jump),
    block: held.has(keys.block),
    jab: pressed.has(keys.jab),
    heavy: pressed.has(keys.heavy),
    sweep: pressed.has(keys.sweep),
    super: pressed.has(keys.super),
  };
}
