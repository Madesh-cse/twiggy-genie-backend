import { env } from "../../config/env";

export type WeatherCategory =| "stormy"| "rainy"| "snowy"| "foggy"| "hot"| "cool"| "clear"| "cloudy";

interface GeoLocation {
  name: string;
  lat: number;
  lon: number;
  country: string;
  state?: string;
}

interface OpenWeatherResponse {
  name: string;
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  main: {
    temp: number;
    feels_like: number;
    humidity: number;
  };
  wind?: {
    speed: number;
  };
  rain?: {
    "1h"?: number;
    "3h"?: number;
  };
  timezone: number;
  dt: number;
}

export interface WeatherContext {
  city: string;
  temperatureC: number;
  feelsLikeC: number;
  humidity: number;
  condition: string;
  category: WeatherCategory;
  weatherCode: number;
  windSpeed: number;
  rainfallMm: number;
  timezoneOffsetSeconds: number;
  observedAt: number;
}

interface CachedWeather {
  data: WeatherContext;
  expiresAt: number;
}

const weatherCache = new Map<string, CachedWeather>();
const CACHE_DURATION_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;

class WeatherServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WeatherServiceError";
  }
}

function classifyWeather(weatherCode: number,temperatureC: number): WeatherCategory {
  if (weatherCode >= 200 && weatherCode < 300) {
    return "stormy";
  }

  if (weatherCode >= 300 && weatherCode < 600) {
    return "rainy";
  }

  if (weatherCode >= 600 && weatherCode < 700) {
    return "snowy";
  }

  if (weatherCode >= 700 && weatherCode < 800) {
    return "foggy";
  }

  if (temperatureC >= 32) {
    return "hot";
  }

  if (temperatureC <= 18) {
    return "cool";
  }

  if (weatherCode === 800) {
    return "clear";
  }

  return "cloudy";
}

async function fetchJson<T>(url: string): Promise<T> {
  let response: Response;

  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new WeatherServiceError(
      "Weather provider is currently unavailable."
    );
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new WeatherServiceError(
        "OpenWeather API key is invalid or not activated."
      );
    }

    if (response.status === 404) {
      throw new WeatherServiceError(
        "Weather information could not be found for this city."
      );
    }

    if (response.status === 429) {
      throw new WeatherServiceError(
        "Weather API request limit reached. Please try again later."
      );
    }

    throw new WeatherServiceError(
      "Unable to retrieve weather information."
    );
  }

  return (await response.json()) as T;
}

async function getCoordinates(city: string): Promise<GeoLocation> {
  const params = new URLSearchParams({
    q: `${city},IN`,
    limit: "1",
    appid: env.OPENWEATHER_API_KEY,
  });

  const locations = await fetchJson<GeoLocation[]>(
    `https://api.openweathermap.org/geo/1.0/direct?${params}`
  );

  if (!locations.length) {
    throw new WeatherServiceError(
      `No weather location found for ${city}.`
    );
  }

  return locations[0];
}

export async function getCurrentWeather( city: string): Promise<WeatherContext> {
  const normalizedCity = city.trim();
  if (!normalizedCity) {
    throw new WeatherServiceError("City is required.");
  }
  const cacheKey = normalizedCity.toLowerCase();
  const cached = weatherCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const location = await getCoordinates(normalizedCity);
  const params = new URLSearchParams({
    lat: String(location.lat),
    lon: String(location.lon),
    units: "metric",
    appid: env.OPENWEATHER_API_KEY,
  });

  const weather = await fetchJson<OpenWeatherResponse>(`https://api.openweathermap.org/data/2.5/weather?${params}` );
  const currentCondition = weather.weather[0];
  if (!currentCondition) {
    throw new WeatherServiceError(
      "Weather provider returned incomplete weather data."
    );
  }

  const rainfallMm = Math.max(
    weather.rain?.["1h"] ?? weather.rain?.["3h"] ?? 0,
    0
  );

  const result: WeatherContext = {
    city: location.name,
    temperatureC: weather.main.temp,
    feelsLikeC: weather.main.feels_like,
    humidity: weather.main.humidity,
    condition: currentCondition.description,
    category: classifyWeather(
      currentCondition.id,
      weather.main.temp
    ),
    weatherCode: currentCondition.id,
    windSpeed: weather.wind?.speed ?? 0,
    rainfallMm,
    timezoneOffsetSeconds: weather.timezone,
    observedAt: weather.dt,
  };

  weatherCache.set(cacheKey, {
    data: result,
    expiresAt: Date.now() + CACHE_DURATION_MS,
  });

  return result;
}
