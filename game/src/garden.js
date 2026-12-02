// garden.js — the garden's state: plots, days, seasons, weather, quests and feats.
// One clear job: rules and state changes. It draws nothing and hears nothing.

import { CROPS, SEASONS, SEASON_DAYS, cropById, seasonOfDay, dayInSeason, growthPerDay, harvestYield, stageOf } from './crops.js';

export const PLOT_ROWS = 3;
export const PLOT_COLS = 3;
export const PLOT_COUNT = PLOT_ROWS * PLOT_COLS;
export const START_COINS = 40;
export const COMPOST_COST = 3;
export const MOISTURE_MAX = 100;
export const WATER_AMOUNT = 55;
export const RAIN_AMOUNT = 45;

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rainy' };

export function emptyPlot() {
  return { crop: null, progress: 0, moisture: 55, compost: false, dryDays: 0, justPlanted: false };
}

export function newGardenState() {
  const state = {
    day: 1,
    coins: START_COINS,
    score: 0,
    tool: 'plant',
    selectedSeed: 'radish',
    plots: [],
    seeds: {},
    harvest: {},
    feats: {},
    quests: [],
    questDone: {},
    weather: 'sunny',
    tomorrow: 'sunny',
    particles: [],
    floats: [],
    toasts: [],
    shopOpen: false,
    helpOpen: false,
    calendarOpen: false,
    summary: null,
    muted: false,
    mouse: { x: 640, y: 360, inside: false },
    totalHarvested: 0,
    totalEarned: 0,
    totalPlanted: 0,
    totalWatered: 0,
    cropsGrown: {},
    seasonHarvests: {},
    bestDayEarned: 0,
    dayEarned: 0,
    startedAt: Date.now(),
  };
  for (let i = 0; i < PLOT_COUNT; i++) state.plots.push(emptyPlot());
  for (const c of CROPS) {
    state.seeds[c.id] = 0;
    state.harvest[c.id] = 0;
  }
  state.seeds.radish = 3;
  state.seeds.lettuce = 2;
  state.seeds.carrot = 2;
  state.weather = rollWeather();
  state.tomorrow = rollWeather();
  state.quests = makeDailyQuests(state.day);
  return state;
}

export function rollWeather() {
  const r = Math.random();
  if (r < 0.25) return 'rainy';
  if (r < 0.45) return 'cloudy';
  return 'sunny';
}

export function seasonName(state) {
  return seasonOfDay(state.day);
}

export function seasonDay(state) {
  return dayInSeason(state.day);
}

export function moistureLoss(weather) {
  if (weather === 'rainy') return 0;
  if (weather === 'cloudy') return 12;
  return 26;
}

export function plantSeed(state, plotIndex, cropId) {
  const plot = state.plots[plotIndex];
  const crop = cropById(cropId);
  if (!plot || !crop || plot.crop) return false;
  if ((state.seeds[cropId] || 0) <= 0) return false;
  state.seeds[cropId]--;
  plot.crop = cropId;
  plot.progress = 0;
  plot.compost = false;
  plot.dryDays = 0;
  plot.justPlanted = true;
  state.totalPlanted++;
  state.cropsGrown[cropId] = true;
  checkFeat(state, 'firstSeed');
  if (state.totalPlanted >= 25) checkFeat(state, 'greenThumb');
  pushToast(state, 'Planted ' + crop.name + ' — water it!');
  return true;
}

export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return false;
  const before = plot.moisture;
  plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + WATER_AMOUNT);
  plot.dryDays = 0;
  state.totalWatered++;
  if (state.totalWatered >= 50) checkFeat(state, 'rainmaker');
  spawnWaterParticles(state, plotIndex);
  return plot.moisture > before;
}

export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.crop) return 0;
  const crop = cropById(plot.crop);
  if (stageOf(crop, plot.progress) < 4) return 0;
  const season = seasonName(state);
  const n = harvestYield(crop, season, plot.compost);
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + n;
  state.totalHarvested += n;
  const seasonKey = season + ':' + crop.id;
  state.seasonHarvests[seasonKey] = (state.seasonHarvests[seasonKey] || 0) + n;
  plot.crop = null;
  plot.progress = 0;
  plot.compost = false;
  plot.moisture = 45;
  spawnHarvestSparkles(state, plotIndex);
  pushFloat(state, plotIndex, '+' + n + ' ' + crop.name);
  checkFeat(state, 'firstHarvest');
  if (state.totalHarvested >= 10) checkFeat(state, 'basketFull');
  if (state.totalHarvested >= 30) checkFeat(state, 'harvestFestival');
  const grown = Object.keys(state.cropsGrown).length;
  if (grown >= CROPS.length) checkFeat(state, 'masterGardener');
  if (season === crop.favourite) checkFeat(state, 'seasonStar');
  return n;
}

