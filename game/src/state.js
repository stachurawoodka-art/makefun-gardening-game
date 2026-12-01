// Sunvale Garden — the game state. One job: create, reset and describe a fresh
// garden; every other module reads or mutates this one object.
import {
  BED_COUNT, BED_COLS, BED_ROWS, SEASON_DAYS, START_GOLD, START_SEEDS,
} from './config.js';
import { mulberry32 } from './rng.js';

export function emptyPlot() {
  return {
    cropId: null,
    progress: 0,
    moisture: 55,
    compost: false,
    weed: false,
    pest: false,
    justWatered: 0,
    justPlanted: 0,
    justHarvested: 0,
  };
}

export function createState(seed) {
  const plots = [];
  for (let bed = 0; bed < BED_COUNT; bed += 1) {
    for (let row = 0; row < BED_ROWS; row += 1) {
      for (let col = 0; col < BED_COLS; col += 1) {
        plots.push({ bed, row, col, ...emptyPlot() });
      }
    }
  }
  return {
    seed,
    rng: mulberry32(seed),
    dayIndex: 0, // 0 = Spring day 1; season = floor(dayIndex / 7) % 4
    gold: START_GOLD,
    seeds: { ...START_SEEDS },
    harvest: {},
    plots,
    tool: 'can',
    selectedCrop: 'radish',
    compost: 2,
    weather: 'sunny',
    weatherTomorrow: 'cloudy',
    market: {}, // cropId -> price multiplier, re-rolled each market week
    marketDay: 1,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, earned: 0, weedsCleared: 0, pestsCleared: 0 },
    questsDone: {},
    log: [],
    daySummary: null,
    timeOfDay: 0.25, // 0 dawn .. 1 dusk
    cursor: { x: 0, y: 0, inside: false },
    hoverPlot: -1,
    hoverSeed: -1,
    muted: false,
    started: false,
    over: false,
    splash: 0,
  };
}

export function resetState(state, seed) {
  const fresh = createState(seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  return state;
}

export function seasonDayCount(state) {
  return SEASON_DAYS;
}

export function totalPlanted(state) {
  return state.plots.filter((p) => p.cropId !== null).length;
}

export function totalMature(state) {
  return state.plots.filter((p) => p.cropId !== null && p.progress >= 1).length;
}

export function logLine(state, text) {
  state.log.unshift(text);
  if (state.log.length > 4) state.log.length = 4;
}
