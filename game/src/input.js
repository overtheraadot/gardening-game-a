// Bloom Keeper — mouse and keyboard input: hit-testing the toolbar, beds,
// shop and decorations, plus keyboard shortcuts.

import { CROPS, DECORATIONS, DECOR_ORDER } from './config.js';
import {
  TOOLS, buyDecoration, buyFertilizer, buySeeds, endDay, harvestPlot, useToolOnPlot,
} from './world.js';

function inside(rect, x, y) {
  return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Handle a click at canvas coordinates (x, y). Returns the action taken. */
export function handleClick(state, ui, x, y, sfx) {
  // End Day button.
  if (inside(ui.endDayRect, x, y)) {
    endDay(state);
    sfx('day');
    return 'end-day';
  }
  // Fertilizer shop button.
  if (inside(ui.fertilizerRect, x, y)) {
    if (buyFertilizer(state)) sfx('buy');
    return 'buy-fertilizer';
  }
  // Tool buttons.
  for (const rect of ui.toolRects || []) {
    if (inside(rect, x, y)) {
      state.selectedTool = rect.tool;
      sfx('click');
      return `tool-${rect.tool}`;
    }
  }
  // Seed picker.
  for (const rect of ui.seedRects || []) {
    if (inside(rect, x, y)) {
      state.selectedCrop = rect.crop;
      state.selectedTool = 'seeds';
      sfx('click');
      return `seed-${rect.crop}`;
    }
  }
  // Shop buy buttons.
  for (const rect of ui.shopRects || []) {
    if (inside(rect, x, y)) {
      if (buySeeds(state, rect.crop, 1)) sfx('buy');
      return `shop-${rect.crop}`;
    }
  }
  // Decoration buttons: buy into the first free slot.
  for (const rect of ui.decorRects || []) {
    if (inside(rect, x, y)) {
      const slot = state.decor.findIndex((d) => d === null);
      if (slot === -1) { state.message = 'All decoration spots are full.'; return 'decor-full'; }
      if (buyDecoration(state, rect.decor, slot)) sfx('buy');
      return `decor-${rect.decor}`;
    }
  }
  // Garden plots: harvest a ripe crop, else use the selected tool.
  for (const rect of ui.plotRects || []) {
    if (inside(rect, x, y)) {
      const plot = state.plots[rect.index];
      if (plot.crop && plot.growth >= 1) {
        if (harvestPlot(state, rect.index) > 0) sfx('harvest');
        return 'harvest';
      }
      if (useToolOnPlot(state, rect.index)) {
        sfx(state.selectedTool === 'can' ? 'water' : state.selectedTool === 'seeds' ? 'plant' : 'click');
      }
      return 'plot';
    }
  }
  return 'none';
}

/** Keyboard shortcuts: 1-5 tools, Q/W/E/R/T seeds, Space ends the day. */
export function handleKey(state, key, sfx) {
  const lower = key.toLowerCase();
  for (const tool of Object.values(TOOLS)) {
    if (tool.key === lower) {
      state.selectedTool = tool.id;
      sfx('click');
      return `tool-${tool.id}`;
    }
  }
  const seedKeys = { q: 'sunflower', w: 'carrot', e: 'tomato', r: 'strawberry', t: 'pumpkin' };
  if (seedKeys[lower]) {
    state.selectedCrop = seedKeys[lower];
    state.selectedTool = 'seeds';
    sfx('click');
    return `seed-${seedKeys[lower]}`;
  }
  if (key === ' ' || lower === 'enter') {
    endDay(state);
    sfx('day');
    return 'end-day';
  }
  return 'none';
}
