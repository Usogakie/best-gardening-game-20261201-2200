// main.js — boots Emberbrook Garden: builds the starting garden, stages screenshot
// scenes from the URL, and runs the frame loop. One clear job: startup and the loop.

import { newGardenState, updateParticles, advanceDay, spawnWaterParticles, makeDailyQuests } from './garden.js';
import { cropById, seasonOfDay } from './crops.js';
import { drawGame } from './render.js';
import { bindInput } from './input.js';
import { VIEW_W, VIEW_H } from './ui.js';

const canvas = document.getElementById('garden-canvas');
const ctx = canvas.getContext('2d');

const state = newGardenState();
state.pourPlot = null;

stageScene(state);
applyPanelParam(state);
bindInput(canvas, state);

// --- screenshot scenes ---------------------------------------------------------
// ?scene=cover | watering | harvest | calendar stages a real game state through
// the same code the player uses: no image is ever faked or composited.

function plantAt(state, index, cropId, progress, moisture, compost) {
  const plot = state.plots[index];
  plot.crop = cropId;
  plot.progress = progress;
  plot.moisture = moisture;
  plot.compost = !!compost;
  plot.dryDays = 0;
  state.cropsGrown[cropId] = true;
}

function refreshQuests(state) {
  state.quests = makeDailyQuests(state.day);
  state.questDone = {};
}

function setQuest(state, id, progress, done) {
  const q = state.quests.find((x) => x.id === id);
  if (!q) return;
  q.progress = progress;
  if (done) state.questDone[id] = true;
}

