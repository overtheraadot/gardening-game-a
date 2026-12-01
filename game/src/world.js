// Bloom Keeper — the garden's rules: plots, crops, water, weeds, pests,
// seasons, shop, decorations, goals and scoring. Pure logic, no drawing.

import {
  CROPS, CROP_ORDER, DECORATIONS, DECOR_SLOTS, FERTILIZER_COST,
  GOALS, SEASONS, SEASON_DAYS, beautyStars, daysToMature,
  dayInSeason, harvestValue, seasonOf,
} from './config.js';
import { mulberry32, pick } from './random.js';

export const COLS = 5;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;

export const TOOLS = {
  can: { id: 'can', name: 'Watering Can', icon: '💧', key: '1' },
  hoe: { id: 'hoe', name: 'Hoe', icon: '⛏️', key: '2' },
  seeds: { id: 'seeds', name: 'Seeds', icon: '🌱', key: '3' },
  fertilizer: { id: 'fertilizer', name: 'Fertilizer', icon: '✨', key: '4' },
  hand: { id: 'hand', name: 'Weeding Hand', icon: '🧤', key: '5' },
};

export function freshState(seed) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({ tilled: false, crop: null, growth: 0, watered: false, weed: false, pest: false, streak: 0 });
  }
  const state = {
    seed,
    day: 1,
    coins: 30,
    seeds: { sunflower: 3, carrot: 3, tomato: 1, strawberry: 1, pumpkin: 0 },
    harvests: { sunflower: 0, carrot: 0, tomato: 0, strawberry: 0, pumpkin: 0 },
    fertilizer: 2,
    decor: Array(DECOR_SLOTS).fill(null),
    plots,
    selectedTool: 'can',
    selectedCrop: 'sunflower',
    totalHarvests: 0,
    totalEarned: 0,
    weedsCleared: 0,
    pestsCleared: 0,
    goalsDone: [],
    message: 'Welcome to Bloom Keeper! Till a plot, plant a seed, water it daily.',
    log: [],
    timeOfDay: 0.35,
    weather: 'sunny',
    over: false,
  };
  return state;
}

export function season(state) {
  return seasonOf(state.day);
}

export function gardenScore(state) {
  return state.totalEarned + beautyStars(state) * 50 + state.totalHarvests * 10;
}

function say(state, text) {
  state.message = text;
  state.log.unshift(`Day ${state.day}: ${text}`);
  if (state.log.length > 5) state.log.length = 5;
}

function plotAt(state, index) {
  return state.plots[index];
}

/** What the cursor does to a plot with the current tool. Returns true when it acted. */
export function useToolOnPlot(state, index, rand) {
  const plot = plotAt(state, index);
  const tool = state.selectedTool;
  if (tool === 'hoe') {
    if (plot.crop) { say(state, 'A crop is growing here — harvest it first.'); return false; }
    if (plot.tilled) { say(state, 'This bed is already tilled.'); return false; }
    plot.tilled = true;
    say(state, 'Tilled a fresh bed. Now plant a seed!');
    return true;
  }
  if (tool === 'seeds') {
    const cropId = state.selectedCrop;
    const crop = CROPS[cropId];
    if (!plot.tilled) { say(state, 'Till the soil with the hoe first.'); return false; }
    if (plot.crop) { say(state, 'Something already grows here.'); return false; }
    if (state.seeds[cropId] <= 0) { say(state, `No ${crop.name} seeds left — buy more in the shop.`); return false; }
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.growth = 0;
    plot.watered = false;
    say(state, `Planted ${crop.name} ${crop.emoji} — water it and watch it grow.`);
    return true;
  }
  if (tool === 'can') {
    if (!plot.crop) { say(state, 'Nothing to water here. Plant a seed first.'); return false; }
    if (plot.watered) { say(state, 'Already watered today.'); return false; }
    plot.watered = true;
    say(state, 'Splish! Watered. Crops grow faster when watered.');
    return true;
  }
  if (tool === 'fertilizer') {
    if (!plot.crop) { say(state, 'Fertilizer only helps a growing crop.'); return false; }
    if (state.fertilizer <= 0) { say(state, 'Out of fertilizer — buy more in the shop.'); return false; }
    state.fertilizer -= 1;
    plot.growth = Math.min(1, plot.growth + 0.5);
    say(state, 'Fertilizer sparkles! The crop jumped ahead.');
    return true;
  }
  if (tool === 'hand') {
    if (plot.weed) {
      plot.weed = false;
      state.weedsCleared += 1;
      state.coins += 1;
      say(state, 'Weed pulled! +1 coin for a tidy garden.');
      return true;
    }
    if (plot.pest) {
      plot.pest = false;
      state.pestsCleared += 1;
      state.coins += 2;
      say(state, 'Pest shooed away! +2 coins.');
      return true;
    }
    say(state, 'Nothing to clear here.');
    return false;
  }
  return false;
}

