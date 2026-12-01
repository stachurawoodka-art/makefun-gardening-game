// Sunvale Garden — quests and goals. One job: the five goal cards, their live
// progress, and the gold reward when one completes.
import { CROP_BY_ID, isSeasonCrop, seasonOfDay } from './config.js';
import { logLine } from './state.js';

export const QUESTS = [
  {
    id: 'sprouts', name: 'First Sprouts', goal: 6, reward: 15,
    hint: 'Plant 6 crops',
    progress: (s) => s.stats.planted,
  },
  {
    id: 'rainmaker', name: 'Rainmaker', goal: 10, reward: 15,
    hint: 'Water 10 plots',
    progress: (s) => s.stats.watered,
  },
  {
    id: 'market', name: 'Market Day', goal: 8, reward: 20,
    hint: 'Sell 8 harvests',
    progress: (s) => s.stats.sold,
  },
  {
    id: 'bounty', name: "Season's Bounty", goal: 3, reward: 25,
    hint: 'Harvest 3 in-season crops',
    progress: (s) => s.stats.seasonHarvests || 0,
  },
  {
    id: 'orchard', name: 'Orchard Keeper', goal: 1, reward: 40,
    hint: 'Grow a Golden Apple Tree',
    progress: (s) => (s.plots.some((p) => p.cropId === 'apple' && p.progress >= 1) ? 1 : 0),
  },
];

export function trackHarvest(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (crop && isSeasonCrop(crop, seasonOfDay(state.dayIndex).id)) {
    state.stats.seasonHarvests = (state.stats.seasonHarvests || 0) + 1;
  }
}

export function checkQuests(state) {
  const newly = [];
  for (const quest of QUESTS) {
    if (state.questsDone[quest.id]) continue;
    if (quest.progress(state) >= quest.goal) {
      state.questsDone[quest.id] = true;
      state.gold += quest.reward;
      newly.push(quest);
      logLine(state, `Quest done: ${quest.name} (+${quest.reward}g)!`);
    }
  }
  return newly;
}

export function questsCompleted(state) {
  return QUESTS.filter((q) => state.questsDone[q.id]).length;
}
