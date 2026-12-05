// input.js — keyboard thrust plus mouse selection. One object carries the
// whole input state so the loop never reads the DOM mid-frame.
export function makeInput() {
  const keys = new Set();
  const input = {
    up: false, down: false, left: false, right: false,
    click: null, // { x, y } in canvas pixels, consumed by the loop
    pressed: new Set(), // keys pressed since last frame, consumed by the loop
    attach(canvas) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        if (!e.repeat) input.pressed.add(e.key.toLowerCase());
        keys.add(e.key.toLowerCase());
        sync();
      });
      window.addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); sync(); });
      canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        input.click = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      });
      function sync() {
        input.up = keys.has('w') || keys.has('arrowup');
        input.down = keys.has('s') || keys.has('arrowdown');
        input.left = keys.has('a') || keys.has('arrowleft');
        input.right = keys.has('d') || keys.has('arrowright');
      }
    },
    consumeClick() { const c = input.click; input.click = null; return c; },
    consumePressed() { const p = input.pressed; input.pressed = new Set(); return p; },
  };
  return input;
}
