// render.js — everything the eye sees: the beds, the plants at every stage, Bramble,
// the seed pouch, the season calendar, the harvest shelf, the shop and the overlays.
// One clear job: drawing. It changes no state.

import { CROPS, SEASONS, SEASON_COLORS, cropById, stageOf, STAGE_NAMES } from './crops.js';
import { FEATS, featCount, seasonName, seasonDay, WEATHER_LABEL } from './garden.js';
import {
  VIEW_W, VIEW_H, TOP_BAR, LEFT_PANEL, GARDEN_AREA, RIGHT_PANEL, BOTTOM_BAR,
  plotRect, seedCardRect, toolButtonRect, TOOLS, END_DAY_BUTTON, SHOP_BUTTON,
  HELP_BUTTON, SOUND_BUTTON, CALENDAR_BOX, HARVEST_BOX, QUEST_BOX, SELL_BUTTON,
  SHOP_PANEL, SHOP_CLOSE, shopRowRect, SUMMARY_PANEL, SUMMARY_BUTTON,
  HELP_PANEL, HELP_CLOSE, CALENDAR_PANEL, CALENDAR_CLOSE, BRAMBLE,
} from './ui.js';

const FONT = "'Trebuchet MS', Verdana, sans-serif";
const TITLE_FONT = "bold 26px Georgia, 'Times New Roman', serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function drawGame(ctx, state, now) {
  drawSkyAndGrass(ctx, state, now);
  drawTopBar(ctx, state);
  drawLeftPanel(ctx, state);
  drawGarden(ctx, state, now);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  drawParticles(ctx, state);
  drawFloats(ctx, state);
  drawToasts(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  if (state.summary) drawSummary(ctx, state);
  if (state.helpOpen) drawHelp(ctx, state);
  if (state.calendarOpen) drawCalendarPanel(ctx, state);
  drawCursorTool(ctx, state, now);
}

function drawSkyAndGrass(ctx, state, now) {
  const season = seasonName(state);
  const sky = { Spring: '#bfe3a8', Summer: '#ffe9a8', Autumn: '#f2c184', Winter: '#cfe0ea' }[season];
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, sky);
  g.addColorStop(0.35, '#cfe8b0');
  g.addColorStop(1, '#8fbf6a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // soft sun / moon and drifting clouds
  ctx.fillStyle = season === 'Winter' ? '#f4f7f7' : '#fff3b0';
  ctx.beginPath();
  ctx.arc(1180, 90, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i++) {
    const cx = ((now * 6 + i * 430) % 1500) - 110;
    const cy = 70 + i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 38, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120,150,200,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + now * 220) % 1280;
      const y = (i * 173 + now * 420) % 720;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2f5d33';
  ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h);
  ctx.fillStyle = '#22461f';
  ctx.fillRect(0, TOP_BAR.h - 4, VIEW_W, 4);
  text(ctx, 'EMBERBROOK GARDEN', 16, 20, "bold 24px Georgia, 'Times New Roman', serif", '#ffe9a8');
  text(ctx, 'Marigold Hollow', 16, 42, "italic 13px Georgia, serif", '#cfe8b0');
  const season = seasonName(state);
  const seasonColor = SEASON_COLORS[SEASONS.indexOf(season)];
  ctx.fillStyle = seasonColor;
  rr(ctx, 430, 10, 150, 34, 8);
  ctx.fill();
  text(ctx, 'Day ' + state.day + '  •  ' + season + ' ' + seasonDay(state) + '/10', 505, 28, 'bold 15px ' + FONT, '#234d20', 'center');
  text(ctx, WEATHER_LABEL[state.weather] + ' • tomorrow: ' + WEATHER_LABEL[state.tomorrow], 680, 28, '14px ' + FONT, '#eaf6df', 'center');
  text(ctx, 'Coins: ' + state.coins, 795, 28, 'bold 16px ' + FONT, '#ffd94d');
  text(ctx, 'Score: ' + state.score, 958, 28, 'bold 14px ' + FONT, '#eaf6df', 'right');
  drawBarButton(ctx, SHOP_BUTTON, 'Shop (6)');
  drawBarButton(ctx, END_DAY_BUTTON, 'End Day');
  drawBarButton(ctx, HELP_BUTTON, '?');
  drawBarButton(ctx, SOUND_BUTTON, state.muted ? 'Muted' : 'Sound');
}

function drawBarButton(ctx, box, label) {
  ctx.fillStyle = '#ffe9a8';
  rr(ctx, box.x, box.y, box.w, box.h, 8);
  ctx.fill();
  ctx.fillStyle = '#2f5d33';
  ctx.font = 'bold 14px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, box.x + box.w / 2, box.y + box.h / 2 + 1);
}

// --- left panel: seed pouch ----------------------------------------------------

