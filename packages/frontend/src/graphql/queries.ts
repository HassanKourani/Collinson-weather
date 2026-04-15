import { gql } from '@apollo/client';

/**
 * Typed GraphQL operations used by the UI.
 *
 * Types are written by hand rather than generated via graphql-codegen;
 * for a 4-query surface area manual types are lower overhead than
 * adding a codegen pipeline. A production codebase would switch to
 * graphql-codegen once the surface grows.
 */

export const SEARCH_LOCATIONS = gql`
  query SearchLocations($query: String!, $limit: Int) {
    searchLocations(query: $query, limit: $limit) {
      id
      name
      country
      admin1
      latitude
      longitude
      timezone
    }
  }
`;

export const ACTIVITY_RANKING = gql`
  query ActivityRanking(
    $latitude: Float!
    $longitude: Float!
    $locationName: String
  ) {
    activityRanking(
      latitude: $latitude
      longitude: $longitude
      locationName: $locationName
    ) {
      location {
        id
        name
        country
        admin1
        latitude
        longitude
      }
      days {
        date
        weather {
          tempMax
          tempMin
          precipitationSum
          snowfallSum
          windSpeedMax
          sunshineHours
          waveHeightMax
          weatherCode
        }
        activities {
          activity
          score
          rating
          reasons
        }
      }
    }
  }
`;

// ----- Response / variable types (kept in sync with the backend SDL) -----

export type Activity =
  | 'SKIING'
  | 'SURFING'
  | 'OUTDOOR_SIGHTSEEING'
  | 'INDOOR_SIGHTSEEING';

export type Rating = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';

export interface Location {
  id: string;
  name: string;
  country: string | null;
  admin1: string | null;
  latitude: number;
  longitude: number;
  timezone?: string | null;
}

export interface DailyWeather {
  tempMax: number | null;
  tempMin: number | null;
  precipitationSum: number | null;
  snowfallSum: number | null;
  windSpeedMax: number | null;
  sunshineHours: number | null;
  waveHeightMax: number | null;
  weatherCode: number | null;
}

export interface ActivityScore {
  activity: Activity;
  score: number;
  rating: Rating;
  reasons: string[];
}

export interface DailyActivityRanking {
  date: string;
  weather: DailyWeather;
  activities: ActivityScore[];
}

export interface SearchLocationsData {
  searchLocations: Location[];
}
export interface SearchLocationsVars {
  query: string;
  limit?: number;
}

export interface ActivityRankingData {
  activityRanking: {
    location: Location;
    days: DailyActivityRanking[];
  };
}
export interface ActivityRankingVars {
  latitude: number;
  longitude: number;
  locationName?: string | null;
}
