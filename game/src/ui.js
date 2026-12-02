// ui.js — where everything sits on the 1280x720 screen: layout boxes and hit tests.
// One clear job: geometry. The renderer draws inside these boxes; input clicks inside them.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const TOP_BAR = { x: 0, y: 0, w: 1280, h: 54 };
export const LEFT_PANEL = { x: 0, y: 54, w: 232, h: 606 };
export const GARDEN_AREA = { x: 232, y: 54, w: 792, h: 606 };
export const RIGHT_PANEL = { x: 1024, y: 54, w: 256, h: 606 };
export const BOTTOM_BAR = { x: 0, y: 660, w: 1280, h: 60 };

// Garden beds: 3x3 plots centred in the garden area, with a weather strip above.
export const PLOT_W = 216;
export const PLOT_H = 148;
export const PLOT_GAP_X = 22;
export const PLOT_GAP_Y = 18;
export const PLOT_ORIGIN_X = GARDEN_AREA.x + (GARDEN_AREA.w - (3 * PLOT_W + 2 * PLOT_GAP_X)) / 2;
export const PLOT_ORIGIN_Y = GARDEN_AREA.y + 64;

export function plotRect(index) {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return {
    x: PLOT_ORIGIN_X + col * (PLOT_W + PLOT_GAP_X),
    y: PLOT_ORIGIN_Y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAt(x, y) {
  for (let i = 0; i < 9; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function inside(box, x, y) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

// Seed cards in the left panel: 2 columns, 6 rows.
export function seedCardRect(i) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  return { x: LEFT_PANEL.x + 10 + col * 108, y: LEFT_PANEL.y + 86 + row * 78, w: 104, h: 70 };
}

export function seedCardAt(x, y) {
  for (let i = 0; i < 12; i++) {
    if (inside(seedCardRect(i), x, y)) return i;
  }
  return -1;
}

// Tool buttons in the bottom bar.
export const TOOLS = [
  { id: 'plant', key: '1', name: 'Trowel', desc: 'Plant seed' },
  { id: 'water', key: '2', name: 'Watering Can', desc: 'Water a bed' },
  { id: 'harvest', key: '3', name: 'Basket', desc: 'Harvest ripe crops' },
  { id: 'compost', key: '4', name: 'Compost', desc: '+1 yield (3 coins)' },
  { id: 'shovel', key: '5', name: 'Shovel', desc: 'Clear a bed' },
];

export function toolButtonRect(i) {
  return { x: 250 + i * 118, y: BOTTOM_BAR.y + 8, w: 110, h: 44 };
}

export function toolButtonAt(x, y) {
  for (let i = 0; i < TOOLS.length; i++) {
    if (inside(toolButtonRect(i), x, y)) return i;
  }
  return -1;
}

// Top-bar buttons.
export const END_DAY_BUTTON = { x: 1064, y: 8, w: 96, h: 38 };
export const SHOP_BUTTON = { x: 968, y: 8, w: 88, h: 38 };
export const HELP_BUTTON = { x: 1152, y: 8, w: 40, h: 38 };
export const SOUND_BUTTON = { x: 1200, y: 8, w: 56, h: 38 };

// Right panel sections.
export const CALENDAR_BOX = { x: RIGHT_PANEL.x + 10, y: RIGHT_PANEL.y + 30, w: 236, h: 128 };
export const HARVEST_BOX = { x: RIGHT_PANEL.x + 10, y: RIGHT_PANEL.y + 196, w: 236, h: 140 };
export const QUEST_BOX = { x: RIGHT_PANEL.x + 10, y: RIGHT_PANEL.y + 396, w: 236, h: 118 };
export const SELL_BUTTON = { x: RIGHT_PANEL.x + 10, y: RIGHT_PANEL.y + 342, w: 236, h: 30 };

// Shop overlay panel (centred over the garden).
export const SHOP_PANEL = { x: 340, y: 100, w: 600, h: 500 };
export const SHOP_CLOSE = { x: SHOP_PANEL.x + SHOP_PANEL.w - 44, y: SHOP_PANEL.y + 10, w: 34, h: 28 };

export function shopRowRect(i) {
  return { x: SHOP_PANEL.x + 16, y: SHOP_PANEL.y + 52 + i * 34, w: SHOP_PANEL.w - 32, h: 30 };
}

// Buy buttons sit at the right end of each shop row.
export function shopBuy1Rect(i) {
  const r = shopRowRect(i);
  return { x: r.x + r.w - 128, y: r.y + 3, w: 58, h: 24 };
}

export function shopBuy5Rect(i) {
  const r = shopRowRect(i);
  return { x: r.x + r.w - 64, y: r.y + 3, w: 58, h: 24 };
}

// Summary overlay (after End Day) and help overlay.
export const SUMMARY_PANEL = { x: 390, y: 170, w: 500, h: 300 };
export const SUMMARY_BUTTON = { x: SUMMARY_PANEL.x + 170, y: SUMMARY_PANEL.y + 240, w: 160, h: 40 };
export const HELP_PANEL = { x: 330, y: 90, w: 620, h: 520 };
export const HELP_CLOSE = { x: HELP_PANEL.x + HELP_PANEL.w - 44, y: HELP_PANEL.y + 10, w: 34, h: 28 };
export const CALENDAR_PANEL = { x: 330, y: 110, w: 620, h: 470 };
export const CALENDAR_CLOSE = { x: CALENDAR_PANEL.x + CALENDAR_PANEL.w - 44, y: CALENDAR_PANEL.y + 10, w: 34, h: 28 };

// Gardener Bramble stands at the garden's left edge.
export const BRAMBLE = { x: GARDEN_AREA.x + 18, y: GARDEN_AREA.y + 470 };
