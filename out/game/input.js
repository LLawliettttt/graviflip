// Keyboard and mouse: keys held for walking and jumping, the pointer for aiming, the two mouse
// buttons for mining and building, keys 1-6 and the wheel for the hotbar, and one-shot presses
// (start, flip, pause, restart, mute) queued as bit flags the loop takes once.

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;
export const ACTION_FLIP = 8;
export const ACTION_PAUSE = 16;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, left: false, right: false };
  let actions = 0;
  let slot = -1;
  let wheel = 0;
  // Presses shorter than a frame still count: a quick click is queued, not lost between samples.
  let mineClicks = 0;
  let placeClicks = 0;

  function aim(event) {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
      return;
    }
    if (['Space', 'Enter'].includes(event.code)) actions |= ACTION_CONFIRM;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
    if (event.code === 'KeyF') actions |= ACTION_FLIP;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    const digit = /^Digit([1-6])$/.exec(event.code);
    if (digit) slot = Number(digit[1]) - 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.left = false;
    mouse.right = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerdown', (event) => {
    aim(event);
    if (event.button === 0) {
      mouse.left = true;
      mineClicks += 1;
    }
    if (event.button === 2) {
      mouse.right = true;
      placeClicks += 1;
    }
    actions |= ACTION_CONFIRM;
    // Keep the drag on the canvas; a pointer the browser has already forgotten (or an event a script
    // synthesized) cannot be captured, and that is no reason to break the click.
    try {
      canvas.setPointerCapture?.(event.pointerId);
    } catch {
      // Nothing to capture.
    }
  });
  window.addEventListener('pointerup', (event) => {
    if (event.button === 0) mouse.left = false;
    if (event.button === 2) mouse.right = false;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.left = false;
    mouse.right = false;
  });
  canvas.addEventListener(
    'wheel',
    (event) => {
      wheel += Math.sign(event.deltaY);
      event.preventDefault();
    },
    { passive: false },
  );

  return {
    mouse,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    placeHeld() {
      return mouse.right || held.has('KeyE');
    },
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeWheel() {
      const taken = wheel;
      wheel = 0;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeMineClick() {
      const clicked = mineClicks > 0;
      mineClicks = 0;
      return clicked;
    },
    takePlaceClick() {
      const clicked = placeClicks > 0;
      placeClicks = 0;
      return clicked;
    },
  };
}
