// Boot and main loop for Starlane Survey.
import { createGame, stepGame } from './game.js';
import { createInput } from './input.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 7;
const game = createGame(seed);
const readInput = createInput(canvas, game);

const shot = params.get('shot');
if (shot) {
  stageShot(shot, game);
  drawGame(ctx, game, canvas);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    stepGame(game, readInput(), dt);
    drawGame(ctx, game, canvas);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
