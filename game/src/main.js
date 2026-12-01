// Bloom Keeper — bootstrap: canvas setup, game loop, input wiring, the
// deterministic ?shot= start|play|end scenes (?seed= picks the RNG seed),
// and a small testing hook (window.__bloom) the maker uses to play-test.

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { freshState } from './world.js';
import { render } from './render.js';
import { handleClick, handleKey } from './input.js';
import { stageShot } from './shots.js';
import { playSfx } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 1;
const shot = params.get('shot');

const state = freshState(seed);
const ui = { mouse: { x: 0, y: 0, inside: false }, toolRects: [], seedRects: [], shopRects: [], decorRects: [], plotRects: [] };

if (shot) stageShot(shot, state);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function toCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const pos = toCanvasCoords(event);
  ui.mouse.x = pos.x;
  ui.mouse.y = pos.y;
  ui.mouse.inside = true;
});
canvas.addEventListener('mouseleave', () => { ui.mouse.inside = false; });
canvas.addEventListener('click', (event) => {
  const pos = toCanvasCoords(event);
  handleClick(state, ui, pos.x, pos.y, playSfx);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key === 'Enter') event.preventDefault();
  handleKey(state, event.key, playSfx);
});

// A gentle in-day clock: time of day drifts so the lighting shifts, and the
// crops sway. Nothing gameplay-relevant depends on wall-clock time.
let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  state.timeOfDay = Math.min(0.95, state.timeOfDay + dt / 120000);
  render(ctx, state, ui, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Testing hook: the maker drives the game in a headless browser through this.
window.__bloom = {
  state,
  ui,
  click(x, y) { return handleClick(state, ui, x, y, () => {}); },
  key(k) { return handleKey(state, k, () => {}); },
  shot(name) { return stageShot(name, state); },
};
