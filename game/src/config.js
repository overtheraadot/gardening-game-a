// Bloom Keeper — configuration: crops, seasons, shop, decorations, goals.
// All values are the game's own design; nothing here copies another game.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 10;
export const SEASON_COLORS = {
  Spring: '#8fd694',
  Summer: '#ffd23f',
  Autumn: '#ff9f43',
  Winter: '#a8d8ea',
};

/** Crop catalogue. days = days to mature when watered daily; off-season adds a day. */
export const CROPS = {
  sunflower: {
    id: 'sunflower', name: 'Sunflower', emoji: '🌻', seedCost: 3, sellPrice: 14,
    days: 2, season: 'Summer', color: '#ffcf3f', desc: 'Fast and sunny. Loves Summer.',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', emoji: '🥕', seedCost: 2, sellPrice: 10,
    days: 2, season: 'Spring', color: '#ff8c42', desc: 'Quick roots. Best in Spring.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', emoji: '🍅', seedCost: 5, sellPrice: 20,
    days: 3, season: 'Summer', color: '#e63946', desc: 'Juicy and slow. Loves Summer.',
  },
  strawberry: {
    id: 'strawberry', name: 'Strawberry', emoji: '🍓', seedCost: 6, sellPrice: 24,
    days: 3, season: 'Spring', color: '#ef476f', desc: 'Sweet berries. Best in Spring.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', emoji: '🎃', seedCost: 10, sellPrice: 38,
    days: 4, season: 'Autumn', color: '#f4842b', desc: 'Big and patient. Loves Autumn.',
  },
};
export const CROP_ORDER = ['sunflower', 'carrot', 'tomato', 'strawberry', 'pumpkin'];

export const FERTILIZER_COST = 4;
export const WEED_CLEAR_BONUS = 1;
export const PEST_CLEAR_BONUS = 2;

export const DECORATIONS = {
  flowerpot: { id: 'flowerpot', name: 'Flower Pot', emoji: '🪴', cost: 15, beauty: 1, desc: '+1 beauty' },
  gnome: { id: 'gnome', name: 'Garden Gnome', emoji: '🧙', cost: 30, beauty: 2, desc: '+2 beauty' },
  pond: { id: 'pond', name: 'Koi Pond', emoji: '🐟', cost: 50, beauty: 3, desc: '+3 beauty' },
  lantern: { id: 'lantern', name: 'Paper Lantern', emoji: '🏮', cost: 25, beauty: 2, desc: '+2 beauty' },
};
export const DECOR_ORDER = ['flowerpot', 'gnome', 'pond', 'lantern'];
export const DECOR_SLOTS = 4;

export const GOALS = [
  { id: 'harvest5', text: 'Harvest 5 crops', check: (s) => s.totalHarvests >= 5, reward: 15 },
  { id: 'coins100', text: 'Hold 100 coins', check: (s) => s.coins >= 100, reward: 20 },
  { id: 'beauty3', text: 'Reach 3★ beauty', check: (s) => beautyStars(s) >= 3, reward: 25 },
  { id: 'harvest15', text: 'Harvest 15 crops', check: (s) => s.totalHarvests >= 15, reward: 30 },
  { id: 'coins250', text: 'Hold 250 coins', check: (s) => s.coins >= 250, reward: 40 },
];

export function beautyStars(state) {
  const beauty = state.decor.reduce((sum, d) => sum + (d ? DECORATIONS[d].beauty : 0), 0);
  return Math.min(5, beauty);
}

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % 4];
}

export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

/** Coins a harvest pays: base price, +2 in its season, +1 per beauty star,
 * +2 when the crop was watered every day until ripe (well-tended bonus). */
export function harvestValue(state, cropId, streak = 0) {
  const crop = CROPS[cropId];
  let value = crop.sellPrice;
  if (crop.season === seasonOf(state.day)) value += 2;
  value += beautyStars(state);
  if (streak >= daysToMature(state, cropId)) value += 2;
  return value;
}

/** Days a crop needs in the current season (off-season crops take a day longer). */
export function daysToMature(state, cropId) {
  const crop = CROPS[cropId];
  return crop.days + (crop.season === seasonOf(state.day) ? 0 : 1);
}
