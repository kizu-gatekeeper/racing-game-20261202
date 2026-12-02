// Keyboard and mouse input. Driving reads as held state (throttle, brake,
// steer, drift); menu actions (confirm, pause) are one-shot bits the main
// loop takes once. Touch buttons are drawn by the renderer on small
// screens and feed the same held state through setTouch.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEYS = {
  ArrowUp: 'throttle',
  KeyW: 'throttle',
  ArrowDown: 'brake',
  KeyS: 'brake',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyA: 'left',
  KeyD: 'right',
  Space: 'drift',
  ShiftLeft: 'drift',
  ShiftRight: 'drift',
};

export function createInput(canvas) {
  const held = { throttle: false, brake: false, left: false, right: false, drift: false };
  const touch = { throttle: false, brake: false, left: false, right: false };
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    const name = KEYS[event.code];
    if (name) {
      held[name] = true;
      event.preventDefault();
    }
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
  });
  window.addEventListener('keyup', (event) => {
    const name = KEYS[event.code];
    if (name) held[name] = false;
  });
  window.addEventListener('blur', () => {
    for (const key of Object.keys(held)) held[key] = false;
  });
  canvas.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The driving state this frame: -1..1 steer, booleans for the pedals. */
    drive() {
      const left = held.left || touch.left;
      const right = held.right || touch.right;
      return {
        steer: (right ? 1 : 0) - (left ? 1 : 0),
        throttle: held.throttle || touch.throttle,
        brake: held.brake || touch.brake,
        drift: held.drift,
      };
    },
    setTouch(name, on) {
      if (name in touch) touch[name] = on;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
