// Sunvale Garden — crop, season and tuning data. One job: the numbers that define
// every plant, season and price in the game. Nothing here draws or mutates state.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'SPR', color: '#7ec850', days: 7, icon: '🌱' },
  { id: 'summer', name: 'Summer', short: 'SUM', color: '#f2b234', days: 7, icon: '☀️' },
  { id: 'autumn', name: 'Autumn', short: 'AUT', color: '#e07b39', days: 7, icon: '🍂' },
  { id: 'winter', name: 'Winter', short: 'WIN', color: '#7fb2e5', days: 7, icon: '❄️' },
];

export const SEASON_DAYS = 7;
export const YEAR_DAYS = 28;

// growth: 0 sprout, 1 growing, 2 budding, 3 mature. stages shown per crop.
export const CROPS = [
  { id: 'chive', name: 'Chive Sprout', days: 1, seasons: ['spring', 'summer', 'autumn', 'winter'], seed: 3, sell: 6, yield: 2, perennial: false, leaf: '#4da34d', fruit: '#8fd694', blurb: 'Fast herb, grows anywhere' },
  { id: 'radish', name: 'Radish', days: 1, seasons: ['spring', 'autumn'], seed: 4, sell: 9, yield: 2, perennial: false, leaf: '#3f9e4d', fruit: '#e84a5f', blurb: 'Crisp root, spring & autumn' },
  { id: 'lettuce', name: 'Lettuce', days: 2, seasons: ['spring', 'summer'], seed: 5, sell: 12, yield: 1, perennial: false, leaf: '#7ec850', fruit: '#a8e063', blurb: 'Leafy green, loves mild sun' },
  { id: 'carrot', name: 'Carrot', days: 2, seasons: ['spring', 'autumn'], seed: 6, sell: 14, yield: 2, perennial: false, leaf: '#2f8f3a', fruit: '#ff8c42', blurb: 'Sweet root, two a bed' },
  { id: 'tomato', name: 'Tomato', days: 3, seasons: ['summer'], seed: 8, sell: 22, yield: 2, perennial: false, leaf: '#2e7d32', fruit: '#e53935', blurb: 'Summer star, heavy yielder' },
  { id: 'sunflower', name: 'Sunflower', days: 3, seasons: ['summer'], seed: 7, sell: 20, yield: 1, perennial: false, leaf: '#43a047', fruit: '#ffd54f', blurb: 'Tall golden face, summer only' },
  { id: 'strawberry', name: 'Strawberry', days: 3, seasons: ['spring', 'summer'], seed: 10, sell: 26, yield: 2, perennial: false, leaf: '#388e3c', fruit: '#f06292', blurb: 'Sweet berries, two harvests' },
  { id: 'pumpkin', name: 'Pumpkin', days: 4, seasons: ['autumn'], seed: 12, sell: 38, yield: 1, perennial: false, leaf: '#558b2f', fruit: '#fb8c00', blurb: 'Autumn giant, slow but rich' },
  { id: 'corn', name: 'Corn', days: 4, seasons: ['summer', 'autumn'], seed: 11, sell: 34, yield: 2, perennial: false, leaf: '#7cb342', fruit: '#ffee58', blurb: 'Tall stalks, golden cobs' },
  { id: 'blueberry', name: 'Blueberry Bush', days: 5, seasons: ['summer', 'autumn'], seed: 18, sell: 55, yield: 3, perennial: true, leaf: '#33691e', fruit: '#5c6bc0', blurb: 'Perennial bush, keeps giving' },
  { id: 'moonmelon', name: 'Moonmelon', days: 5, seasons: ['autumn'], seed: 16, sell: 52, yield: 1, perennial: false, leaf: '#00695c', fruit: '#b2dfdb', blurb: 'Pale autumn melon, rare' },
  { id: 'apple', name: 'Golden Apple Tree', days: 6, seasons: ['spring', 'summer', 'autumn', 'winter'], seed: 25, sell: 80, yield: 2, perennial: true, leaf: '#2e7d32', fruit: '#ffc107', blurb: 'Perennial tree, the big prize' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = [
  { id: 'trowel', name: 'Trowel', key: '1', verb: 'Plant', blurb: 'Plant the selected seed' },
  { id: 'can', name: 'Watering Can', key: '2', verb: 'Water', blurb: 'Soak the soil (+45 moisture)' },
  { id: 'shears', name: 'Shears', key: '3', verb: 'Harvest', blurb: 'Harvest ripe crops, clear weeds' },
];

export const BED_ROWS = 2;
export const BED_COLS = 3;
export const BED_COUNT = 4;
export const PLOT_COUNT = BED_ROWS * BED_COLS * BED_COUNT;

export const START_GOLD = 40;
export const START_SEEDS = { chive: 4, radish: 3, lettuce: 2, carrot: 2 };
export const COMPOST_PRICE = 6;
export const WATER_GAIN = 45;
export const MOISTURE_DRY_SUNNY = 25;
export const MOISTURE_DRY_CLOUDY = 15;
export const MOISTURE_RAIN = 40;

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: '☀️', dry: MOISTURE_DRY_SUNNY },
  { id: 'cloudy', name: 'Cloudy', icon: '⛅', dry: MOISTURE_DRY_CLOUDY },
  { id: 'rain', name: 'Rain', icon: '🌧️', dry: -MOISTURE_RAIN },
  { id: 'heat', name: 'Heatwave', icon: '🔥', dry: 40 },
  { id: 'snow', name: 'Snow', icon: '❄️', dry: 5 },
];

export const MARKET_WEEK_DAYS = 7;

export function seasonOfDay(dayIndex) {
  return SEASONS[Math.floor(dayIndex / SEASON_DAYS) % 4];
}

export function dayInSeason(dayIndex) {
  return (dayIndex % SEASON_DAYS) + 1;
}

export function seasonFactor(crop, seasonId) {
  if (crop.seasons.includes(seasonId)) return 1;
  return 0.45;
}

export function isSeasonCrop(crop, seasonId) {
  return crop.seasons.includes(seasonId);
}
