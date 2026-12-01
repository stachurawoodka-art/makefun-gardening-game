// Sunvale Garden — crop rules. One job: planting, watering, daily growth, harvest
// and weeds/pests on a single plot, using only the numbers in config.js.
import {
  CROP_BY_ID, WATER_GAIN, isSeasonCrop, seasonFactor, seasonOfDay,
} from './config.js';
import { logLine } from './state.js';

export function cropOf(plot) {
  return plot.cropId ? CROP_BY_ID[plot.cropId] : null;
}

export function stageOf(plot) {
  if (!plot.cropId) return -1;
  if (plot.progress >= 1) return 3;
  if (plot.progress >= 0.66) return 2;
  if (plot.progress >= 0.33) return 1;
  return 0;
}

export function isMature(plot) {
  return plot.cropId !== null && plot.progress >= 1;
}

export function moistureFactor(plot) {
  if (plot.moisture >= 50) return 1;
  if (plot.moisture >= 25) return 0.6;
  return 0.25;
}

export function dailyGrowth(plot, seasonId) {
  const crop = cropOf(plot);
  if (!crop || plot.weed || plot.pest) return 0;
  let rate = (1 / crop.days) * moistureFactor(plot) * seasonFactor(crop, seasonId);
  if (plot.compost) rate *= 1.5;
  return rate;
}

export function plantPlot(state, index) {
  const plot = state.plots[index];
  const crop = CROP_BY_ID[state.selectedCrop];
  if (!crop) return false;
  if (plot.cropId) { logLine(state, 'That bed is already planted.'); return false; }
  if (plot.weed) { logLine(state, 'Clear the weed first (Shears).'); return false; }
  if ((state.seeds[crop.id] || 0) <= 0) { logLine(state, `No ${crop.name} seeds — buy some!`); return false; }
  state.seeds[crop.id] -= 1;
  plot.cropId = crop.id;
  plot.progress = 0;
  plot.justPlanted = 1;
  state.stats.planted += 1;
  logLine(state, `Planted ${crop.name}.`);
  return true;
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  plot.moisture = Math.min(100, plot.moisture + WATER_GAIN);
  plot.justWatered = 1;
  state.stats.watered += 1;
  logLine(state, `Watered bed ${plot.bed + 1} — soil soaked.`);
  return true;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (plot.weed) {
    plot.weed = false;
    state.stats.weedsCleared += 1;
    logLine(state, 'Weed pulled out.');
    return 'weed';
  }
  if (plot.pest) {
    plot.pest = false;
    state.stats.pestsCleared += 1;
    logLine(state, 'Aphids shooed away.');
    return 'pest';
  }
  if (!isMature(plot)) return null;
  const crop = cropOf(plot);
  let amount = crop.yield;
  if (isSeasonCrop(crop, seasonOfDay(state.dayIndex).id)) amount += 1;
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + amount;
  state.stats.harvested += amount;
  plot.justHarvested = 1;
  if (crop.perennial) {
    plot.progress = 0.5; // perennial regrows from a half-grown bush/tree
    logLine(state, `${crop.name} harvested +${amount} — it will regrow!`);
  } else {
    plot.cropId = null;
    plot.progress = 0;
    plot.compost = false;
    logLine(state, `${crop.name} harvested +${amount}.`);
  }
  return 'harvest';
}

export function applyCompost(state, index) {
  const plot = state.plots[index];
  if (!plot.cropId) { logLine(state, 'Compost needs a planted crop.'); return false; }
  if (plot.compost) { logLine(state, 'Already composted.'); return false; }
  if (state.compost <= 0) { logLine(state, 'Out of compost — buy more in the shop.'); return false; }
  state.compost -= 1;
  plot.compost = true;
  logLine(state, 'Compost added — grows 50% faster.');
  return true;
}

// Advance one plot by a full day: growth, drying, weed/pest pressure.
export function growPlotOneDay(state, plot, seasonId, weather) {
  plot.progress = Math.min(1, plot.progress + dailyGrowth(plot, seasonId));
  if (weather.id === 'rain') plot.moisture = Math.min(100, plot.moisture + 40);
  else plot.moisture = Math.max(0, plot.moisture - weather.dry);
  plot.justWatered = 0;
  plot.justPlanted = 0;
  plot.justHarvested = 0;
}
