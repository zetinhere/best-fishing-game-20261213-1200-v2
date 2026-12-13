// Keyboard + mouse. Held keys feed world.tick; edges (stroke, ping,
// panels) fire callbacks main.js wires to the world.
export function createInput(canvas, hooks) {
  const held = { left: false, right: false, up: false, down: false, reel: false };
  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  };
  window.addEventListener('keydown', (e) => {
    if (e.repeat) { if (keyMap[e.code] || e.code === 'Space') e.preventDefault(); return; }
    if (keyMap[e.code]) { held[keyMap[e.code]] = true; e.preventDefault(); hooks.any(); return; }
    switch (e.code) {
      case 'Space': held.reel = true; hooks.stroke(); e.preventDefault(); break;
      case 'KeyE': case 'KeyP': hooks.ping(); break;
      case 'KeyJ': hooks.cycleJig(); break;
      case 'KeyL': hooks.togglePanel('manifest'); break;
      case 'KeyF': hooks.togglePanel('dex'); break;
      case 'KeyH': hooks.togglePanel('help'); break;
      case 'KeyM': hooks.mute(); break;
      case 'Enter': hooks.confirm(); break;
      case 'Escape': hooks.closePanel(); break;
      case 'Digit1': hooks.buy(0); break;
      case 'Digit2': hooks.buy(1); break;
      case 'Digit3': hooks.buy(2); break;
      case 'Digit4': hooks.buy(3); break;
      case 'Digit5': hooks.buy(4); break;
      default: return;
    }
    hooks.any();
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) held[keyMap[e.code]] = false;
    if (e.code === 'Space') held.reel = false;
  });
  let mouseDownAt = 0;
  canvas.addEventListener('pointerdown', (e) => {
    hooks.any();
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (1280 / r.width), y = (e.clientY - r.top) * (800 / r.height);
    if (hooks.click(x, y)) return;
    mouseDownAt = performance.now();
    held.reel = true; hooks.stroke();
  });
  window.addEventListener('pointerup', () => { held.reel = false; mouseDownAt = 0; });
  return { held, get mouseHeldMs() { return mouseDownAt ? performance.now() - mouseDownAt : 0; } };
}
