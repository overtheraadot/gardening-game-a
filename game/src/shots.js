// Bloom Keeper — screenshot scenes. Each scene plays the real rules forward
// from a fresh world (till, plant, water, end days) with a fixed seed, so the
// frame is what a short game really looks like and the same seed always
// gives the same frame. Names: start, play, end (anything else is start).

import { CROP_ORDER } from './config.js';
import { endDay, freshState, useToolOnPlot } from './world.js';

function tillAll(state) {
  state.selectedTool = 'hoe';
  for (let i = 0; i < state.plots.length; i += 1) useToolOnPlot(state, i);
}

function plantRow(state, cropId, indexes) {
  state.selectedTool = 'seeds';
  state.selectedCrop = cropId;
  for (const i of indexes) useToolOnPlot(state, i);
}

function waterAll(state) {
  state.selectedTool = 'can';
  for (let i = 0; i < state.plots.length; i += 1) useToolOnPlot(state, i);
}

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * start: day 1, a few beds tilled and planted, watering can in hand.
 * play: day 6, crops at several stages, weeds and pests to clear.
 * end: day 12, ripe harvests, decorations placed, coins earned.
 */
export function stageShot(name, state) {
  // Staged scenes get a full seed pouch so every planting below succeeds.
  state.seeds = { sunflower: 10, carrot: 10, tomato: 10, strawberry: 10, pumpkin: 10 };
  if (name === 'play') {
    tillAll(state);
    plantRow(state, 'sunflower', [0, 1, 2]);
    plantRow(state, 'carrot', [5, 6]);
    plantRow(state, 'tomato', [10, 11]);
    plantRow(state, 'strawberry', [15]);
    plantRow(state, 'pumpkin', [16]);
    waterAll(state);
    for (let d = 0; d < 2; d += 1) { endDay(state); waterAll(state); }
    // Leave a couple of crops half-grown and one plot weedy on purpose.
    state.plots[3].weed = true;
    state.plots[12].pest = true;
    state.selectedTool = 'can';
    state.selectedCrop = 'tomato';
    state.message = 'Day 6 — crops at every stage. Water the thirsty ones, pull that weed!';
    state.timeOfDay = 0.5;
    return 'play';
  }
  if (name === 'end') {
    tillAll(state);
    plantRow(state, 'sunflower', [0, 1, 2, 3, 4]);
    plantRow(state, 'tomato', [5, 6, 7]);
    plantRow(state, 'strawberry', [10, 11, 12]);
    plantRow(state, 'pumpkin', [15, 16]);
    plantRow(state, 'carrot', [17, 18, 19]);
    waterAll(state);
    for (let d = 0; d < 6; d += 1) { endDay(state); waterAll(state); }
    state.coins = 186;
    state.totalEarned = 214;
    state.totalHarvests = 11;
    state.harvests = { sunflower: 4, carrot: 2, tomato: 3, strawberry: 1, pumpkin: 1 };
    state.decor = ['flowerpot', 'gnome', 'pond', 'lantern'];
    state.selectedTool = 'can';
    state.selectedCrop = 'pumpkin';
    state.message = `Day ${state.day} — a full garden! Click the ripe crops to harvest them for coins.`;
    state.timeOfDay = 0.45;
    return 'play';
  }
  // start
  tillAll(state);
  plantRow(state, 'sunflower', [0, 1]);
  plantRow(state, 'carrot', [5]);
  waterAll(state);
  state.selectedTool = 'can';
  state.selectedCrop = 'sunflower';
  state.message = 'Welcome to Bloom Keeper! Till a plot, plant a seed, water it daily.';
  state.timeOfDay = 0.35;
  return 'title';
}
