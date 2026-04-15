/**
 * Scoring orchestrator — the centrepiece of the domain layer.
 *
 * Registers every ActivityScorer in a single array. Adding a new activity
 * is a matter of adding one import and one entry; no conditional logic
 * needs to change here or in the resolvers.
 */

import type {
  ActivityScore,
  DailyActivityRanking,
  DailyWeather,
} from '../../types/index.ts';
import { indoorSightseeingScorer } from './indoorSightseeing.ts';
import { outdoorSightseeingScorer } from './outdoorSightseeing.ts';
import { skiScorer } from './ski.ts';
import { surfScorer } from './surf.ts';
import type { ActivityScorer } from './types.ts';

export const scorers: ActivityScorer[] = [
  skiScorer,
  surfScorer,
  outdoorSightseeingScorer,
  indoorSightseeingScorer,
];

export function rankDay(weather: DailyWeather): DailyActivityRanking {
  const activities: ActivityScore[] = scorers
    .map((s) => ({ activity: s.activity, ...s.score(weather) }))
    .sort((a, b) => b.score - a.score);

  return { date: weather.date, weather, activities };
}

export function rankWeek(days: DailyWeather[]): DailyActivityRanking[] {
  return days.map(rankDay);
}

export type { ActivityScorer } from './types.ts';