function stageScene(state) {
  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene') || 'cover';
  const dayParam = Number(params.get('day'));
  if (scene === 'new') return; // plain Day 1 start, empty beds
  if (scene === 'cover') {
    state.day = 3;
    refreshQuests(state);
    setQuest(state, 'plant3', 2, false);
    setQuest(state, 'water5', 3, false);
    state.coins = 58;
    state.score = 120;
    state.tool = 'water';
    state.selectedSeed = 'tomato';
    state.weather = 'sunny';
    state.tomorrow = 'rainy';
    plantAt(state, 0, 'radish', 2, 70, false);      // ready
    plantAt(state, 1, 'tomato', 2.5, 45, true);     // flowering, composted
    plantAt(state, 2, 'lettuce', 2.2, 60, false);   // growing
    plantAt(state, 3, 'corn', 1.2, 30, false);      // sprout, thirsty-ish
    plantAt(state, 4, 'pumpkin', 3.5, 80, false);   // growing
    plantAt(state, 5, 'strawberry', 4.5, 55, false);// flowering
    plantAt(state, 6, 'carrot', 0.4, 65, false);    // sprout
    plantAt(state, 7, 'sunflower', 6, 75, false);   // ready
    plantAt(state, 8, 'pea', 2.0, 50, false);       // growing
    state.seeds.tomato = 4;
    state.seeds.pumpkin = 2;
    state.seeds.corn = 3;
    state.seeds.sunflower = 2;
    state.harvest.radish = 3;
    state.harvest.lettuce = 2;
    state.totalHarvested = 5;
    state.feats.firstSeed = true;
    state.feats.firstHarvest = true;
    return;
  }
  if (scene === 'watering') {
    state.day = 4;
    refreshQuests(state);
    setQuest(state, 'harvest2', 1, false);
    state.coins = 44;
    state.score = 165;
    state.tool = 'water';
    state.selectedSeed = 'tomato';
    state.weather = 'sunny';
    state.tomorrow = 'cloudy';
    plantAt(state, 0, 'radish', 2, 20, false);
    plantAt(state, 1, 'tomato', 3.5, 25, true);
    plantAt(state, 2, 'lettuce', 3, 15, false);     // ready, dry
    plantAt(state, 3, 'corn', 2.4, 40, false);
    plantAt(state, 4, 'pumpkin', 4.5, 35, false);
    plantAt(state, 5, 'strawberry', 5.5, 45, false);
    plantAt(state, 6, 'carrot', 1.6, 30, false);
    plantAt(state, 7, 'sunflower', 6, 60, false);   // ready
    plantAt(state, 8, 'pea', 3.2, 28, false);
    state.pourPlot = 4;
    state.harvest.radish = 2;
    state.feats.firstSeed = true;
    state.feats.firstHarvest = true;
    state.feats.rainmaker = true;
    // a live stream of droplets over the poured bed
    setInterval(() => {
      if (state.pourPlot === null) return;
      spawnWaterParticles(state, state.pourPlot);
    }, 600);
    return;
  }
  if (scene === 'harvest') {
    state.day = 6;
    refreshQuests(state);
    setQuest(state, 'harvest2', 2, true);
    state.coins = 96;
    state.score = 340;
    state.tool = 'harvest';
    state.selectedSeed = 'pumpkin';
    state.weather = 'cloudy';
    state.tomorrow = 'sunny';
    plantAt(state, 0, 'radish', 2, 60, false);      // ready
    plantAt(state, 1, 'tomato', 5, 65, true);       // ready, composted
    plantAt(state, 2, 'lettuce', 3, 55, false);     // ready
    plantAt(state, 3, 'corn', 6, 70, false);        // ready
    plantAt(state, 4, 'pumpkin', 7, 75, false);     // ready
    plantAt(state, 5, 'strawberry', 6, 60, false);  // ready
    plantAt(state, 6, 'carrot', 4, 50, false);      // ready
    plantAt(state, 7, 'sunflower', 3.5, 65, false); // flowering
    plantAt(state, 8, 'melon', 4.2, 60, false);     // growing
    state.harvest.radish = 6;
    state.harvest.tomato = 4;
    state.harvest.pumpkin = 2;
    state.harvest.strawberry = 3;
    state.harvest.corn = 2;
    state.totalHarvested = 17;
    state.totalEarned = 148;
    state.feats.firstSeed = true;
    state.feats.firstHarvest = true;
    state.feats.basketFull = true;
    state.feats.marketStall = true;
    return;
  }
  if (scene === 'calendar') {
    state.day = 10;
    refreshQuests(state);
    state.coins = 74;
    state.score = 290;
    state.tool = 'plant';
    state.selectedSeed = 'pumpkin';
    state.weather = 'sunny';
    state.tomorrow = 'rainy';
    plantAt(state, 0, 'radish', 2, 55, false);
    plantAt(state, 1, 'tomato', 4.2, 60, true);
    plantAt(state, 2, 'lettuce', 1.5, 45, false);
    plantAt(state, 3, 'corn', 5.2, 70, false);
    plantAt(state, 4, 'pumpkin', 5.5, 65, false);
    plantAt(state, 5, 'strawberry', 3.5, 50, false);
    plantAt(state, 6, 'carrot', 3.2, 55, false);
    plantAt(state, 7, 'sunflower', 6, 75, false);
    plantAt(state, 8, 'pea', 4, 60, false);
    state.harvest.tomato = 3;
    state.harvest.pumpkin = 1;
    state.calendarOpen = true;
    state.feats.firstSeed = true;
    state.feats.firstHarvest = true;
    state.feats.seasonStar = true;
    return;
  }
  if (!Number.isNaN(dayParam) && dayParam >= 1) {
    state.day = dayParam;
  }
}

// ?panel=shop|help|summary opens an overlay for a real render check.
// Runs after stageScene so a summary reflects the staged garden.
function applyPanelParam(state) {
  const params = new URLSearchParams(window.location.search);
  const panel = params.get('panel');
  if (panel === 'shop') state.shopOpen = true;
  if (panel === 'help') state.helpOpen = true;
  if (panel === 'summary') advanceDay(state);
}

// --- frame loop ------------------------------------------------------------------

let last = performance.now();

function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  updateParticles(state, dt);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGame(ctx, state, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Expose a tiny debug handle for play-testing in the console.
window.emberbrook = {
  state,
  advanceDay: () => advanceDay(state),
  cropById,
  seasonOfDay,
};
