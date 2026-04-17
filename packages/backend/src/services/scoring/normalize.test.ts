import { test, expect, describe } from 'bun:test';
import { normalize, ratingFromScore } from './normalize';
import type { NormalizeBands } from './normalize';

// Reusable band: ideal [20, 30], acceptable [10, 40]
const bands: NormalizeBands = { ideal: [20, 30], acceptable: [10, 40] };

describe('normalize', () => {
  // ── Ideal band (returns 1) ──────────────────────────────────

  test('returns 1 at ideal low boundary', () => {
    expect(normalize(20, bands)).toBe(1);
  });

  test('returns 1 at ideal high boundary', () => {
    expect(normalize(30, bands)).toBe(1);
  });

  test('returns 1 in the middle of ideal band', () => {
    expect(normalize(25, bands)).toBe(1);
  });

  // ── Outside acceptable band (returns 0) ─────────────────────

  test('returns 0 at acceptable low boundary', () => {
    expect(normalize(10, bands)).toBe(0);
  });

  test('returns 0 at acceptable high boundary', () => {
    expect(normalize(40, bands)).toBe(0);
  });

  test('returns 0 well below acceptable low', () => {
    expect(normalize(0, bands)).toBe(0);
  });

  test('returns 0 well above acceptable high', () => {
    expect(normalize(100, bands)).toBe(0);
  });

  test('returns 0 for negative values below acceptable', () => {
    expect(normalize(-5, bands)).toBe(0);
  });

  // ── Lower interpolation (accLo → idealLo) ──────────────────

  test('interpolates linearly at midpoint of lower ramp', () => {
    // midpoint between accLo=10 and idealLo=20 → 15 → 0.5
    expect(normalize(15, bands)).toBe(0.5);
  });

  test('interpolates at 25% of lower ramp', () => {
    // 12.5 is 25% between 10 and 20 → 0.25
    expect(normalize(12.5, bands)).toBeCloseTo(0.25);
  });

  test('interpolates at 75% of lower ramp', () => {
    // 17.5 is 75% between 10 and 20 → 0.75
    expect(normalize(17.5, bands)).toBeCloseTo(0.75);
  });

  test('approaches 0 just above acceptable low', () => {
    expect(normalize(10.01, bands)).toBeCloseTo(0.001, 3);
  });

  test('approaches 1 just below ideal low', () => {
    expect(normalize(19.99, bands)).toBeCloseTo(0.999, 3);
  });

  // ── Upper interpolation (idealHi → accHi) ──────────────────

  test('interpolates linearly at midpoint of upper ramp', () => {
    // midpoint between idealHi=30 and accHi=40 → 35 → 0.5
    expect(normalize(35, bands)).toBe(0.5);
  });

  test('interpolates at 25% of upper ramp', () => {
    // 32.5 → 75% remaining → 0.75
    expect(normalize(32.5, bands)).toBeCloseTo(0.75);
  });

  test('interpolates at 75% of upper ramp', () => {
    // 37.5 → 25% remaining → 0.25
    expect(normalize(37.5, bands)).toBeCloseTo(0.25);
  });

  test('approaches 1 just above ideal high', () => {
    expect(normalize(30.01, bands)).toBeCloseTo(0.999, 3);
  });

  test('approaches 0 just below acceptable high', () => {
    expect(normalize(39.99, bands)).toBeCloseTo(0.001, 3);
  });

  // ── Asymmetric bands ────────────────────────────────────────

  test('handles asymmetric ramp widths correctly', () => {
    // Lower ramp: 0→10 (width 10), Upper ramp: 20→50 (width 30)
    const asymmetric: NormalizeBands = { ideal: [10, 20], acceptable: [0, 50] };

    // Lower midpoint: 5 → 0.5
    expect(normalize(5, asymmetric)).toBe(0.5);
    // Upper midpoint: 35 → 0.5
    expect(normalize(35, asymmetric)).toBe(0.5);
    // 40 is 2/3 through upper ramp → 1/3 remaining → 0.333
    expect(normalize(40, asymmetric)).toBeCloseTo(1 / 3, 5);
  });

  // ── Degenerate / edge-case bands ────────────────────────────

  test('works with zero-width ideal band (single ideal point)', () => {
    const point: NormalizeBands = { ideal: [25, 25], acceptable: [20, 30] };
    expect(normalize(25, point)).toBe(1);
    expect(normalize(22.5, point)).toBe(0.5);
    expect(normalize(27.5, point)).toBe(0.5);
    expect(normalize(20, point)).toBe(0);
    expect(normalize(30, point)).toBe(0);
  });

  test('works with ideal band touching acceptable low', () => {
    // No lower ramp: ideal starts at acceptable low
    const noLower: NormalizeBands = { ideal: [10, 30], acceptable: [10, 40] };
    expect(normalize(10, noLower)).toBe(1); // ideal takes priority
    expect(normalize(35, noLower)).toBe(0.5);
    expect(normalize(5, noLower)).toBe(0);
  });

  test('works with ideal band touching acceptable high', () => {
    // No upper ramp: ideal ends at acceptable high
    const noUpper: NormalizeBands = { ideal: [20, 40], acceptable: [10, 40] };
    expect(normalize(40, noUpper)).toBe(1); // ideal takes priority
    expect(normalize(15, noUpper)).toBe(0.5);
    expect(normalize(45, noUpper)).toBe(0);
  });

  test('works with very large values', () => {
    const wide: NormalizeBands = { ideal: [1000, 2000], acceptable: [0, 3000] };
    expect(normalize(1500, wide)).toBe(1);
    expect(normalize(500, wide)).toBe(0.5);
    expect(normalize(2500, wide)).toBe(0.5);
  });

  test('works with fractional band boundaries', () => {
    const frac: NormalizeBands = { ideal: [0.2, 0.8], acceptable: [0, 1] };
    expect(normalize(0.5, frac)).toBe(1);
    expect(normalize(0.1, frac)).toBeCloseTo(0.5);
    expect(normalize(0.9, frac)).toBeCloseTo(0.5);
    expect(normalize(0, frac)).toBe(0);
    expect(normalize(1, frac)).toBe(0);
  });
});

