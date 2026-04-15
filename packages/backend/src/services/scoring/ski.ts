/**
 * Skiing scorer.
 *
 * Drivers (weighted):
 *   0.45 snowfall — fresh snow is the dominant factor
 *   0.25 temperature — cold enough to hold snow, not painfully cold
 *   0.20 wind — moderate wind is tolerable; gale shuts lifts
 *   0.10 precipitation (rain) — penalises warm wet days that ruin the base
 *
 * Thresholds are for daily aggregates; a 4-day wet warm spell will score
 * low consistently, a cold snowy day scores high.
 */

import type { DailyWeather } from '../../types/index.ts';
import { normalize, ratingFromScore } from './normalize.ts';
import type { ActivityScorer } from './types.ts';

const WEIGHTS = { snow: 0.45, temp: 0.25, wind: 0.2, precip: 0.1 };

export const skiScorer: ActivityScorer = {
  activity: 'SKIING',

  score(w: DailyWeather) {
    const snowCm = w.snowfallSum ?? 0;
    const tempMin = w.tempMin ?? 10; // no data => assume warm, bad for ski
    const wind = w.windSpeedMax ?? 0;
    const rain = Math.max(0, (w.precipitationSum ?? 0) - snowCm * 10); // strip snow-equivalent

    const snowScore = normalize(snowCm, {
      ideal: [3, 30],
      acceptable: [0, 60],
    });
    const tempScore = normalize(tempMin, {
      ideal: [-8, -1],
      acceptable: [-20, 4],
    });
    const windScore = normalize(wind, {
      ideal: [0, 20],
      acceptable: [0, 55],
    });
    const precipScore = normalize(rain, {
      ideal: [0, 0],
      acceptable: [0, 10],
    });

    const raw =
      WEIGHTS.snow * snowScore +
      WEIGHTS.temp * tempScore +
      WEIGHTS.wind * windScore +
      WEIGHTS.precip * precipScore;
    const score = Math.round(raw * 100);

    const reasons: string[] = [];
    if (snowCm >= 3) reasons.push(`Fresh snowfall (${snowCm.toFixed(1)} cm)`);
    else if (snowCm === 0) reasons.push('No fresh snow forecast');
    if (tempMin > 4) reasons.push('Too warm to hold snow');
    else if (tempMin < -15) reasons.push('Bitterly cold — dress for it');
    if (wind > 40) reasons.push('High winds may close lifts');
    if (rain > 2) reasons.push('Rain expected — base conditions at risk');

    return { score, rating: ratingFromScore(score), reasons };
  },
};
