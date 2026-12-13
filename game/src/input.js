export function createInput(canvas) {
  const clicks = [];
  const actions = [];
  let hoverPos = null;
  const pressed = new Set();

  function scaleEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = 1280 / rect.width;
    const sy = 480 / rect.height;
    return {
      x: (e.clientX - rect.left) * sx,
      y: (e.clientY - rect.top) * sy
    };
  }

  function queueAction(name) {
    actions.push(name);
  }

  function keyToAction(code) {
    switch (code) {
      case 'ArrowUp': case 'KeyW': return 'up';
      case 'ArrowDown': case 'KeyS': return 'down';
      case 'ArrowLeft': case 'KeyA': return 'left';
      case 'ArrowRight': case 'KeyD': return 'right';
      case 'Enter': case 'Space': return 'confirm';
      case 'KeyE': return 'end';
      case 'KeyQ': return 'ability';
      case 'Escape': return 'cancel';
      case 'Tab': return 'cycle'; // cycle to the next enemy
      case 'KeyM': return 'mute';
      case 'KeyR': return 'restart';
      case 'KeyC': return 'campaign';
      case 'Digit1': return 'map1';
      case 'Digit2': return 'map2';
      case 'Digit3': return 'map3';
    }
    return null;
  }

  window.addEventListener('keydown', e => {
    const code = e.code;
    if (pressed.has(code)) return;
    pressed.add(code);
    const action = keyToAction(code);
    if (action) {
      e.preventDefault();
      queueAction(action);
    }
    if (code === 'Space' || code.startsWith('Arrow') || code === 'Tab') {
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', e => {
    pressed.delete(e.code);
  });

  canvas.addEventListener('mousemove', e => {
    hoverPos = scaleEvent(e);
  });

  canvas.addEventListener('mouseleave', () => {
    hoverPos = null;
  });

  canvas.addEventListener('click', e => {
    clicks.push(scaleEvent(e));
  });

  canvas.addEventListener('contextmenu', e => e.preventDefault());

  return {
    takeClicks() {
      const out = clicks;
      clicks.length = 0;
      return out;
    },
    takeAction(name) {
      const idx = actions.indexOf(name);
      if (idx >= 0) {
        actions.splice(idx, 1);
        return true;
      }
      return false;
    },
    hover() {
      return hoverPos;
    }
  };
}