describe('ratingFromScore', () => {
  // ── Boundary values ─────────────────────────────────────────

  test('returns EXCELLENT at exactly 80', () => {
    expect(ratingFromScore(80)).toBe('EXCELLENT');
  });

  test('returns GOOD at exactly 60', () => {
    expect(ratingFromScore(60)).toBe('GOOD');
  });

  test('returns FAIR at exactly 40', () => {
    expect(ratingFromScore(40)).toBe('FAIR');
  });

  test('returns POOR below 40', () => {
    expect(ratingFromScore(39)).toBe('POOR');
  });

  // ── Within each bucket ──────────────────────────────────────

  test('returns EXCELLENT for score 100', () => {
    expect(ratingFromScore(100)).toBe('EXCELLENT');
  });

  test('returns EXCELLENT for score 95', () => {
    expect(ratingFromScore(95)).toBe('EXCELLENT');
  });

  test('returns GOOD for score 70', () => {
    expect(ratingFromScore(70)).toBe('GOOD');
  });

  test('returns GOOD for score 79', () => {
    expect(ratingFromScore(79)).toBe('GOOD');
  });

  test('returns FAIR for score 50', () => {
    expect(ratingFromScore(50)).toBe('FAIR');
  });

  test('returns FAIR for score 59', () => {
    expect(ratingFromScore(59)).toBe('FAIR');
  });

  test('returns POOR for score 0', () => {
    expect(ratingFromScore(0)).toBe('POOR');
  });

  test('returns POOR for score 20', () => {
    expect(ratingFromScore(20)).toBe('POOR');
  });
});
