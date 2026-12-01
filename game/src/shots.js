// Sunvale Garden — screenshot scenes. One job: stage the four ?shot= frames by
// playing the real rules forward from a fresh world with a fixed seed, so each
// frame is what a short real game looks like and the same seed always gives it.
import { CROPS } from './config.js';
import { resetState } from './state.js';
import { plantPlot, waterPlot, harvestPlot } from './crops.js';
import { endDay } from './weather.js';
import { checkQuests } from './quests.js';
import { sellHarvest } from './shop.js';
import { plotRects } from './render.js';

const SCENE_SEEDS = { spring: 11, summer: 22, autumn: 33, winter: 44 };

function plantPattern(state, entries) {
  for (const [plot, cropId] of entries) {
    state.selectedCrop = cropId;
    plantPlot(state, plot);
  }
}

function waterAll(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].cropId) waterPlot(state, i);
  }
}

function playDays(state, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(state);
    endDay(state);
    state.daySummary = null;
  }
}

// Advance the calendar with an empty garden (nothing planted, so no weeds).
function fastForward(state, days) {
  for (let d = 0; d < days; d += 1) {
    endDay(state);
    state.daySummary = null;
  }
}

// Harvest up to `count` ripe, weed-free, pest-free plots into the basket.
function harvestFirstRipe(state, count) {
  let done = 0;
  for (let i = 0; i < state.plots.length && done < count; i += 1) {
    const plot = state.plots[i];
    if (plot.cropId && plot.progress >= 1 && !plot.weed && !plot.pest) {
      harvestPlot(state, i);
      done += 1;
    }
  }
  return done;
}

function finishScene(state, cursorPlot) {
  state.started = true;
  state.daySummary = null;
  state.tool = 'can';
  state.selectedCrop = 'tomato';
  state.splash = 1;
  checkQuests(state);
  const rects = plotRects();
  const r = rects[cursorPlot];
  state.cursor = { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true };
  state.hoverPlot = cursorPlot;
}

function sceneSpring(state) {
  // Spring day 3: fast crops ripe, mid crops half-grown, slow crops sprouting.
  plantPattern(state, [
    [0, 'radish'], [1, 'chive'], [2, 'radish'], [3, 'lettuce'], [4, 'carrot'], [5, 'chive'],
    [6, 'lettuce'], [7, 'carrot'], [8, 'tomato'], [9, 'strawberry'], [10, 'sunflower'], [11, 'tomato'],
    [12, 'pumpkin'], [13, 'corn'], [14, 'pumpkin'], [15, 'corn'], [16, 'moonmelon'], [17, 'blueberry'],
    [18, 'radish'], [19, 'lettuce'], [20, 'carrot'], [21, 'chive'], [22, 'tomato'], [23, 'strawberry'],
  ]);
  playDays(state, 2);
  state.tool = 'shears';
  harvestFirstRipe(state, 2); // ripe crops into the basket
  state.tool = 'can';
  finishScene(state, 8);
}

function sceneSummer(state) {
  // Summer day 5: tomatoes and sunflowers ripe, basket already selling.
  fastForward(state, 7); // Summer day 1
  plantPattern(state, [
    [0, 'tomato'], [1, 'sunflower'], [2, 'tomato'], [3, 'strawberry'], [4, 'corn'], [5, 'tomato'],
    [6, 'sunflower'], [7, 'tomato'], [8, 'strawberry'], [9, 'corn'], [10, 'sunflower'], [11, 'tomato'],
    [12, 'corn'], [13, 'blueberry'], [14, 'corn'], [15, 'apple'], [16, 'blueberry'], [17, 'corn'],
    [18, 'tomato'], [19, 'sunflower'], [20, 'strawberry'], [21, 'corn'], [22, 'tomato'], [23, 'sunflower'],
  ]);
  playDays(state, 4);
  state.tool = 'shears';
  harvestFirstRipe(state, 3);
  state.tool = 'can';
  sellHarvest(state, 'tomato', 1); // sell one, keep the rest in the basket
  finishScene(state, 1);
}

function sceneAutumn(state) {
  // Autumn day 5, rain: pumpkins and corn ripe, rain watering everything.
  fastForward(state, 14); // Autumn day 1
  plantPattern(state, [
    [0, 'pumpkin'], [1, 'corn'], [2, 'moonmelon'], [3, 'pumpkin'], [4, 'corn'], [5, 'moonmelon'],
    [6, 'corn'], [7, 'pumpkin'], [8, 'blueberry'], [9, 'corn'], [10, 'pumpkin'], [11, 'moonmelon'],
    [12, 'radish'], [13, 'carrot'], [14, 'radish'], [15, 'carrot'], [16, 'apple'], [17, 'blueberry'],
    [18, 'pumpkin'], [19, 'corn'], [20, 'moonmelon'], [21, 'pumpkin'], [22, 'corn'], [23, 'apple'],
  ]);
  playDays(state, 4);
  state.tool = 'shears';
  harvestFirstRipe(state, 2); // ripe pumpkin + corn into the basket
  state.tool = 'can';
  state.weather = 'rain';
  state.weatherTomorrow = 'cloudy';
  finishScene(state, 2);
}

function sceneWinter(state) {
  // Winter day 6, snow: the orchard stands golden, basket full, quests done.
  fastForward(state, 14); // Autumn day 1
  plantPattern(state, [
    [0, 'apple'], [1, 'blueberry'], [2, 'apple'], [3, 'blueberry'], [4, 'apple'], [5, 'chive'],
    [6, 'blueberry'], [7, 'apple'], [8, 'chive'], [9, 'radish'], [10, 'blueberry'], [11, 'apple'],
    [12, 'apple'], [13, 'chive'], [14, 'blueberry'], [15, 'apple'], [16, 'radish'], [17, 'chive'],
    [18, 'blueberry'], [19, 'apple'], [20, 'chive'], [21, 'radish'], [22, 'apple'], [23, 'blueberry'],
  ]);
  playDays(state, 7); // Winter day 1: orchard mature
  playDays(state, 5); // Winter day 6
  state.tool = 'shears';
  harvestFirstRipe(state, 2);
  state.tool = 'can';
  sellHarvest(state, 'chive', 1); // sell one, keep the rest in the basket
  state.weather = 'snow';
  state.weatherTomorrow = 'snow';
  finishScene(state, 0);
}

const SCENES = { spring: sceneSpring, summer: sceneSummer, autumn: sceneAutumn, winter: sceneWinter };

/** Stage `state` for the named shot (spring/summer/autumn/winter; else spring). */
export function stageShot(name, state) {
  const key = SCENES[name] ? name : 'spring';
  resetState(state, SCENE_SEEDS[key]);
  // A mid-game seed pouch: the scenes plant a full garden, so they start
  // with a stocked pouch (the same seeds a player would have bought by then).
  for (const crop of CROPS) state.seeds[crop.id] = 40;
  state.gold = 200;
  state.compost = 10;
  SCENES[key](state);
  return key;
}

export function shotNames() {
  return Object.keys(SCENES);
}