export function compostPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.crop || plot.compost) return false;
  if (state.coins < COMPOST_COST) return false;
  state.coins -= COMPOST_COST;
  plot.compost = true;
  pushToast(state, 'Compost added — +1 yield at harvest');
  checkFeat(state, 'compostKing');
  return true;
}

export function clearPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.crop) return false;
  plot.crop = null;
  plot.progress = 0;
  plot.compost = false;
  return true;
}

export function buySeed(state, cropId, n) {
  const crop = cropById(cropId);
  if (!crop) return false;
  const cost = crop.price * n;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + n;
  pushToast(state, 'Bought ' + n + 'x ' + crop.name + ' seed' + (n > 1 ? 's' : ''));
  return true;
}

export function sellAllHarvest(state) {
  let earned = 0;
  let count = 0;
  for (const c of CROPS) {
    const n = state.harvest[c.id] || 0;
    if (n > 0) {
      earned += n * c.sell;
      count += n;
      state.harvest[c.id] = 0;
    }
  }
  if (earned > 0) {
    state.coins += earned;
    state.score += earned;
    state.totalEarned += earned;
    state.dayEarned += earned;
    pushToast(state, 'Sold ' + count + ' crops for ' + earned + ' coins!');
    if (state.totalEarned >= 100) checkFeat(state, 'marketStall');
    if (state.totalEarned >= 300) checkFeat(state, 'richHarvest');
  }
  return earned;
}

// --- day cycle ---------------------------------------------------------------

export function advanceDay(state) {
  const season = seasonName(state);
  const weather = state.weather;
  let grew = 0;
  let ready = 0;
  let thirsty = 0;
  for (const plot of state.plots) {
    if (weather === 'rainy') plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + RAIN_AMOUNT);
    plot.moisture = Math.max(0, plot.moisture - moistureLoss(weather));
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    if (plot.moisture > 0) {
      const before = stageOf(crop, plot.progress);
      plot.progress += growthPerDay(crop, season);
      plot.dryDays = 0;
      if (stageOf(crop, plot.progress) > before) grew++;
    } else {
      plot.dryDays++;
      if (plot.dryDays >= 2) thirsty++;
    }
    if (stageOf(crop, plot.progress) >= 4) ready++;
  }
  state.day++;
  state.weather = state.tomorrow;
  state.tomorrow = rollWeather();
  state.dayEarned = 0;
  state.quests = makeDailyQuests(state.day);
  state.questDone = {};
  const newSeason = seasonName(state);
  if (newSeason !== season) {
    pushToast(state, 'A new season begins: ' + newSeason + '!');
    checkFeat(state, 'seasonTurner');
    if (newSeason === 'Winter') checkFeat(state, 'winterKeeper');
  }
  if (state.day >= 40) checkFeat(state, 'fullYear');
  state.summary = {
    day: state.day - 1,
    season,
    weather,
    grew,
    ready,
    thirsty,
    coins: state.coins,
  };
  return state.summary;
}

// --- quests ------------------------------------------------------------------

const QUEST_POOL = [
  { id: 'plant3', text: 'Plant 3 seeds', target: 3, kind: 'plant', reward: 8 },
  { id: 'water5', text: 'Water 5 plots', target: 5, kind: 'water', reward: 8 },
  { id: 'harvest2', text: 'Harvest 2 crops', target: 2, kind: 'harvest', reward: 12 },
  { id: 'harvest4', text: 'Harvest 4 crops', target: 4, kind: 'harvest', reward: 18 },
  { id: 'earn20', text: 'Earn 20 coins selling', target: 20, kind: 'earn', reward: 10 },
  { id: 'plant5', text: 'Plant 5 seeds', target: 5, kind: 'plant', reward: 12 },
];

export function makeDailyQuests(day) {
  const picked = [];
  const start = (day * 2) % QUEST_POOL.length;
  for (let i = 0; i < 3; i++) picked.push({ ...QUEST_POOL[(start + i) % QUEST_POOL.length], progress: 0 });
  return picked;
}

