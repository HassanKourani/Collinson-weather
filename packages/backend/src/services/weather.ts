/**
 * Weather service — wraps the Open-Meteo forecast and marine APIs.
 *
 * Design note: forecast and marine are fetched in parallel via
 * Promise.allSettled. If the marine call fails or the location is inland
 * (Open-Meteo returns NaN/empty arrays), each day's `waveHeightMax` is set
 * to null and the surf scorer downgrades gracefully. This avoids needing
 * a coastal-detection step.
 */

import type { DailyWeather } from '../types/index.ts';

const FORECAST_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const MARINE_ENDPOINT = 'https://marine-api.open-meteo.com/v1/marine';
const FORECAST_DAYS = 7;

/** Raw shape of the forecast API response we consume. */
interface ForecastResponse {
  daily: {
    time: string[];
    temperature_2m_max: Array<number | null>;
    temperature_2m_min: Array<number | null>;
    precipitation_sum: Array<number | null>;
    snowfall_sum: Array<number | null>;
    wind_speed_10m_max: Array<number | null>;
    uv_index_max: Array<number | null>;
    sunshine_duration: Array<number | null>;
    weather_code: Array<number | null>;
    cloud_cover_mean: Array<number | null>;
  };
}

interface MarineResponse {
  daily: {
    time: string[];
    wave_height_max: Array<number | null>;
  };
}

async function fetchJson<T>(url: URL): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      `Request to ${url.hostname} failed: ${res.status} ${res.statusText}`,
    );
  }
  return (await res.json()) as T;
}

async function fetchForecast(
  latitude: number,
  longitude: number,
): Promise<ForecastResponse> {
  const url = new URL(FORECAST_ENDPOINT);
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set('forecast_days', String(FORECAST_DAYS));
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set(
    'daily',
    [
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_sum',
      'snowfall_sum',
      'wind_speed_10m_max',
      'uv_index_max',
      'sunshine_duration',
      'weather_code',
      'cloud_cover_mean',
    ].join(','),
  );
  return fetchJson<ForecastResponse>(url);
}

async function fetchMarine(
  latitude: number,
  longitude: number,
): Promise<MarineResponse> {
  const url = new URL(MARINE_ENDPOINT);
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set('forecast_days', String(FORECAST_DAYS));
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('daily', 'wave_height_max');
  return fetchJson<MarineResponse>(url);
}

/**
 * Fetch and normalise 7 days of weather for a lat/lon.
 * Marine data is best-effort: inland or failed marine calls yield
 * `waveHeightMax: null` on every day.
 */
export async function getDailyWeather(
  latitude: number,
  longitude: number,
): Promise<DailyWeather[]> {
  const [forecastResult, marineResult] = await Promise.allSettled([
    fetchForecast(latitude, longitude),
    fetchMarine(latitude, longitude),
  ]);

  if (forecastResult.status === 'rejected') {
    throw forecastResult.reason instanceof Error
      ? forecastResult.reason
      : new Error('Forecast API request failed');
  }

  const forecast = forecastResult.value.daily;
  const wavesByDate = new Map<string, number | null>();

  if (marineResult.status === 'fulfilled') {
    const { time, wave_height_max } = marineResult.value.daily;
    time.forEach((date, i) => {
      const raw = wave_height_max[i];
      wavesByDate.set(date, typeof raw === 'number' && !Number.isNaN(raw) ? raw : null);
    });
  }

  return forecast.time.map((date, i) => ({
    date,
    tempMax: nullable(forecast.temperature_2m_max[i]),
    tempMin: nullable(forecast.temperature_2m_min[i]),
    precipitationSum: nullable(forecast.precipitation_sum[i]),
    snowfallSum: nullable(forecast.snowfall_sum[i]),
    windSpeedMax: nullable(forecast.wind_speed_10m_max[i]),
    uvIndexMax: nullable(forecast.uv_index_max[i]),
    cloudCoverMean: nullable(forecast.cloud_cover_mean[i]),
    sunshineHours: secondsToHours(forecast.sunshine_duration[i]),
    weatherCode: nullable(forecast.weather_code[i]),
    waveHeightMax: wavesByDate.get(date) ?? null,
  }));
}

function nullable(v: number | null | undefined): number | null {
  return typeof v === 'number' && !Number.isNaN(v) ? v : null;
}

function secondsToHours(v: number | null | undefined): number | null {
  const n = nullable(v);
  return n === null ? null : n / 3600;
}
