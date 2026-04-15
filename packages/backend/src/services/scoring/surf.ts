/**
 * Surfing scorer.
 *
 * Drivers:
 *   0.65 wave height  — the dominant factor
 *   0.25 wind         — too calm = mush, too strong = blown out
 *   0.10 temperature  — mild boost for warmer days
 *
 * Degraded mode: if `waveHeightMax` is null (inland location or marine
 * API failure), we cannot produce a meaningful surf score. We cap at 30,
 * surface the reason to the client, and weight the remaining drivers so
 * the output still varies day-to-day.
 */

import type { DailyWeather } from '../../types/index.ts';
import { normalize, ratingFromScore } from './normalize.ts';
import type { ActivityScorer } from './types.ts';

const WEIGHTS = { wave: 0.65, wind: 0.25, temp: 0.1 };
const DEGRADED_CAP = 30;

export const surfScorer: ActivityScorer = {
  activity: 'SURFING',

  score(w: DailyWeather) {
    const wind = w.windSpeedMax ?? 0;
    const temp = w.tempMax ?? 15;

    const windScore = normalize(wind, {
      ideal: [8, 22],
      acceptable: [0, 45],
    });
    const tempScore = normalize(temp, {
      ideal: [18, 28],
      acceptable: [5, 38],
    });

    if (w.waveHeightMax === null) {
      // Degraded: no marine data. Use wind + temp only and cap.
      const raw = (windScore * 0.7 + tempScore * 0.3) * DEGRADED_CAP;
      const score = Math.round(raw);
      return {
        score,
        rating: ratingFromScore(score),
        reasons: [
          'No ocean data available for this location — likely inland',
          wind > 30 ? 'Winds too strong regardless' : 'Showing wind/temp only',
        ],
      };
    }

    const waveScore = normalize(w.waveHeightMax, {
      ideal: [1.0, 2.5],
      acceptable: [0.3, 4.5],
    });

    const raw =
      WEIGHTS.wave * waveScore +
      WEIGHTS.wind * windScore +
      WEIGHTS.temp * tempScore;
    const score = Math.round(raw * 100);

    const reasons: string[] = [];
    reasons.push(`Wave height ${w.waveHeightMax.toFixed(1)} m`);
    if (w.waveHeightMax < 0.3) reasons.push('Flat — no surf to be had');
    else if (w.waveHeightMax > 4) reasons.push('Heavy swell — experts only');
    if (wind < 5) reasons.push('Barely any wind');
    else if (wind > 30) reasons.push('Strong wind likely blowing out the lineup');
    if (temp < 10) reasons.push('Cold water day — bring a thick wetsuit');

    return { score, rating: ratingFromScore(score), reasons };
  },
};
