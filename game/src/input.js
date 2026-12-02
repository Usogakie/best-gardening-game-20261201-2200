// input.js — mouse clicks and keyboard shortcuts, routed to the right garden action.
// One clear job: turning clicks and keys into game actions. It draws nothing.

import { CROPS } from './crops.js';
import {
  plantSeed, waterPlot, harvestPlot, compostPlot, clearPlot, buySeed,
  sellAllHarvest, advanceDay, questProgress, checkFeat,
} from './garden.js';
import {
  inside, plotAt, seedCardAt, toolButtonAt, TOOLS,
  END_DAY_BUTTON, SHOP_BUTTON, HELP_BUTTON, SOUND_BUTTON,
  CALENDAR_BOX, SELL_BUTTON, SHOP_CLOSE, HELP_CLOSE, CALENDAR_CLOSE,
  SUMMARY_BUTTON, shopBuy1Rect, shopBuy5Rect,
} from './ui.js';
import {
  playClick, playPlant, playWater, playHarvest, playCoin, playError,
  playDayJingle, playFeatFanfare, unlockAudio, setMuted, isMuted,
} from './audio.js';

export function bindInput(canvas, state) {
  function toGameCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toGameCoords(e);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    unlockAudio();
    const p = toGameCoords(e);
    handleClick(state, p.x, p.y);
  });
  window.addEventListener('keydown', (e) => {
    unlockAudio();
    handleKey(state, e.key, e);
  });
}

export function handleKey(state, key, event) {
  const k = key.toLowerCase();
  if (k === ' ') {
    if (event) event.preventDefault();
    endDay(state);
    return;
  }
  if (k === 'h') {
    state.helpOpen = !state.helpOpen;
    playClick();
    return;
  }
  if (k === 'escape') {
    state.shopOpen = false;
    state.helpOpen = false;
    state.calendarOpen = false;
    state.summary = null;
    return;
  }
  if (k === '6') {
    state.shopOpen = !state.shopOpen;
    playClick();
    return;
  }
  if (k >= '1' && k <= '5') {
    state.tool = TOOLS[Number(k) - 1].id;
    playClick();
    return;
  }
  if (k === 'm') {
    setMuted(!isMuted());
    state.muted = isMuted();
    return;
  }
}

export function endDay(state) {
  if (state.summary) return;
  state.shopOpen = false;
  state.calendarOpen = false;
  state.helpOpen = false;
  advanceDay(state);
  playDayJingle();
}

export function handleClick(state, x, y) {
  // Summary overlay eats the click first.
  if (state.summary) {
    if (inside(SUMMARY_BUTTON, x, y)) {
      state.summary = null;
      playClick();
    }
    return;
  }
  // Help overlay.
  if (state.helpOpen) {
    if (inside(HELP_CLOSE, x, y)) {
      state.helpOpen = false;
      playClick();
    }
    return;
  }
  // Calendar overlay.
  if (state.calendarOpen) {
    if (inside(CALENDAR_CLOSE, x, y)) {
      state.calendarOpen = false;
      playClick();
    }
    return;
  }
  // Shop overlay.
  if (state.shopOpen) {
    if (inside(SHOP_CLOSE, x, y)) {
      state.shopOpen = false;
      playClick();
      return;
    }
    for (let i = 0; i < CROPS.length; i++) {
      if (inside(shopBuy1Rect(i), x, y)) {
        if (buySeed(state, CROPS[i].id, 1)) playCoin();
        else playError();
        return;
      }
      if (inside(shopBuy5Rect(i), x, y)) {
        if (buySeed(state, CROPS[i].id, 5)) playCoin();
        else playError();
        return;
      }
    }
    return;
  }
  // Top bar buttons.
  if (inside(END_DAY_BUTTON, x, y)) {
    endDay(state);
    return;
  }
  if (inside(SHOP_BUTTON, x, y)) {
    state.shopOpen = true;
    playClick();
    return;
  }
  if (inside(HELP_BUTTON, x, y)) {
    state.helpOpen = true;
    playClick();
    return;
  }
  if (inside(SOUND_BUTTON, x, y)) {
    setMuted(!isMuted());
    state.muted = isMuted();
    playClick();
    return;
  }
  // Calendar box opens the big season calendar.
  if (inside(CALENDAR_BOX, x, y)) {
    state.calendarOpen = true;
    playClick();
    return;
  }
  // Sell button.
  if (inside(SELL_BUTTON, x, y)) {
    const earned = sellAllHarvest(state);
    if (earned > 0) {
      playCoin();
      questProgress(state, 'earn', earned);
    } else {
      playError();
    }
    return;
  }
  // Seed pouch.
  const seedIndex = seedCardAt(x, y);
  if (seedIndex >= 0) {
    const crop = CROPS[seedIndex];
    state.selectedSeed = crop.id;
    state.tool = 'plant';
    playClick();
    return;
  }
  // Tool belt.
  const toolIndex = toolButtonAt(x, y);
  if (toolIndex >= 0) {
    state.tool = TOOLS[toolIndex].id;
    playClick();
    return;
  }
  // Garden beds.
  const plotIndex = plotAt(x, y);
  if (plotIndex >= 0) {
    useToolOnPlot(state, plotIndex);
    return;
  }
}

export function useToolOnPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return;
  const featsBefore = Object.keys(state.feats).length;
  if (state.tool === 'plant') {
    if (!plot.crop) {
      if (plantSeed(state, plotIndex, state.selectedSeed)) {
        playPlant();
        questProgress(state, 'plant', 1);
      } else {
        playError();
      }
    } else {
      playError();
    }
  } else if (state.tool === 'water') {
    waterPlot(state, plotIndex);
    playWater();
    questProgress(state, 'water', 1);
  } else if (state.tool === 'harvest') {
    const cropId = plot.crop;
    const n = harvestPlot(state, plotIndex);
    if (n > 0) {
      playHarvest();
      questProgress(state, 'harvest', n);
      if (cropId === 'pumpkin') checkFeat(state, 'pumpkinKing');
      if (cropId === 'melon') checkFeat(state, 'melonGiant');
      if (cropId === 'sunflower') checkFeat(state, 'sunChaser');
    } else {
      playError();
    }
  } else if (state.tool === 'compost') {
    if (compostPlot(state, plotIndex)) playCoin();
    else playError();
  } else if (state.tool === 'shovel') {
    if (clearPlot(state, plotIndex)) playClick();
    else playError();
  }
  if (Object.keys(state.feats).length > featsBefore) playFeatFanfare();
  if (state.coins >= 150) checkFeat(state, 'bigSpender');
  if (state.day >= 10) checkFeat(state, 'earlyBird');
}