function drawLeftPanel(ctx, state) {
  ctx.fillStyle = 'rgba(47,93,51,0.92)';
  rr(ctx, LEFT_PANEL.x + 6, LEFT_PANEL.y + 6, LEFT_PANEL.w - 12, LEFT_PANEL.h - 12, 12);
  ctx.fill();
  text(ctx, 'SEED POUCH', LEFT_PANEL.x + 116, LEFT_PANEL.y + 26, 'bold 16px ' + FONT, '#ffe9a8', 'center');
  text(ctx, 'Click a seed, then a bed', LEFT_PANEL.x + 116, LEFT_PANEL.y + 48, '12px ' + FONT, '#cfe8b0', 'center');
  text(ctx, 'to plant it (Trowel).', LEFT_PANEL.x + 116, LEFT_PANEL.y + 64, '12px ' + FONT, '#cfe8b0', 'center');
  CROPS.forEach((crop, i) => {
    const r = seedCardRect(i);
    const owned = state.seeds[crop.id] || 0;
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#3a6b3e';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    drawMiniPlant(ctx, crop, 3, r.x + 86, r.y + 30, 0, 0.4);
    text(ctx, crop.name, r.x + 10, r.y + 16, 'bold 12px ' + FONT, selected ? '#234d20' : '#fff');
    text(ctx, crop.growDays + 'd  •  ' + crop.favourite.slice(0, 3), r.x + 10, r.y + 34, '11px ' + FONT, selected ? '#5a6b3a' : '#cfe8b0');
    text(ctx, owned + ' owned', r.x + 10, r.y + 54, '11px ' + FONT, owned > 0 ? (selected ? '#234d20' : '#ffd94d') : '#e07070');
    text(ctx, crop.price + 'c', r.x + r.w - 8, r.y + 54, 'bold 11px ' + FONT, selected ? '#7a4a21' : '#ffd94d', 'right');
  });
  text(ctx, 'Feats: ' + featCount(state) + ' / ' + FEATS.length, LEFT_PANEL.x + 116, LEFT_PANEL.y + 578, 'bold 13px ' + FONT, '#ffe9a8', 'center');
}

// --- garden beds ---------------------------------------------------------------

function drawGarden(ctx, state, now) {
  // garden floor
  ctx.fillStyle = 'rgba(120,84,50,0.25)';
  rr(ctx, GARDEN_AREA.x + 8, GARDEN_AREA.y + 8, GARDEN_AREA.w - 16, GARDEN_AREA.h - 16, 16);
  ctx.fill();
  text(ctx, 'Weather: ' + WEATHER_LABEL[state.weather] + ' — rain waters every bed for free!', GARDEN_AREA.x + 396, GARDEN_AREA.y + 30, '13px ' + FONT, '#234d20', 'center');
  text(ctx, 'Bramble\'s beds — click a bed with the active tool', GARDEN_AREA.x + 396, GARDEN_AREA.y + 50, '12px italic Georgia, serif', '#4a6b3a', 'center');
  for (let i = 0; i < 9; i++) drawPlot(ctx, state, i, now);
  drawBramble(ctx, state, now);
  if (state.pourPlot !== null && state.pourPlot !== undefined) drawPouringCan(ctx, state, state.pourPlot, now);
}

function drawPlot(ctx, state, index, now) {
  const r = plotRect(index);
  const plot = state.plots[index];
  const wet = plot.moisture / 100;
  // soil: wetter soil is darker
  const soilDark = Math.floor(96 + wet * 40);
  ctx.fillStyle = 'rgb(' + soilDark + ',' + Math.floor(soilDark * 0.72) + ',' + Math.floor(soilDark * 0.45) + ')';
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#5d3f22';
  ctx.lineWidth = 3;
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.stroke();
  // furrows
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 4;
  for (let f = 1; f < 4; f++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 12, r.y + (r.h / 4) * f);
    ctx.lineTo(r.x + r.w - 12, r.y + (r.h / 4) * f);
    ctx.stroke();
  }
  // moisture bar
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, r.x + 10, r.y + r.h - 16, r.w - 20, 8, 4);
  ctx.fill();
  ctx.fillStyle = plot.moisture > 60 ? '#4da6e8' : plot.moisture > 25 ? '#7fb3d5' : '#d97b29';
  rr(ctx, r.x + 10, r.y + r.h - 16, (r.w - 20) * wet, 8, 4);
  ctx.fill();
  text(ctx, 'water ' + Math.round(plot.moisture) + '%', r.x + r.w - 12, r.y + r.h - 26, '10px ' + FONT, '#fff', 'right');
  if (plot.compost) {
    text(ctx, 'compost +1', r.x + 12, r.y + r.h - 26, 'bold 10px ' + FONT, '#ffd94d');
  }
  if (!plot.crop) {
    text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h / 2 - 8, 'italic 14px Georgia, serif', 'rgba(255,255,255,0.55)', 'center');
    text(ctx, 'plant a seed here', r.x + r.w / 2, r.y + r.h / 2 + 12, '11px ' + FONT, 'rgba(255,255,255,0.45)', 'center');
    return;
  }
  const crop = cropById(plot.crop);
  const stage = stageOf(crop, plot.progress);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 22;
  const sway = Math.sin(now * 1.6 + index * 1.3) * (stage >= 2 ? 3 : 1);
  drawCropPlant(ctx, crop, stage, cx + sway, baseY, 1, now, index);
  if (stage >= 4) {
    // ripe glow + sparkle
    const pulse = 0.5 + 0.5 * Math.sin(now * 3 + index);
    ctx.strokeStyle = 'rgba(255,217,77,' + (0.5 + 0.5 * pulse) + ')';
    ctx.lineWidth = 3;
    rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10);
    ctx.stroke();
    text(ctx, 'READY — click with Basket!', cx, r.y + 18, 'bold 12px ' + FONT, '#ffd94d', 'center');
  } else {
    text(ctx, crop.name + ' • ' + STAGE_NAMES[stage], cx, r.y + 18, 'bold 12px ' + FONT, '#fff', 'center');
    text(ctx, Math.min(crop.growDays, Math.floor(plot.progress)) + '/' + crop.growDays + ' days', cx, r.y + 34, '11px ' + FONT, '#eaf6df', 'center');
  }
  if (plot.moisture <= 0 && stage < 4) {
    text(ctx, 'THIRSTY!', cx, r.y + 52, 'bold 12px ' + FONT, '#ff9d5c', 'center');
  }
}

