// Keyboard + mouse input. The match reads direction / pass / shoot / slide each step;
// menu screens read one-shot actions through takeActions().
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HELP = 4;
export const ACTION_BACK = 8;

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let actions = 0;
  let clickTarget = null;
  let clickPoint = null;

  function key(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }
  function onDown(e) {
    const k = key(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    if (k === 'Enter' || k === ' ') actions |= ACTION_CONFIRM;
    if (k === 'p' || k === 'P' || k === 'Escape') actions |= ACTION_PAUSE;
    if (k === 'h' || k === 'H') actions |= ACTION_HELP;
    if (k === 'Backspace') actions |= ACTION_BACK;
  }
  function onUp(e) {
    keys.delete(key(e));
  }
  function onClick(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1280;
    const y = ((e.clientY - rect.top) / rect.height) * 720;
    clickTarget = { x, y };
    clickPoint = { x, y };
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    canvas.addEventListener('mousedown', onClick);
  }

  function dirFromKeys() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('a')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('d')) x += 1;
    if (keys.has('ArrowUp') || keys.has('w')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x, y };
  }

  return {
    keys, pressed,
    direction() { return dirFromKeys(); },
    sprint() { return keys.has('Shift'); },
    shootHeld() { return keys.has('x') || keys.has('k') || keys.has('X') || keys.has('K'); },
    consumePass() {
      if (pressed.has(' ') || pressed.has('z') || pressed.has('Z')) {
        pressed.delete(' '); pressed.delete('z'); pressed.delete('Z');
        return true;
      }
      return false;
    },
    consumeSlide() {
      if (pressed.has('c') || pressed.has('C')) { pressed.delete('c'); pressed.delete('C'); return true; }
      return false;
    },
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    takeClick() {
      const c = clickPoint;
      clickPoint = null;
      return c;
    },
    get clickTarget() { return clickTarget; },
    set clickTarget(v) { clickTarget = v; },
    clearPressed() { pressed.clear(); },
  };
}
