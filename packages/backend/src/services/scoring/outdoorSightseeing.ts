/**
 * Outdoor sightseeing scorer.
 *
 * Optimised for walking around a city, parks, viewpoints.
 *
 * Drivers:
 *   0.35 precipitation — rain is the biggest killer of outdoor plans
 *   0.30 temperature   — mild temperatures are most comfortable for walking
 *   0.20 wind          — strong wind makes sightseeing unpleasant
 *   0.15 sunshine      — sunny hours lift the experience
 */

import type { DailyWeather } from '../../types/index.ts';
import { normalize, ratingFromScore } from './normalize.ts';
import type { ActivityScorer } from './types.ts';

const WEIGHTS = { precip: 0.35, temp: 0.3, wind: 0.2, sun: 0.15 };

export const outdoorSightseeingScorer: ActivityScorer = {
  activity: 'OUTDOOR_SIGHTSEEING',

  score(w: DailyWeather) {
    const precip = w.precipitationSum ?? 0;
    const temp = w.tempMax ?? 15;
    const wind = w.windSpeedMax ?? 0;
    const sun = w.sunshineHours ?? 0;

    const precipScore = normalize(precip, {
      ideal: [0, 0.5],
      acceptable: [0, 10],
    });
    const tempScore = normalize(temp, {
      ideal: [17, 25],
      acceptable: [5, 33],
    });
    const windScore = normalize(wind, {
      ideal: [0, 15],
      acceptable: [0, 40],
    });
    const sunScore = normalize(sun, {
      ideal: [5, 12],
      acceptable: [0, 14],
    });

    const raw =
      WEIGHTS.precip * precipScore +
      WEIGHTS.temp * tempScore +
      WEIGHTS.wind * windScore +
      WEIGHTS.sun * sunScore;
    const score = Math.round(raw * 100);

    const reasons: string[] = [];
    if (precip < 0.5) reasons.push('Dry skies expected');
    else if (precip > 5) reasons.push(`Heavy rain (${precip.toFixed(1)} mm)`);
    if (temp >= 17 && temp <= 25) reasons.push('Comfortable temperatures');
    else if (temp > 30) reasons.push('Hot day — seek shade');
    else if (temp < 5) reasons.push('Cold for outdoor walking');
    if (wind > 30) reasons.push('Breezy enough to be annoying');
    if (sun >= 5) reasons.push(`${sun.toFixed(1)} hours of sunshine`);

    return { score, rating: ratingFromScore(score), reasons };
  },
};
