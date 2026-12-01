// Sunvale Garden — input. One job: translate mouse clicks and keys into game
// actions (pick seed/tool, use tool on a plot, buy, sell, end day, help, mute).
import {
  CROPS, TOOLS,
} from './config.js';
import {
  LAYOUT, harvestRowRects, plotRects, seedRowRects, toolRects,
} from './render.js';
import { harvestPlot, plantPlot, waterPlot, applyCompost } from './crops.js';
import { endDay, rollMarket } from './weather.js';
import { buyCompost, buySeed, sellAllHarvest } from './shop.js';
import { checkQuests, trackHarvest } from './quests.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function useToolOnPlot(state, audio, index) {
  const plot = state.plots[index];
  if (state.tool === 'trowel') {
    if (plantPlot(state, index)) {
      audio.plant();
      state.splash = 0;
    } else audio.error();
  } else if (state.tool === 'can') {
    waterPlot(state, index);
    state.splash = 1;
    audio.water();
  } else {
    const result = harvestPlot(state, index);
    if (result === 'harvest') {
      audio.harvest();
      trackHarvest(state, plot.cropId || '');
    } else if (result === 'weed' || result === 'pest') {
      audio.weed();
    } else {
      audio.error();
    }
  }
  checkQuests(state);
}

export function handleClick(state, audio, x, y, callbacks) {
  if (!state.started) {
    state.started = true;
    audio.unlock();
    return;
  }
  if (state.daySummary) {
    state.daySummary = null;
    return;
  }
  // End Day button (bottom bar)
  const b = LAYOUT.bottom;
  if (inside(x, y, { x: b.x + b.w - 190, y: b.y + 8, w: 178, h: 32 })) {
    endDay(state);
    audio.dayEnd();
    checkQuests(state);
    return;
  }
  // Seed rows: pick the seed; the + BUY chip buys one.
  const seeds = seedRowRects();
  for (let i = 0; i < seeds.length; i += 1) {
    if (!inside(x, y, seeds[i])) continue;
    const crop = CROPS[i];
    const buyChip = { x: seeds[i].x + seeds[i].w - 62, y: seeds[i].y + 6, w: 56, h: 21 };
    if (inside(x, y, buyChip)) {
      if (buySeed(state, crop.id, 1)) audio.coin();
      else audio.error();
    } else {
      state.selectedCrop = crop.id;
      state.tool = 'trowel';
      audio.plant();
    }
    return;
  }
  // Tool rows
  const tools = toolRects();
  for (let i = 0; i < tools.length; i += 1) {
    if (inside(x, y, tools[i])) {
      state.tool = TOOLS[i].id;
      audio.plant();
      return;
    }
  }
  // SELL ALL button (right panel, below the basket rows)
  const rows = harvestRowRects();
  const sellY = rows[11].y + rows[11].h + 10;
  if (inside(x, y, { x: LAYOUT.right.x + 8, y: sellY, w: LAYOUT.right.w - 16, h: 30 })) {
    if (sellAllHarvest(state) > 0) audio.coin();
    else audio.error();
    checkQuests(state);
    return;
  }
  // Plots
  const plots = plotRects();
  for (let i = 0; i < plots.length; i += 1) {
    if (inside(x, y, plots[i])) {
      useToolOnPlot(state, audio, i);
      return;
    }
  }
  if (callbacks && callbacks.onBackgroundClick) callbacks.onBackgroundClick();
}

export function handleKey(state, audio, key, callbacks) {
  const k = key.toLowerCase();
  if (!state.started) {
    state.started = true;
    audio.unlock();
    return false;
  }
  if (state.daySummary) {
    if (k === ' ' || k === 'enter') state.daySummary = null;
    return false;
  }
  if (k === 'h') return true; // toggle help (handled by main.js)
  if (k === ' ') {
    endDay(state);
    audio.dayEnd();
    checkQuests(state);
    return false;
  }
  if (k === '1' || k === '2' || k === '3') {
    state.tool = TOOLS[Number(k) - 1].id;
    return false;
  }
  if (k === 'q' || k === 'w') {
    const idx = CROPS.findIndex((c) => c.id === state.selectedCrop);
    const next = (idx + (k === 'q' ? CROPS.length - 1 : 1)) % CROPS.length;
    state.selectedCrop = CROPS[next].id;
    return false;
  }
  if (k === 'b') {
    if (buySeed(state, state.selectedCrop, 1)) audio.coin();
    else audio.error();
    return false;
  }
  if (k === 'c') {
    if (state.hoverPlot >= 0) {
      if (applyCompost(state, state.hoverPlot)) audio.plant();
      else audio.error();
    }
    return false;
  }
  if (k === 's') {
    if (sellAllHarvest(state) > 0) audio.coin();
    else audio.error();
    checkQuests(state);
    return false;
  }
  if (k === 'm') {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    return false;
  }
  if (callbacks && callbacks.onKey) callbacks.onKey(k);
  return false;
}

export function handleMove(state, x, y) {
  state.cursor.x = x;
  state.cursor.y = y;
  state.cursor.inside = true;
  const plots = plotRects();
  state.hoverPlot = -1;
  for (let i = 0; i < plots.length; i += 1) {
    if (inside(x, y, plots[i])) {
      state.hoverPlot = i;
      break;
    }
  }
}

export function initMarket(state) {
  rollMarket(state);
}
