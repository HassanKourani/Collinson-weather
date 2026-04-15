/**
 * Normalisation utility shared by all activity scorers.
 *
 * Each scorer expresses a weather metric as a 0-1 "fitness" value relative
 * to `ideal` and `acceptable` ranges. The function returns:
 *   - 1.0 inside the ideal band
 *   - linearly-interpolated values between the ideal and acceptable edges
 *   - 0.0 outside the acceptable band
 *
 * Keeping this logic in one place means the four scorers read as pure
 * declarative threshold tables rather than ad-hoc branching.
 */

export interface NormalizeBands {
  /** [low, high] — values inside this band score 1.0 */
  ideal: [number, number];
  /** [low, high] — values outside this band score 0.0; must contain `ideal` */
  acceptable: [number, number];
}

export function normalize(value: number, bands: NormalizeBands): number {
  const [idealLo, idealHi] = bands.ideal;
  const [accLo, accHi] = bands.acceptable;

  if (value >= idealLo && value <= idealHi) return 1;
  if (value <= accLo || value >= accHi) return 0;

  if (value < idealLo) {
    // Between accLo and idealLo: rises from 0 to 1
    return (value - accLo) / (idealLo - accLo);
  }
  // Between idealHi and accHi: falls from 1 to 0
  return (accHi - value) / (accHi - idealHi);
}

/**
 * Map a 0-100 score to a Rating bucket.
 * Thresholds are chosen so that each bucket has a comparable share of
 * realistic daily scores rather than mathematical quartiles.
 */
export function ratingFromScore(
  score: number,
): 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' {
  if (score >= 80) return 'EXCELLENT';
  if (score >= 60) return 'GOOD';
  if (score >= 40) return 'FAIR';
  return 'POOR';
}
