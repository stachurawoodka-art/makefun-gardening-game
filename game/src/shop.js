// Sunvale Garden — seed shop and harvest market. One job: buying seeds and
// compost, selling harvests at the week's market prices, and valuing the basket.
import { CROP_BY_ID, COMPOST_PRICE } from './config.js';
import { marketMultiplier } from './weather.js';
import { logLine } from './state.js';

export function sellPrice(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  return Math.max(1, Math.round(crop.sell * marketMultiplier(state, cropId)));
}

export function buySeed(state, cropId, count = 1) {
  const crop = CROP_BY_ID[cropId];
  const cost = crop.seed * count;
  if (state.gold < cost) { logLine(state, `Need ${cost}g for ${crop.name} seeds.`); return false; }
  state.gold -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + count;
  logLine(state, `Bought ${count}× ${crop.name} seed (${cost}g).`);
  return true;
}

export function buyCompost(state, count = 1) {
  const cost = COMPOST_PRICE * count;
  if (state.gold < cost) { logLine(state, `Need ${cost}g for compost.`); return false; }
  state.gold -= cost;
  state.compost += count;
  logLine(state, `Bought ${count}× compost (${cost}g).`);
  return true;
}

export function sellHarvest(state, cropId, count = 1) {
  const have = state.harvest[cropId] || 0;
  if (have < count) return 0;
  const gain = sellPrice(state, cropId) * count;
  state.harvest[cropId] = have - count;
  state.gold += gain;
  state.stats.sold += count;
  state.stats.earned += gain;
  logLine(state, `Sold ${count}× ${CROP_BY_ID[cropId].name} for ${gain}g.`);
  return gain;
}

export function sellAllHarvest(state) {
  let gain = 0;
  let count = 0;
  for (const cropId of Object.keys(state.harvest)) {
    const have = state.harvest[cropId] || 0;
    if (have <= 0) continue;
    gain += sellPrice(state, cropId) * have;
    count += have;
    state.harvest[cropId] = 0;
  }
  if (count === 0) { logLine(state, 'Basket is empty — nothing to sell.'); return 0; }
  state.gold += gain;
  state.stats.sold += count;
  state.stats.earned += gain;
  logLine(state, `Sold the whole basket: ${count} crops for ${gain}g!`);
  return gain;
}

export function basketValue(state) {
  let total = 0;
  for (const cropId of Object.keys(state.harvest)) {
    total += sellPrice(state, cropId) * (state.harvest[cropId] || 0);
  }
  return total;
}

export function basketCount(state) {
  return Object.values(state.harvest).reduce((sum, n) => sum + n, 0);
}
