// crops.js — every crop Emberbrook Garden grows: its cost, schedule, season and look.
// One clear job: crop definitions and season rules. No other file defines crops.

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 10;
export const SEASON_COLORS = ['#7ec850', '#f2b134', '#d97b29', '#7fb3d5'];
export const SEASON_ICONS = ['bloom', 'sun', 'leaf', 'snow'];

// growDays: days of watered growth from seed to ready. price: seed cost in coins.
// sell: coins per harvested unit. favourite: season with double growth and +1 yield.
// hardy: still grows in Winter. leaf: leaf colour, fruit: fruit colour, shape: how the ripe crop looks.
export const CROPS = [
  { id: 'radish',     name: 'Radish',     growDays: 2, price: 3,  sell: 8,  favourite: 'Spring', hardy: true,  leaf: '#4da34d', fruit: '#d94f5c', shape: 'bulb' },
  { id: 'lettuce',    name: 'Lettuce',    growDays: 3, price: 4,  sell: 10, favourite: 'Spring', hardy: false, leaf: '#8fce62', fruit: '#a8d97a', shape: 'ruffles' },
  { id: 'pea',        name: 'Pea Vine',   growDays: 4, price: 6,  sell: 15, favourite: 'Spring', hardy: false, leaf: '#5da85d', fruit: '#7ec850', shape: 'pods' },
  { id: 'carrot',     name: 'Carrot',     growDays: 4, price: 5,  sell: 14, favourite: 'Autumn', hardy: true,  leaf: '#3f8f3f', fruit: '#e8862e', shape: 'root' },
  { id: 'strawberry', name: 'Strawberry', growDays: 6, price: 12, sell: 30, favourite: 'Spring', hardy: false, leaf: '#3f8f3f', fruit: '#e63946', shape: 'berries' },
  { id: 'tomato',     name: 'Tomato',     growDays: 5, price: 8,  sell: 22, favourite: 'Summer', hardy: false, leaf: '#4da34d', fruit: '#e63946', shape: 'rounds' },
  { id: 'bean',       name: 'Bean',       growDays: 5, price: 7,  sell: 19, favourite: 'Summer', hardy: false, leaf: '#5da85d', fruit: '#9dbb3a', shape: 'pods' },
  { id: 'corn',       name: 'Corn',       growDays: 6, price: 9,  sell: 26, favourite: 'Summer', hardy: false, leaf: '#6faf4a', fruit: '#f2c531', shape: 'stalk' },
  { id: 'sunflower',  name: 'Sunflower',  growDays: 6, price: 7,  sell: 20, favourite: 'Summer', hardy: false, leaf: '#4da34d', fruit: '#f2b134', shape: 'flower' },
  { id: 'melon',      name: 'Melon',      growDays: 8, price: 14, sell: 40, favourite: 'Summer', hardy: false, leaf: '#4da34d', fruit: '#5da85d', shape: 'melon' },
  { id: 'pumpkin',    name: 'Pumpkin',    growDays: 7, price: 10, sell: 32, favourite: 'Autumn', hardy: false, leaf: '#4da34d', fruit: '#e8862e', shape: 'pumpkin' },
  { id: 'cabbage',    name: 'Cabbage',    growDays: 6, price: 8,  sell: 24, favourite: 'Autumn', hardy: true,  leaf: '#7ec850', fruit: '#a8d97a', shape: 'head' },
];

export const CROP_COUNT = CROPS.length;

export function cropById(id) {
  for (const c of CROPS) if (c.id === id) return c;
  return null;
}

export function seasonOfDay(day) {
  return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

// Growth points a watered crop earns in one day: 2 in its favourite season, 0 in Winter
// unless hardy, 1 otherwise. This is the real plant-now-vs-season choice.
export function growthPerDay(crop, season) {
  if (season === 'Winter' && !crop.hardy) return 0;
  if (season === crop.favourite) return 2;
  return 1;
}

// Yield of one harvest: 1, +1 in the favourite season, +1 with compost.
export function harvestYield(crop, season, composted) {
  let n = 1;
  if (season === crop.favourite) n += 1;
  if (composted) n += 1;
  return n;
}

// Stage 0..4 from progress: seed, sprout, growing, flowering, ready.
export function stageOf(crop, progress) {
  if (progress >= crop.growDays) return 4;
  const f = progress / crop.growDays;
  if (f < 0.2) return 0;
  if (f < 0.45) return 1;
  if (f < 0.7) return 2;
  return 3;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Flowering', 'Ready!'];
