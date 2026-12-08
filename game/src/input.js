// Keyboard and mouse state, sampled by the main loop each frame.
export const keys = new Set();
export const mouse = { x: 900, y: 400, down: false, rightDown: false };
export const pressed = new Set(); // one-frame edge triggers, cleared by main

export function installInput(canvas) {
  const rect = () => canvas.getBoundingClientRect();
  const toGame = e => {
    const r = rect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  };
  canvas.addEventListener('mousemove', toGame);
  canvas.addEventListener('mousedown', e => {
    toGame(e);
    if (e.button === 0) { mouse.down = true; pressed.add('click'); }
    if (e.button === 2) { mouse.rightDown = true; pressed.add('rclick'); }
  });
  window.addEventListener('mouseup', e => {
    if (e.button === 0) mouse.down = false;
    if (e.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
  });
  window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
}
