// Sunvale Garden — weather, seasons and the day cycle. One job: pick tomorrow's
// weather, roll the market week, and run the end-of-day step for the whole garden.
import {
  CROPS, MARKET_WEEK_DAYS, WEATHERS, seasonOfDay,
} from './config.js';
import { growPlotOneDay } from './crops.js';
import { logLine, totalMature } from './state.js';
import { pickWeighted } from './rng.js';

function weatherTable(seasonId) {
  if (seasonId === 'winter') {
    return [
      { value: 'snow', weight: 5 }, { value: 'cloudy', weight: 3 },
      { value: 'sunny', weight: 2 },
    ];
  }
  if (seasonId === 'summer') {
    return [
      { value: 'sunny', weight: 5 }, { value: 'heat', weight: 2 },
      { value: 'cloudy', weight: 2 }, { value: 'rain', weight: 2 },
    ];
  }
  if (seasonId === 'autumn') {
    return [
      { value: 'rain', weight: 4 }, { value: 'cloudy', weight: 3 },
      { value: 'sunny', weight: 2 },
    ];
  }
  return [
    { value: 'sunny', weight: 4 }, { value: 'rain', weight: 3 },
    { value: 'cloudy', weight: 3 },
  ];
}

export function weatherById(id) {
  return WEATHERS.find((w) => w.id === id) || WEATHERS[0];
}

export function rollMarket(state) {
  state.market = {};
  // Every crop gets a weekly multiplier between 0.8x and 1.3x.
  for (const crop of CROPS) {
    state.market[crop.id] = 0.8 + state.rng() * 0.5;
  }
  state.marketDay = 1;
}

export function rollWeather(state) {
  const season = seasonOfDay(state.dayIndex + 1);
  state.weather = state.weatherTomorrow;
  state.weatherTomorrow = pickWeighted(state.rng, weatherTable(season.id));
}

export function endDay(state) {
  const season = seasonOfDay(state.dayIndex);
  const weather = weatherById(state.weather);
  const matureBefore = totalMature(state);
  for (const plot of state.plots) {
    if (plot.cropId) growPlotOneDay(state, plot, season.id, weather);
    // Weeds and aphids creep in overnight on planted beds, more in warm wet weather.
    if (plot.cropId && !plot.weed && state.rng() < (weather.id === 'rain' ? 0.09 : 0.05)) plot.weed = true;
    if (plot.cropId && !plot.pest && state.rng() < 0.04) plot.pest = true;
  }
  const matured = totalMature(state) - matureBefore;
  const seasonChanged = seasonOfDay(state.dayIndex + 1).id !== season.id;
  state.dayIndex += 1;
  state.marketDay += 1;
  if (state.marketDay > MARKET_WEEK_DAYS) rollMarket(state);
  rollWeather(state);
  state.timeOfDay = 0.25;
  const next = seasonOfDay(state.dayIndex);
  state.daySummary = {
    day: state.dayIndex + 1,
    season: next.name,
    weather: weatherById(state.weather).name,
    matured,
    seasonChanged,
    tip: seasonChanged
      ? `${next.name} begins — ${next.id === 'winter' ? 'slow growth; snow waters lightly' : 'new season crops pay best now!'}`
      : weather.id === 'rain' ? 'Rain soaked every bed for free.' : 'A new morning in Sunvale.',
  };
  logLine(state, `Day ${state.dayIndex + 1} — ${next.name}. ${state.daySummary.tip}`);
  return state.daySummary;
}

export function seasonName(state) {
  return seasonOfDay(state.dayIndex).name;
}

export function seasonColor(state) {
  return seasonOfDay(state.dayIndex).color;
}

export function marketMultiplier(state, cropId) {
  return state.market[cropId] || 1;
}
