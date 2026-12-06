// Keyboard and mouse: thrust keys, brake, scan, survey, and a click-to-course marker.
import { cameraOf } from './render.js';

export function createInput(canvas, game) {
  const keys = new Set();
  const input = { x: 0, y: 0, brake: false, scan: false, survey: false };
  const held = (codes) => codes.some((c) => keys.has(c));

  window.addEventListener('keydown', (event) => {
    keys.add(event.code);
    if (event.code === 'Space') { input.scan = true; event.preventDefault(); }
    if (event.code === 'KeyX') game.course = null;
    if (event.code === 'KeyP') {
      if (game.screen === 'play') game.screen = 'pause';
      else if (game.screen === 'pause') game.screen = 'play';
    }
    if ((event.code === 'Enter' || event.code === 'Space') && game.screen === 'title') game.screen = 'play';
    if (event.code === 'Enter' && (game.screen === 'win' || game.screen === 'stranded')) window.location.reload();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((event.clientY - rect.top) / rect.height) * canvas.height;
    if (game.screen === 'title') { game.screen = 'play'; return; }
    const cam = cameraOf(game, canvas);
    game.course = { x: cam.x + px, y: cam.y + py };
  });

  return function readInput() {
    input.x = (held(['KeyD', 'ArrowRight']) ? 1 : 0) - (held(['KeyA', 'ArrowLeft']) ? 1 : 0);
    input.y = (held(['KeyS', 'ArrowDown']) ? 1 : 0) - (held(['KeyW', 'ArrowUp']) ? 1 : 0);
    input.brake = held(['ShiftLeft', 'ShiftRight']);
    input.survey = held(['KeyE']);
    const scan = input.scan;
    input.scan = false;
    return { ...input, scan };
  };
}
