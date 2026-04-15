/**
 * GraphQL schema (SDL) for the Weather Activity Ranker.
 *
 * The types here mirror `src/types/index.ts` 1-to-1 so the wire shape
 * and the domain model stay in lockstep. Kept as a tagged template so
 * there is no file-reading step at startup.
 */

import gql from 'graphql-tag';

export const typeDefs = gql`
  """
  A geocoded place, returned by searchLocations and used as the input
  for activityRanking.
  """
  type Location {
    id: ID!
    name: String!
    country: String
    admin1: String
    latitude: Float!
    longitude: Float!
    timezone: String
  }

  """Daily weather summary for a single forecast day."""
  type DailyWeather {
    date: String!
    tempMax: Float
    tempMin: Float
    precipitationSum: Float
    snowfallSum: Float
    windSpeedMax: Float
    uvIndexMax: Float
    cloudCoverMean: Float
    sunshineHours: Float
    weatherCode: Int
    """Null when the location is inland or marine data is unavailable."""
    waveHeightMax: Float
  }

  enum Activity {
    SKIING
    SURFING
    OUTDOOR_SIGHTSEEING
    INDOOR_SIGHTSEEING
  }

  enum Rating {
    EXCELLENT
    GOOD
    FAIR
    POOR
  }

  """A single activity's score for a single day."""
  type ActivityScore {
    activity: Activity!
    score: Float!
    rating: Rating!
    reasons: [String!]!
  }

  """Day bundle: weather + all activity scores sorted desc."""
  type DailyActivityRanking {
    date: String!
    weather: DailyWeather!
    activities: [ActivityScore!]!
  }

  """Full 7-day ranking for a location."""
  type ActivityRanking {
    location: Location!
    days: [DailyActivityRanking!]!
  }

  type Query {
    """Free-text search for a city or town."""
    searchLocations(query: String!, limit: Int): [Location!]!

    """
    7-day activity ranking for a given lat/lon.
    locationName is optional; if omitted the response uses "Unknown location".
    """
    activityRanking(
      latitude: Float!
      longitude: Float!
      locationName: String
    ): ActivityRanking!
  }
`;
