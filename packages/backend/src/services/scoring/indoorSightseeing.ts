/**
 * Indoor sightseeing scorer.
 *
 * Design choice: indoor is NOT modelled as `100 - outdoorScore`. Museums
 * and galleries are always viable, so we give indoor a base floor and
 * independent positive drivers:
 *   - Rain → more appealing (positive)
 *   - Extreme temp (too hot / too cold outside) → more appealing (positive)
 *   - Strong wind → more appealing (positive)
 *
 * Result: on a perfect mild day outdoor might score 90 and indoor 50;
 * on a stormy day outdoor is 20 and indoor is 85. They are not a zero-sum pair.
 */

import type { DailyWeather } from '../../types/index.ts';
import { normalize, ratingFromScore } from './normalize.ts';
import type { ActivityScorer } from './types.ts';

const FLOOR = 45; // museums exist regardless of weather
const CEILING = 100;

export const indoorSightseeingScorer: ActivityScorer = {
  activity: 'INDOOR_SIGHTSEEING',

  score(w: DailyWeather) {
    const precip = w.precipitationSum ?? 0;
    const temp = w.tempMax ?? 15;
    const wind = w.windSpeedMax ?? 0;

    // Each driver contributes a "bonus" above the floor, 0..1
    const rainBonus = normalize(precip, {
      ideal: [3, 25],
      acceptable: [0, 50],
    });
    // Extreme temps on either side raise indoor appeal
    const extremeHot = normalize(temp, {
      ideal: [30, 45],
      acceptable: [22, 50],
    });
    const extremeCold = normalize(temp, {
      ideal: [-20, 2],
      acceptable: [-30, 10],
    });
    const tempBonus = Math.max(extremeHot, extremeCold);
    const windBonus = normalize(wind, {
      ideal: [25, 60],
      acceptable: [10, 100],
    });

    // Weighted bonus: rain is the biggest outdoor-deterrent, then temp, then wind.
    const bonus = 0.5 * rainBonus + 0.3 * tempBonus + 0.2 * windBonus;
    const score = Math.round(FLOOR + bonus * (CEILING - FLOOR));

    const reasons: string[] = [];
    if (precip > 5) reasons.push('Rainy day — perfect for museums');
    if (temp > 30) reasons.push('Too hot outside — step into the A/C');
    else if (temp < 2) reasons.push('Freezing outside — stay indoors');
    if (wind > 35) reasons.push('Strong winds — head indoors');
    if (reasons.length === 0) reasons.push('Indoor options are always a solid choice');

    return { score, rating: ratingFromScore(score), reasons };
  },
};
