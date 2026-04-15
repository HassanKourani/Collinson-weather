/**
 * Unit tests for the scoring engine.
 *
 * Scorers are pure functions, so these are plain input-output assertions
 * with no mocks. Each test case is a realistic weather day, named after
 * the scenario it exercises, to keep failures self-explanatory.
 */

import { describe, expect, test } from 'bun:test';
import type { DailyWeather } from '../../../types/index.ts';
import { indoorSightseeingScorer } from '../indoorSightseeing.ts';
import { normalize, ratingFromScore } from '../normalize.ts';
import { outdoorSightseeingScorer } from '../outdoorSightseeing.ts';
import { rankDay, scorers } from '../index.ts';
import { skiScorer } from '../ski.ts';
import { surfScorer } from '../surf.ts';

function makeWeather(overrides: Partial<DailyWeather> = {}): DailyWeather {
  return {
    date: '2026-04-15',
    tempMax: 18,
    tempMin: 8,
    precipitationSum: 0,
    snowfallSum: 0,
    windSpeedMax: 10,
    uvIndexMax: 5,
    cloudCoverMean: 30,
    sunshineHours: 8,
    weatherCode: 0,
    waveHeightMax: null,
    ...overrides,
  };
}

describe('normalize', () => {
  const bands = { ideal: [10, 20] as [number, number], acceptable: [0, 30] as [number, number] };

  test('returns 1 inside the ideal band', () => {
    expect(normalize(15, bands)).toBe(1);
    expect(normalize(10, bands)).toBe(1);
    expect(normalize(20, bands)).toBe(1);
  });

  test('returns 0 outside the acceptable band', () => {
    expect(normalize(0, bands)).toBe(0);
    expect(normalize(-5, bands)).toBe(0);
    expect(normalize(30, bands)).toBe(0);
    expect(normalize(100, bands)).toBe(0);
  });

  test('interpolates linearly between acceptable and ideal', () => {
    expect(normalize(5, bands)).toBeCloseTo(0.5); // halfway between 0 and 10
    expect(normalize(25, bands)).toBeCloseTo(0.5); // halfway between 20 and 30
  });
});

describe('ratingFromScore', () => {
  test('buckets scores into the four ratings', () => {
    expect(ratingFromScore(95)).toBe('EXCELLENT');
    expect(ratingFromScore(80)).toBe('EXCELLENT');
    expect(ratingFromScore(60)).toBe('GOOD');
    expect(ratingFromScore(40)).toBe('FAIR');
    expect(ratingFromScore(39)).toBe('POOR');
    expect(ratingFromScore(0)).toBe('POOR');
  });
});

describe('skiScorer', () => {
  test('excellent on a cold snowy day', () => {
    const result = skiScorer.score(
      makeWeather({ snowfallSum: 15, tempMin: -5, tempMax: -1, windSpeedMax: 15, precipitationSum: 0 }),
    );
    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(result.rating).toBe('EXCELLENT');
    expect(result.reasons.join(' ')).toContain('Fresh snowfall');
  });

  test('poor on a warm dry day', () => {
    const result = skiScorer.score(
      makeWeather({ snowfallSum: 0, tempMin: 12, tempMax: 22, precipitationSum: 0 }),
    );
    expect(result.score).toBeLessThanOrEqual(30);
    expect(result.rating).toBe('POOR');
  });

  test('flags gale-force wind in reasons', () => {
    const result = skiScorer.score(
      makeWeather({ snowfallSum: 10, tempMin: -5, windSpeedMax: 55 }),
    );
    expect(result.reasons.some((r) => /wind/i.test(r))).toBe(true);
  });
});

describe('surfScorer', () => {
  test('excellent with prime wave height and moderate wind', () => {
    const result = surfScorer.score(
      makeWeather({ waveHeightMax: 1.6, windSpeedMax: 15, tempMax: 22 }),
    );
    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(result.rating).toBe('EXCELLENT');
  });

  test('caps at ~30 with a degradation reason when waveHeightMax is null', () => {
    const result = surfScorer.score(makeWeather({ waveHeightMax: null, windSpeedMax: 12 }));
    expect(result.score).toBeLessThanOrEqual(30);
    expect(result.reasons.some((r) => /ocean data/i.test(r))).toBe(true);
  });

  test('poor when seas are flat', () => {
    const result = surfScorer.score(
      makeWeather({ waveHeightMax: 0.1, windSpeedMax: 2 }),
    );
    expect(result.score).toBeLessThanOrEqual(30);
  });
});

describe('outdoorSightseeingScorer', () => {
  test('excellent on a mild sunny day with no rain', () => {
    const result = outdoorSightseeingScorer.score(
      makeWeather({ tempMax: 21, precipitationSum: 0, windSpeedMax: 8, sunshineHours: 10 }),
    );
    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(result.rating).toBe('EXCELLENT');
  });

  test('poor in heavy rain', () => {
    const result = outdoorSightseeingScorer.score(
      makeWeather({ precipitationSum: 25, tempMax: 10, windSpeedMax: 40, sunshineHours: 0 }),
    );
    expect(result.score).toBeLessThanOrEqual(30);
    expect(result.rating).toBe('POOR');
  });
});

describe('indoorSightseeingScorer', () => {
  test('stays at or above the floor (~45) on a perfect mild day', () => {
    const result = indoorSightseeingScorer.score(
      makeWeather({ tempMax: 22, precipitationSum: 0, windSpeedMax: 8 }),
    );
    expect(result.score).toBeGreaterThanOrEqual(40);
    // never POOR — there's always a museum
    expect(result.rating).not.toBe('POOR');
  });

  test('climbs into GOOD/EXCELLENT on a stormy day', () => {
    const result = indoorSightseeingScorer.score(
      makeWeather({ precipitationSum: 20, tempMax: 5, windSpeedMax: 45 }),
    );
    expect(result.score).toBeGreaterThanOrEqual(60);
    expect(result.reasons.join(' ').toLowerCase()).toMatch(/museum|indoor/);
  });

  test('not inverse of outdoor — both can be moderate-to-good on a mild day', () => {
    const w = makeWeather({ tempMax: 20, precipitationSum: 0 });
    const indoor = indoorSightseeingScorer.score(w).score;
    const outdoor = outdoorSightseeingScorer.score(w).score;
    expect(indoor + outdoor).toBeGreaterThan(100); // reject zero-sum
  });
});

describe('scoring orchestrator', () => {
  test('registers all four activities', () => {
    const activities = scorers.map((s) => s.activity).sort();
    expect(activities).toEqual([
      'INDOOR_SIGHTSEEING',
      'OUTDOOR_SIGHTSEEING',
      'SKIING',
      'SURFING',
    ]);
  });

  test('rankDay returns activities sorted by score desc', () => {
    const ranking = rankDay(
      makeWeather({ tempMax: 22, precipitationSum: 0, sunshineHours: 10 }),
    );
    const scoresInOrder = ranking.activities.map((a) => a.score);
    for (let i = 1; i < scoresInOrder.length; i++) {
      expect(scoresInOrder[i]).toBeLessThanOrEqual(scoresInOrder[i - 1]!);
    }
  });
});
