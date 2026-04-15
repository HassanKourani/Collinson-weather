/**
 * Geocoding service — wraps the Open-Meteo geocoding API.
 *
 * Kept as a standalone module so we can later swap providers (e.g. Mapbox)
 * without touching resolvers or the scoring engine.
 */

import type { Location } from '../types/index.ts';

const GEOCODING_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';

/** Shape of a single result from Open-Meteo's geocoding API. */
interface OpenMeteoGeocodeResult {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

interface OpenMeteoGeocodeResponse {
  results?: OpenMeteoGeocodeResult[];
}

/**
 * Search for locations matching a free-text query.
 * Returns an empty array for empty queries or when the provider returns no hits.
 */
export async function searchLocations(
  query: string,
  limit = 5,
): Promise<Location[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const url = new URL(GEOCODING_ENDPOINT);
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', String(Math.min(Math.max(limit, 1), 20)));
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      `Geocoding request failed: ${res.status} ${res.statusText}`,
    );
  }

  const body = (await res.json()) as OpenMeteoGeocodeResponse;
  const results = body.results ?? [];

  return results.map(toLocation);
}

function toLocation(r: OpenMeteoGeocodeResult): Location {
  return {
    id: String(r.id),
    name: r.name,
    country: r.country ?? null,
    admin1: r.admin1 ?? null,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone ?? null,
  };
}
