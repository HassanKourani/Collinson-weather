import type { Activity, ActivityScore, DailyWeather } from '../../types/index.ts';

/**
 * Strategy-pattern contract for scoring an activity on a single day.
 * Each scorer is a pure function of DailyWeather, which makes them trivial
 * to unit-test and to compose in the orchestrator.
 *
 * Adding a new activity is exactly:
 *   1. Create a file implementing this interface.
 *   2. Add the exported scorer to the registry in `./index.ts`.
 *   3. Add the enum value to the GraphQL schema and the Activity union.
 */
export interface ActivityScorer {
  readonly activity: Activity;
  score(weather: DailyWeather): Omit<ActivityScore, 'activity'>;
}