// A plant drawn from shapes alone, distinct at every stage and for every crop.
export function drawCropPlant(ctx, crop, stage, cx, baseY, scale, now, seed) {
  const s = scale;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 0) {
    ctx.fillStyle = '#e8dcc0';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(dx * s, -4 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  // stem
  const stemH = stage === 1 ? 14 : stage === 2 ? 34 : stage === 3 ? 48 : 58;
  ctx.strokeStyle = '#3f8f3f';
  ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4 * s, -stemH * 0.6, 0, -stemH * s);
  ctx.stroke();
  // leaves
  ctx.fillStyle = crop.leaf;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 14 * s, -stemH * 0.45 * s, 13 * s, 7 * s, dir * 0.6, 0, Math.PI * 2);
    ctx.fill();
    if (stage >= 2) {
      ctx.beginPath();
      ctx.ellipse(dir * 16 * s, -stemH * 0.75 * s, 12 * s, 6 * s, dir * -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 1) {
    ctx.beginPath();
    ctx.ellipse(-8 * s, -stemH * s, 9 * s, 5 * s, -0.5, 0, Math.PI * 2);
    ctx.ellipse(8 * s, -stemH * s, 9 * s, 5 * s, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 3) {
    // bud / flower
    ctx.fillStyle = crop.id === 'sunflower' ? '#f2b134' : '#ffb3c1';
    ctx.beginPath();
    ctx.arc(0, -stemH * s - 6 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(0, -stemH * s - 6 * s, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 4) drawRipeCrop(ctx, crop, stemH, s, now, seed || 0);
  ctx.restore();
}

function drawRipeCrop(ctx, crop, stemH, s, now, seed) {
  const y = -stemH * s;
  ctx.fillStyle = crop.fruit;
  switch (crop.shape) {
    case 'bulb': // radish: red bulb half-buried
      ctx.beginPath();
      ctx.arc(0, -8 * s, 16 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-5 * s, -13 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ruffles': // lettuce: layered green arcs
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i === 0 ? '#8fce62' : i === 1 ? '#a8d97a' : '#c9ec9f';
        ctx.beginPath();
        ctx.arc(0, -6 * s - i * 7 * s, (22 - i * 5) * s, Math.PI, 0);
        ctx.fill();
      }
      break;
    case 'pods': // pea / bean: hanging pods
      for (const dx of [-12, 0, 12]) {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.ellipse(dx * s, y + 6 * s, 5 * s, 12 * s, dx * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'root': // carrot: orange root showing + green tops
      ctx.beginPath();
      ctx.moveTo(-10 * s, -6 * s);
      ctx.lineTo(10 * s, -6 * s);
      ctx.lineTo(0, 12 * s);
      ctx.closePath();
      ctx.fill();
      break;
    case 'berries': // strawberry: red berries on the bush
      for (const [dx, dy] of [[-14, -4], [0, -12], [14, -4], [-7, 4], [8, 4]]) {
        ctx.beginPath();
        ctx.arc(dx * s, y + dy * s, 6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'rounds': // tomato: red rounds
      for (const [dx, dy] of [[-14, 0], [0, -10], [14, 0]]) {
        ctx.beginPath();
        ctx.arc(dx * s, y + dy * s, 9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'stalk': // corn: tall stalk with a yellow cob
      ctx.strokeStyle = '#3f8f3f';
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, y - 26 * s);
      ctx.stroke();
      ctx.fillStyle = '#f2c531';
      ctx.beginPath();
      ctx.ellipse(0, y - 18 * s, 9 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8d97a';
      ctx.beginPath();
      ctx.ellipse(-8 * s, y - 14 * s, 5 * s, 14 * s, -0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'flower': // sunflower: big yellow face
      ctx.fillStyle = '#f2b134';
      for (let p = 0; p < 10; p++) {
        const a = (p / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 16 * s, y - 8 * s + Math.sin(a) * 16 * s, 8 * s, 4 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a21';
      ctx.beginPath();
      ctx.arc(0, y - 8 * s, 11 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'melon': // melon: big striped green ball on the ground
      ctx.beginPath();
      ctx.arc(0, -10 * s, 20 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3f8f3f';
      ctx.lineWidth = 3 * s;
      for (const dx of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.moveTo(dx * s, -28 * s);
        ctx.quadraticCurveTo(dx * s + 4 * s, -10 * s, dx * s, 8 * s);
        ctx.stroke();
      }
      break;
    case 'pumpkin': // pumpkin: ribbed orange ball
      ctx.beginPath();
      ctx.ellipse(0, -8 * s, 22 * s, 17 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c25e14';
      ctx.lineWidth = 2 * s;
      for (const dx of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.ellipse(dx * s, -8 * s, 6 * s, 17 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#3f8f3f';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(0, -24 * s);
      ctx.lineTo(4 * s, -32 * s);
      ctx.stroke();
      break;
    case 'head': // cabbage: layered green head
      ctx.fillStyle = '#7ec850';
      ctx.beginPath();
      ctx.arc(0, -10 * s, 19 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8d97a';
      ctx.beginPath();
      ctx.arc(-4 * s, -12 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, y, 10 * s, 0, Math.PI * 2);
      ctx.fill();
  }
  // sparkle on ripe crops
  const tw = 0.5 + 0.5 * Math.sin(now * 4 + seed);
  ctx.fillStyle = 'rgba(255,255,255,' + (0.4 + 0.6 * tw) + ')';
  ctx.beginPath();
  ctx.arc(20 * s, y - 18 * s, 3 * s, 0, Math.PI * 2);
  ctx.arc(-22 * s, y - 4 * s, 2.5 * s, 0, Math.PI * 2);
  ctx.fill();
}

// Small plant icon for seed cards.
function drawMiniPlant(ctx, crop, stage, x, y, now, scale) {
  ctx.save();
  ctx.translate(x, y);
  const s = scale || 0.55;
  ctx.scale(s, s);
  drawCropPlant(ctx, crop, stage, 0, 0, 1, now || 0, 0);
  ctx.restore();
}

// --- Bramble, the gardener -----------------------------------------------------

function drawBramble(ctx, state, now) {
  const x = BRAMBLE.x;
  const y = BRAMBLE.y;
  const bob = Math.sin(now * 1.2) * 2;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // body: green apron over a cream shirt
  ctx.fillStyle = '#f2e6c9';
  rr(ctx, x - 16, y - 52 + bob, 32, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#4da34d';
  rr(ctx, x - 13, y - 40 + bob, 26, 30, 8);
  ctx.fill();
  // arms
  ctx.strokeStyle = '#f2e6c9';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 44 + bob);
  ctx.lineTo(x - 26, y - 24 + bob);
  ctx.moveTo(x + 14, y - 44 + bob);
  ctx.lineTo(x + 24, y - 26 + bob);
  ctx.stroke();
  // head + straw hat
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(x, y - 62 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(x, y - 70 + bob, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 72 + bob, 12, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(x - 12, y - 74 + bob, 24, 4);
  // watering can in hand
  drawWateringCan(ctx, x + 30, y - 18 + bob, 0.7, -0.35);
  text(ctx, 'Bramble', x, y + 18, 'bold 12px ' + FONT, '#234d20', 'center');
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // body
  ctx.fillStyle = '#5b8c5a';
  rr(ctx, -16, -14, 30, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#6faf6a';
  rr(ctx, -16, -14, 30, 10, 6);
  ctx.fill();
  // spout
  ctx.strokeStyle = '#5b8c5a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(12, -6);
  ctx.lineTo(30, -18);
  ctx.stroke();
  // rose head
  ctx.fillStyle = '#4a7a49';
  ctx.beginPath();
  ctx.arc(32, -19, 6, 0, Math.PI * 2);
  ctx.fill();
  // handle
  ctx.strokeStyle = '#4a7a49';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-2, -14, 14, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();
}

function drawPouringCan(ctx, state, plotIndex, now) {
  const r = plotRect(plotIndex);
  const cx = r.x + r.w / 2;
  // Bramble's can pours low in the bed, right of the plant, clear of the labels.
  drawWateringCan(ctx, cx + 55, r.y + 92, 0.95, -0.5);
  // droplet stream falling from the spout onto the soil by the plant's roots
  ctx.fillStyle = 'rgba(90,160,230,0.85)';
  for (let i = 0; i < 8; i++) {
    const t = (now * 1.6 + i / 8) % 1;
    const dx = cx + 74 - t * 4;
    const dy = r.y + 60 + t * 70;
    ctx.beginPath();
    ctx.arc(dx, dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- right panel: calendar, harvest, quests --------------------------------------

function drawRightPanel(ctx, state) {
  ctx.fillStyle = 'rgba(47,93,51,0.92)';
  rr(ctx, RIGHT_PANEL.x + 6, RIGHT_PANEL.y + 6, RIGHT_PANEL.w - 12, RIGHT_PANEL.h - 12, 12);
  ctx.fill();
  // season calendar (mini)
  text(ctx, 'SEASON CALENDAR', RIGHT_PANEL.x + 128, RIGHT_PANEL.y + 22, 'bold 14px ' + FONT, '#ffe9a8', 'center');
  const season = seasonName(state);
  SEASONS.forEach((s, si) => {
    const y = CALENDAR_BOX.y + 8 + si * 30;
    ctx.fillStyle = SEASON_COLORS[si];
    rr(ctx, CALENDAR_BOX.x, y, 62, 22, 5);
    ctx.fill();
    text(ctx, s.slice(0, 3), CALENDAR_BOX.x + 31, y + 12, 'bold 11px ' + FONT, '#234d20', 'center');
    for (let d = 0; d < 10; d++) {
      const cx = CALENDAR_BOX.x + 70 + d * 16;
      const isToday = s === season && d + 1 === seasonDay(state);
      const isPast = si < SEASONS.indexOf(season) || (s === season && d + 1 < seasonDay(state));
      ctx.fillStyle = isToday ? '#ffd94d' : isPast ? '#5a7a4a' : '#dfeeda';
      rr(ctx, cx, y, 13, 22, 3);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        rr(ctx, cx, y, 13, 22, 3);
        ctx.stroke();
      }
    }
  });
  text(ctx, 'Click the calendar for season bonuses', RIGHT_PANEL.x + 128, CALENDAR_BOX.y + CALENDAR_BOX.h + 8, '11px ' + FONT, '#cfe8b0', 'center');
  // harvest shelf
  text(ctx, 'HARVEST SHELF', RIGHT_PANEL.x + 128, HARVEST_BOX.y - 8, 'bold 14px ' + FONT, '#ffe9a8', 'center');
  let shown = 0;
  let totalValue = 0;
  for (const c of CROPS) totalValue += (state.harvest[c.id] || 0) * c.sell;
  const harvestedTypes = CROPS.filter((c) => (state.harvest[c.id] || 0) > 0).length;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] || 0;
    if (n <= 0) continue;
    if (shown >= 4) break;
    const y = HARVEST_BOX.y + 8 + shown * 22;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(HARVEST_BOX.x + 10, y + 8, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name + '  x' + n, HARVEST_BOX.x + 24, y + 9, '13px ' + FONT, '#fff');
    text(ctx, n * crop.sell + 'c', HARVEST_BOX.x + HARVEST_BOX.w - 8, y + 9, 'bold 13px ' + FONT, '#ffd94d', 'right');
    shown++;
  }
  if (shown === 0) {
    text(ctx, 'Nothing harvested yet.', HARVEST_BOX.x + 8, HARVEST_BOX.y + 30, 'italic 13px Georgia, serif', '#cfe8b0');
    text(ctx, 'Ripe crops glow gold —', HARVEST_BOX.x + 8, HARVEST_BOX.y + 52, '12px ' + FONT, '#cfe8b0');
    text(ctx, 'harvest them with the Basket.', HARVEST_BOX.x + 8, HARVEST_BOX.y + 70, '12px ' + FONT, '#cfe8b0');
  } else if (harvestedTypes > shown) {
    text(ctx, '...and more below', HARVEST_BOX.x + 8, HARVEST_BOX.y + 8 + shown * 22, '11px ' + FONT, '#cfe8b0');
  }
  text(ctx, 'Shelf value: ' + totalValue + ' coins', HARVEST_BOX.x + 8, HARVEST_BOX.y + HARVEST_BOX.h - 12, 'bold 12px ' + FONT, '#ffe9a8');
  // sell button
  ctx.fillStyle = totalValue > 0 ? '#ffd94d' : '#6b7a5a';
  rr(ctx, SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.w, SELL_BUTTON.h, 8);
  ctx.fill();
  text(ctx, 'Sell All Harvest', SELL_BUTTON.x + SELL_BUTTON.w / 2, SELL_BUTTON.y + 16, 'bold 14px ' + FONT, '#234d20', 'center');
  // daily quests
  text(ctx, "TODAY'S QUESTS", RIGHT_PANEL.x + 128, QUEST_BOX.y - 8, 'bold 14px ' + FONT, '#ffe9a8', 'center');
  state.quests.forEach((q, i) => {
    const y = QUEST_BOX.y + 10 + i * 34;
    const done = !!state.questDone[q.id];
    ctx.fillStyle = done ? '#5da85d' : '#3a6b3e';
    rr(ctx, QUEST_BOX.x, y, QUEST_BOX.w, 28, 6);
    ctx.fill();
    text(ctx, (done ? '✓ ' : '') + q.text, QUEST_BOX.x + 10, y + 10, '13px ' + FONT, '#fff');
    text(ctx, Math.min(q.progress, q.target) + '/' + q.target + '  +' + q.reward + 'c', QUEST_BOX.x + QUEST_BOX.w - 8, y + 10, '12px ' + FONT, '#ffd94d', 'right');
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    rr(ctx, QUEST_BOX.x + 10, y + 21, QUEST_BOX.w - 20, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    rr(ctx, QUEST_BOX.x + 10, y + 21, (QUEST_BOX.w - 20) * Math.min(1, q.progress / q.target), 4, 2);
    ctx.fill();
  });
  text(ctx, 'Day ' + state.day + '  •  Score ' + state.score, RIGHT_PANEL.x + 128, RIGHT_PANEL.y + 578, 'bold 13px ' + FONT, '#ffe9a8', 'center');
}

// --- bottom bar: tools -----------------------------------------------------------

function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#2f5d33';
  ctx.fillRect(BOTTOM_BAR.x, BOTTOM_BAR.y, BOTTOM_BAR.w, BOTTOM_BAR.h);
  text(ctx, 'TOOLS', 20, BOTTOM_BAR.y + 30, 'bold 14px ' + FONT, '#ffe9a8');
  TOOLS.forEach((tool, i) => {
    const r = toolButtonRect(i);
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#3a6b3e';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    text(ctx, tool.key + '  ' + tool.name, r.x + r.w / 2, r.y + 15, 'bold 12px ' + FONT, selected ? '#234d20' : '#fff', 'center');
    text(ctx, tool.desc, r.x + r.w / 2, r.y + 31, '10px ' + FONT, selected ? '#5a6b3a' : '#cfe8b0', 'center');
  });
  const crop = cropById(state.selectedSeed);
  text(ctx, 'Planting: ' + (crop ? crop.name : '—') + '  •  Space: End Day  •  H: Help  •  6: Shop', 850, BOTTOM_BAR.y + 30, '13px ' + FONT, '#eaf6df');
}

// --- particles, floats, toasts -----------------------------------------------------

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.max);
    if (p.kind === 'drop') {
      ctx.fillStyle = 'rgba(90,160,230,' + a + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,217,77,' + a + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFloats(ctx, state) {
  for (const f of state.floats) {
    const a = Math.max(0, f.life / f.max);
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,217,77,' + a + ')';
    ctx.fillText(f.text, f.x, f.y);
  }
}

function drawToasts(ctx, state) {
  state.toasts.forEach((t, i) => {
    const a = Math.min(1, t.life / 1.0);
    const y = 66 + i * 30;
    ctx.fillStyle = 'rgba(35,77,32,' + (0.9 * a) + ')';
    const w = ctx.measureText(t.text).width + 28;
    rr(ctx, 640 - w / 2, y - 13, w, 26, 13);
    ctx.fill();
    text(ctx, t.text, 640, y + 1, '13px ' + FONT, '#ffe9a8', 'center');
  });
}

// --- overlays ----------------------------------------------------------------------

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f2e6c9';
  rr(ctx, SHOP_PANEL.x, SHOP_PANEL.y, SHOP_PANEL.w, SHOP_PANEL.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#2f5d33';
  ctx.lineWidth = 3;
  rr(ctx, SHOP_PANEL.x, SHOP_PANEL.y, SHOP_PANEL.w, SHOP_PANEL.h, 14);
  ctx.stroke();
  text(ctx, 'Marigold Hollow Seed Shop', SHOP_PANEL.x + 20, SHOP_PANEL.y + 26, 'bold 20px Georgia, serif', '#234d20');
  text(ctx, 'Your coins: ' + state.coins, SHOP_PANEL.x + SHOP_PANEL.w - 70, SHOP_PANEL.y + 26, 'bold 15px ' + FONT, '#7a4a21', 'right');
  drawBarButton(ctx, SHOP_CLOSE, 'X');
  CROPS.forEach((crop, i) => {
    const r = shopRowRect(i);
    ctx.fillStyle = i % 2 === 0 ? '#e8dcc0' : '#f2e6c9';
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(r.x + 14, r.y + 15, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, r.x + 30, r.y + 15, 'bold 13px ' + FONT, '#234d20');
    text(ctx, crop.growDays + ' days', r.x + 130, r.y + 15, '12px ' + FONT, '#5a6b3a');
    text(ctx, 'loves ' + crop.favourite, r.x + 200, r.y + 15, '12px ' + FONT, '#5a6b3a');
    text(ctx, 'sells ' + crop.sell + 'c', r.x + 300, r.y + 15, '12px ' + FONT, '#5a6b3a');
    text(ctx, 'owned ' + (state.seeds[crop.id] || 0), r.x + 380, r.y + 15, '12px ' + FONT, '#5a6b3a');
    drawShopBuyButton(ctx, { x: r.x + r.w - 128, y: r.y + 3, w: 58, h: 24 }, 'Buy 1 · ' + crop.price + 'c', state.coins >= crop.price);
    drawShopBuyButton(ctx, { x: r.x + r.w - 64, y: r.y + 3, w: 58, h: 24 }, 'Buy 5 · ' + crop.price * 5 + 'c', state.coins >= crop.price * 5);
  });
  text(ctx, 'Tip: plant in a crop\'s favourite season — it grows twice as fast and yields +1!', SHOP_PANEL.x + SHOP_PANEL.w / 2, SHOP_PANEL.y + SHOP_PANEL.h - 16, 'italic 13px Georgia, serif', '#7a4a21', 'center');
}

function drawShopBuyButton(ctx, box, label, affordable) {
  ctx.fillStyle = affordable ? '#4da34d' : '#9a9a8a';
  rr(ctx, box.x, box.y, box.w, box.h, 6);
  ctx.fill();
  text(ctx, label, box.x + box.w / 2, box.y + box.h / 2 + 1, 'bold 11px ' + FONT, '#fff', 'center');
}

function drawSummary(ctx, state) {
  const s = state.summary;
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f2e6c9';
  rr(ctx, SUMMARY_PANEL.x, SUMMARY_PANEL.y, SUMMARY_PANEL.w, SUMMARY_PANEL.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#2f5d33';
  ctx.lineWidth = 3;
  rr(ctx, SUMMARY_PANEL.x, SUMMARY_PANEL.y, SUMMARY_PANEL.w, SUMMARY_PANEL.h, 14);
  ctx.stroke();
  text(ctx, 'Day ' + s.day + ' ends — ' + s.season, SUMMARY_PANEL.x + SUMMARY_PANEL.w / 2, SUMMARY_PANEL.y + 36, 'bold 22px Georgia, serif', '#234d20', 'center');
  text(ctx, 'Weather was ' + WEATHER_LABEL[s.weather] + '.', SUMMARY_PANEL.x + SUMMARY_PANEL.w / 2, SUMMARY_PANEL.y + 72, '15px ' + FONT, '#5a6b3a', 'center');
  text(ctx, s.grew + ' crop' + (s.grew === 1 ? '' : 's') + ' grew a stage', SUMMARY_PANEL.x + SUMMARY_PANEL.w / 2, SUMMARY_PANEL.y + 102, '15px ' + FONT, '#234d20', 'center');
  text(ctx, s.ready + ' crop' + (s.ready === 1 ? '' : 's') + ' ready to harvest', SUMMARY_PANEL.x + SUMMARY_PANEL.w / 2, SUMMARY_PANEL.y + 128, '15px ' + FONT, '#234d20', 'center');
  if (s.thirsty > 0) text(ctx, s.thirsty + ' crop' + (s.thirsty === 1 ? '' : 's') + ' went thirsty — water them!', SUMMARY_PANEL.x + SUMMARY_PANEL.w / 2, SUMMARY_PANEL.y + 154, 'bold 15px ' + FONT, '#d97b29', 'center');
  text(ctx, 'Coins: ' + s.coins + '  •  Day ' + state.day + ' begins in ' + seasonName(state), SUMMARY_PANEL.x + SUMMARY_PANEL.w / 2, SUMMARY_PANEL.y + 186, '15px ' + FONT, '#5a6b3a', 'center');
  ctx.fillStyle = '#4da34d';
  rr(ctx, SUMMARY_BUTTON.x, SUMMARY_BUTTON.y, SUMMARY_BUTTON.w, SUMMARY_BUTTON.h, 10);
  ctx.fill();
  text(ctx, 'Start Day ' + state.day, SUMMARY_BUTTON.x + SUMMARY_BUTTON.w / 2, SUMMARY_BUTTON.y + 21, 'bold 16px ' + FONT, '#fff', 'center');
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f2e6c9';
  rr(ctx, HELP_PANEL.x, HELP_PANEL.y, HELP_PANEL.w, HELP_PANEL.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#2f5d33';
  ctx.lineWidth = 3;
  rr(ctx, HELP_PANEL.x, HELP_PANEL.y, HELP_PANEL.w, HELP_PANEL.h, 14);
  ctx.stroke();
  text(ctx, 'How to play Emberbrook Garden', HELP_PANEL.x + 20, HELP_PANEL.y + 28, 'bold 20px Georgia, serif', '#234d20');
  drawBarButton(ctx, HELP_CLOSE, 'X');
  const lines = [
    'You are Bramble, keeper of Marigold Hollow. Grow 12 crops across',
    '4 seasons, sell the harvest, and chase 20 feats.',
    '',
    '1  Plant — pick a seed in the Seed Pouch, click a bed.',
    '2  Water — the Watering Can keeps soil moist. Dry beds stall growth.',
    '3  Basket — harvest crops that glow gold when ripe.',
    '4  Compost — costs 3 coins, +1 yield at harvest.',
    '5  Shovel — clear a bed to replant it.',
    '6  Shop — buy seeds, sell the harvest from the shelf.',
    '',
    'Seasons: each lasts 10 days. A crop grows twice as fast and yields',
    '+1 in its favourite season. In Winter only hardy crops grow.',
    'Rain waters every bed for free. Watch the forecast in the top bar.',
    '',
    'End Day (Space) grows every watered crop, rolls tomorrow\'s',
    'weather, and deals 3 fresh daily quests. Feats pay +25 score.',
    '',
    'Goal: the richest, fullest garden in Emberbrook — harvest festival!',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, HELP_PANEL.x + 24, HELP_PANEL.y + 62 + i * 22, '14px ' + FONT, '#234d20');
  });
}

function drawCalendarPanel(ctx, state) {
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f2e6c9';
  rr(ctx, CALENDAR_PANEL.x, CALENDAR_PANEL.y, CALENDAR_PANEL.w, CALENDAR_PANEL.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#2f5d33';
  ctx.lineWidth = 3;
  rr(ctx, CALENDAR_PANEL.x, CALENDAR_PANEL.y, CALENDAR_PANEL.w, CALENDAR_PANEL.h, 14);
  ctx.stroke();
  text(ctx, 'The Gardener\'s Year — Season Calendar', CALENDAR_PANEL.x + 20, CALENDAR_PANEL.y + 28, 'bold 20px Georgia, serif', '#234d20');
  drawBarButton(ctx, CALENDAR_CLOSE, 'X');
  const season = seasonName(state);
  SEASONS.forEach((s, si) => {
    const y = CALENDAR_PANEL.y + 56 + si * 62;
    ctx.fillStyle = SEASON_COLORS[si];
    rr(ctx, CALENDAR_PANEL.x + 20, y, 110, 44, 8);
    ctx.fill();
    text(ctx, s, CALENDAR_PANEL.x + 75, y + 23, 'bold 16px ' + FONT, '#234d20', 'center');
    const lovers = CROPS.filter((c) => c.favourite === s).map((c) => c.name).join(', ');
    const loverText = lovers === '' ? 'No crop loves Winter — only hardy crops (Radish, Carrot, Cabbage) grow.' : 'Loves ' + s + ': ' + lovers;
    for (let d = 0; d < 10; d++) {
      const cx = CALENDAR_PANEL.x + 150 + d * 42;
      const isToday = s === season && d + 1 === seasonDay(state);
      ctx.fillStyle = isToday ? '#ffd94d' : '#fff';
      rr(ctx, cx, y, 36, 44, 6);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#2f5d33';
        ctx.lineWidth = 3;
        rr(ctx, cx, y, 36, 44, 6);
        ctx.stroke();
      }
      text(ctx, String(d + 1), cx + 18, y + 23, 'bold 14px ' + FONT, '#234d20', 'center');
    }
    text(ctx, loverText, CALENDAR_PANEL.x + 150, y + 56, '12px ' + FONT, '#5a6b3a');
  });
  text(ctx, 'Today: Day ' + state.day + ' — ' + season + ' ' + seasonDay(state) + ' of 10. Each season is 10 days; the year turns after Winter.', CALENDAR_PANEL.x + CALENDAR_PANEL.w / 2, CALENDAR_PANEL.y + CALENDAR_PANEL.h - 24, 'italic 13px Georgia, serif', '#7a4a21', 'center');
}

// --- cursor ------------------------------------------------------------------------

function drawCursorTool(ctx, state, now) {
  if (!state.mouse.inside) return;
  const x = state.mouse.x;
  const y = state.mouse.y;
  if (state.tool === 'water') {
    drawWateringCan(ctx, x + 8, y - 6, 0.9, -0.4);
  } else if (state.tool === 'plant') {
    const crop = cropById(state.selectedSeed);
    if (crop) drawMiniPlant(ctx, crop, 1, x, y, now);
  } else if (state.tool === 'harvest') {
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 13, y);
    ctx.lineTo(x + 13, y);
    ctx.stroke();
  } else if (state.tool === 'compost') {
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(x - 6, y, 5, 0, Math.PI * 2);
    ctx.arc(x + 5, y + 3, 5, 0, Math.PI * 2);
    ctx.arc(x + 2, y - 6, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.tool === 'shovel') {
    ctx.strokeStyle = '#8a8a8a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 10);
    ctx.lineTo(x + 6, y - 8);
    ctx.stroke();
    ctx.fillStyle = '#8a8a8a';
    ctx.beginPath();
    ctx.ellipse(x + 9, y - 11, 6, 8, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
