/**
 * GraphQL resolvers — thin adapters between the transport layer and
 * the domain services. Resolvers never contain business logic; they
 * compose the geocoding/weather services and the scoring engine.
 */

import { GraphQLError } from 'graphql';
import { searchLocations } from '../services/geocoding.ts';
import { rankWeek } from '../services/scoring/index.ts';
import { getDailyWeather } from '../services/weather.ts';
import type { Location } from '../types/index.ts';

export const resolvers = {
  Query: {
    async searchLocations(
      _parent: unknown,
      args: { query: string; limit?: number | null },
    ): Promise<Location[]> {
      try {
        return await searchLocations(args.query, args.limit ?? 5);
      } catch (err) {
        throw toGraphQLError('Location search failed', err);
      }
    },

    async activityRanking(
      _parent: unknown,
      args: {
        latitude: number;
        longitude: number;
        locationName?: string | null;
      },
    ) {
      const { latitude, longitude, locationName } = args;

      try {
        const days = await getDailyWeather(latitude, longitude);
        return {
          location: {
            id: `${latitude},${longitude}`,
            name: locationName ?? 'Unknown location',
            country: null,
            admin1: null,
            latitude,
            longitude,
            timezone: null,
          },
          days: rankWeek(days),
        };
      } catch (err) {
        throw toGraphQLError('Unable to fetch weather for this location', err);
      }
    },
  },
};

function toGraphQLError(userMessage: string, cause: unknown): GraphQLError {
  const detail = cause instanceof Error ? cause.message : String(cause);
  return new GraphQLError(userMessage, {
    extensions: { code: 'UPSTREAM_ERROR', detail },
  });
}
