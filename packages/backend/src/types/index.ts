/**
 * Shared domain types for the Weather Activity Ranker backend.
 *
 * These types form the contract between layers:
 *   external APIs -> services -> scoring engine -> GraphQL resolvers
 *
 * The GraphQL schema (src/schema/typeDefs.ts) mirrors these types 1-to-1
 * so the wire format and the internal model stay aligned.
 */

export interface Location {
  /** Stable id from the geocoding provider */
  id: string;
  /** City/town name, e.g. "Chamonix-Mont-Blanc" */
  name: string;
  /** Country name, e.g. "France" */
  country: string | null;
  /** First-level administrative area, e.g. "Auvergne-Rhône-Alpes" */
  admin1: string | null;
  latitude: number;
  longitude: number;
  /** IANA timezone, e.g. "Europe/Paris" */
  timezone: string | null;
}

/**
 * Normalised daily weather used by all scorers.
 * All fields except `date` are nullable to tolerate sparse API responses;
 * scorers must handle nulls explicitly and call them out in reasons.
 */
export interface DailyWeather {
  /** ISO date, e.g. "2026-04-15" */
  date: string;
  /** °C */
  tempMax: number | null;
  /** °C */
  tempMin: number | null;
  /** mm total precipitation */
  precipitationSum: number | null;
  /** cm total snowfall */
  snowfallSum: number | null;
  /** km/h */
  windSpeedMax: number | null;
  /** UV index 0-11+ */
  uvIndexMax: number | null;
  /** 0-100 % */
  cloudCoverMean: number | null;
  /** Hours of sunshine */
  sunshineHours: number | null;
  /** WMO weather interpretation code */
  weatherCode: number | null;
  /**
   * Max wave height in metres, or null when the location is inland
   * or the marine API was unavailable. Surf scoring degrades gracefully
   * when this is null.
   */
  waveHeightMax: number | null;
}

export type Activity =
  | 'SKIING'
  | 'SURFING'
  | 'OUTDOOR_SIGHTSEEING'
  | 'INDOOR_SIGHTSEEING';

export type Rating = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';

export interface ActivityScore {
  activity: Activity;
  /** 0-100 */
  score: number;
  rating: Rating;
  /** Human-readable factors that produced this score, ordered by impact */
  reasons: string[];
}

export interface DailyActivityRanking {
  date: string;
  weather: DailyWeather;
  /** Sorted descending by score */
  activities: ActivityScore[];
}

export interface ActivityRanking {
  location: Location;
  days: DailyActivityRanking[];
}

export interface SearchLocationsArgs {
  query: string;
  limit?: number | null;
}

export interface ActivityRankingArgs {
  latitude: number;
  longitude: number;
  locationName?: string | null;
}