/** Harvest a mature crop. Returns the coins earned, or 0. */
export function harvestPlot(state, index) {
  const plot = plotAt(state, index);
  if (!plot.crop) return 0;
  const crop = CROPS[plot.crop];
  if (plot.growth < 1) {
    say(state, `${crop.name} is not ripe yet — ${Math.round(plot.growth * 100)}% grown.`);
    return 0;
  }
  const value = harvestValue(state, plot.crop, plot.streak);
  state.coins += value;
  state.totalEarned += value;
  state.totalHarvests += 1;
  state.harvests[plot.crop] += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  plot.streak = 0;
  plot.tilled = true;
  say(state, `Harvested ${crop.name} ${crop.emoji} for ${value} coins!${value > crop.sellPrice ? ' (season + beauty + well-tended bonus)' : ''}`);
  checkGoals(state);
  return value;
}

export function buySeeds(state, cropId, count = 1) {
  const crop = CROPS[cropId];
  const cost = crop.seedCost * count;
  if (state.coins < cost) { say(state, `Need ${cost} coins for ${count}× ${crop.name} seeds.`); return false; }
  state.coins -= cost;
  state.seeds[cropId] += count;
  say(state, `Bought ${count}× ${crop.name} seeds for ${cost} coins.`);
  return true;
}

export function buyFertilizer(state) {
  if (state.coins < FERTILIZER_COST) { say(state, `Fertilizer costs ${FERTILIZER_COST} coins.`); return false; }
  state.coins -= FERTILIZER_COST;
  state.fertilizer += 1;
  say(state, 'Bought fertilizer. Use it on a growing crop.');
  return true;
}

export function buyDecoration(state, decorId, slot) {
  const decor = DECORATIONS[decorId];
  if (state.decor[slot]) { say(state, 'That spot already has a decoration.'); return false; }
  if (state.coins < decor.cost) { say(state, `${decor.name} costs ${decor.cost} coins.`); return false; }
  state.coins -= decor.cost;
  state.decor[slot] = decorId;
  say(state, `Placed a ${decor.name} ${decor.emoji} — your garden is prettier!`);
  checkGoals(state);
  return true;
}

export function checkGoals(state) {
  for (const goal of GOALS) {
    if (!state.goalsDone.includes(goal.id) && goal.check(state)) {
      state.goalsDone.push(goal.id);
      state.coins += goal.reward;
      state.totalEarned += goal.reward;
      say(state, `Goal complete: ${goal.text} — bonus ${goal.reward} coins!`);
    }
  }
}

/**
 * End the day: crops grow (faster when watered, slower in Winter and when a
 * weed or pest is on the plot), water dries, weeds and pests may appear,
 * the season rolls over, and the weather is re-drawn from the seeded RNG.
 */
export function endDay(state) {
  const rand = mulberry32(state.seed * 1000 + state.day);
  const prevSeason = season(state);
  state.day += 1;
  state.timeOfDay = 0.3;
  const winter = season(state) === 'Winter';
  for (const plot of state.plots) {
    if (plot.crop) {
      let step = 1 / daysToMature(state, plot.crop);
      if (plot.watered) {
        step *= 1.6;
        plot.streak += 1;
      } else {
        step *= 0.6;
        plot.streak = 0;
      }
      if (winter) step *= 0.5;
      if (plot.weed || plot.pest) step *= 0.5;
      plot.growth = Math.min(1, plot.growth + step);
      plot.watered = false;
    }
    if (!plot.weed && rand() < 0.16) plot.weed = true;
    if (plot.crop && !plot.pest && rand() < 0.12) plot.pest = true;
  }
  const weatherRoll = rand();
  state.weather = weatherRoll < 0.2 ? 'rainy' : weatherRoll < 0.3 ? 'cloudy' : 'sunny';
  if (state.weather === 'rainy') {
    for (const plot of state.plots) if (plot.crop) plot.watered = true;
    say(state, `Day ${state.day} — rain watered every crop for free!`);
  } else if (season(state) !== prevSeason) {
    say(state, `Day ${state.day} — a new season begins: ${season(state)}! ${season(state) === 'Winter' ? 'Crops grow slowly in the cold.' : ''}`);
  } else {
    say(state, `Day ${state.day} — ${season(state)}, day ${dayInSeason(state.day)} of ${SEASON_DAYS}. ${state.weather === 'cloudy' ? 'Cloudy skies.' : 'A sunny morning.'}`);
  }
  return state;
}

/** Crop growth stage 0..3 for drawing: seed, sprout, growing, mature. */
export function growthStage(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 3;
  if (plot.growth >= 0.55) return 2;
  if (plot.growth >= 0.2) return 1;
  return 0;
}

export { CROPS, CROP_ORDER, DECORATIONS, SEASONS, SEASON_DAYS, beautyStars, seasonOf, dayInSeason };