export function questProgress(state, kind, amount) {
  for (const q of state.quests) {
    if (q.kind !== kind || state.questDone[q.id]) continue;
    q.progress += amount;
    if (q.progress >= q.target) {
      state.questDone[q.id] = true;
      state.coins += q.reward;
      state.score += q.reward;
      state.totalEarned += q.reward;
      pushToast(state, 'Quest done: ' + q.text + ' (+' + q.reward + ' coins)');
      checkFeat(state, 'quester');
    }
  }
}

// --- feats -------------------------------------------------------------------

export const FEATS = [
  { id: 'firstSeed', name: 'First Sprout', desc: 'Plant your first seed' },
  { id: 'firstHarvest', name: 'First Harvest', desc: 'Harvest your first crop' },
  { id: 'basketFull', name: 'Basket Full', desc: 'Harvest 10 crops' },
  { id: 'harvestFestival', name: 'Harvest Festival', desc: 'Harvest 30 crops' },
  { id: 'greenThumb', name: 'Green Thumb', desc: 'Plant 25 seeds' },
  { id: 'rainmaker', name: 'Rainmaker', desc: 'Water 50 times' },
  { id: 'marketStall', name: 'Market Stall', desc: 'Earn 100 coins' },
  { id: 'richHarvest', name: 'Rich Harvest', desc: 'Earn 300 coins' },
  { id: 'seasonStar', name: 'Season Star', desc: 'Harvest a crop in its favourite season' },
  { id: 'seasonTurner', name: 'Season Turner', desc: 'See a new season begin' },
  { id: 'winterKeeper', name: 'Winter Keeper', desc: 'Reach Winter' },
  { id: 'compostKing', name: 'Compost King', desc: 'Use compost once' },
  { id: 'quester', name: 'Quest Keeper', desc: 'Finish a daily quest' },
  { id: 'masterGardener', name: 'Master Gardener', desc: 'Grow all 12 crops' },
  { id: 'fullYear', name: 'Full Year', desc: 'Garden for 40 days' },
  { id: 'bigSpender', name: 'Big Spender', desc: 'Hold 150 coins at once' },
  { id: 'earlyBird', name: 'Early Bird', desc: 'Reach Day 10' },
  { id: 'pumpkinKing', name: 'Pumpkin King', desc: 'Harvest a pumpkin' },
  { id: 'melonGiant', name: 'Melon Giant', desc: 'Harvest a melon' },
  { id: 'sunChaser', name: 'Sun Chaser', desc: 'Harvest a sunflower' },
];

export function checkFeat(state, id) {
  if (state.feats[id]) return false;
  state.feats[id] = true;
  const feat = FEATS.find((f) => f.id === id);
  if (feat) {
    state.score += 25;
    pushToast(state, 'Feat unlocked: ' + feat.name + ' (+25)');
  }
  return true;
}

export function featCount(state) {
  return Object.keys(state.feats).length;
}

// --- particles, floats, toasts ------------------------------------------------

export function spawnWaterParticles(state, plotIndex) {
  const pos = plotCenter(plotIndex);
  for (let i = 0; i < 7; i++) {
    state.particles.push({
      kind: 'drop',
      x: pos.x + (Math.random() - 0.5) * 70,
      y: pos.y - 10 - Math.random() * 15,
      vx: (Math.random() - 0.5) * 14,
      vy: 150 + Math.random() * 80,
      life: 0.55,
      max: 0.55,
    });
  }
}

export function spawnHarvestSparkles(state, plotIndex) {
  const pos = plotCenter(plotIndex);
  for (let i = 0; i < 12; i++) {
    state.particles.push({
      kind: 'spark',
      x: pos.x + (Math.random() - 0.5) * 110,
      y: pos.y + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 30,
      vy: -30 - Math.random() * 40,
      life: 0.9,
      max: 0.9,
    });
  }
}

export function pushFloat(state, plotIndex, text) {
  const pos = plotCenter(plotIndex);
  state.floats.push({ x: pos.x, y: pos.y - 60, text, life: 1.2, max: 1.2 });
}

export function pushToast(state, text) {
  state.toasts.push({ text, life: 3.2, max: 3.2 });
  if (state.toasts.length > 3) state.toasts.shift();
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) {
    f.y -= 28 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  for (const t of state.toasts) t.life -= dt;
  state.toasts = state.toasts.filter((t) => t.life > 0);
}

// Plot geometry is shared with the renderer through gardenLayout in ui.js;
// plotCenter here uses the same constants so particles land on the beds.
import { plotRect } from './ui.js';

export function plotCenter(plotIndex) {
  const r = plotRect(plotIndex);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}
