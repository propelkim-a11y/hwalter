import type { PracticeWeather, WeatherProvider } from "../client/src/lib/weather";
import { fetchKmaWeather } from "./kmaWeather.js";

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function providerTimestamp(value: unknown): string | undefined {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  if (value === "") return undefined;
  const normalized = typeof value === "string" && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? `${value}Z` : value;
  const date = new Date(typeof normalized === "number" ? normalized * 1000 : normalized);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/** HTTP 헤더뿐 아니라 응답 본문 읽기까지 시간제한에 포함한다. */
async function fetchJson(url: string, timeoutMs: number): Promise<any | undefined> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: "no-store", headers: { Accept: "application/json" } });
    return response.ok ? await response.json() : undefined;
  } catch {
    // API 키를 포함한 URL이나 상위 서버의 오류 본문을 로그·응답에 노출하지 않는다.
    return undefined;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchOpenMeteo(latitude: number, longitude: number): Promise<PracticeWeather | undefined> {
  const params = new URLSearchParams({
    latitude: String(latitude), longitude: String(longitude),
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation_probability,weather_code,wind_direction_10m",
    temperature_unit: "celsius", wind_speed_unit: "kmh", timezone: "UTC", _t: String(Date.now()),
  });
  const payload = await fetchJson(`https://api.open-meteo.com/v1/forecast?${params}`, 4000);
  const current = payload?.current;
  const fetchedAt = providerTimestamp(current?.time);
  if (!current || !finite(current.temperature_2m) || !finite(current.relative_humidity_2m) || !finite(current.wind_speed_10m) || !fetchedAt) return undefined;
  const code = current.weather_code;
  const precipitationType = [71, 73, 75, 77, 85, 86].includes(code) ? "snow"
    : [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code) ? "rain" : undefined;
  return {
    temperatureC: current.temperature_2m,
    apparentTemperatureC: finite(current.apparent_temperature) ? current.apparent_temperature : undefined,
    relativeHumidityPercent: current.relative_humidity_2m,
    windSpeedKmh: current.wind_speed_10m,
    precipitationProbabilityPercent: finite(current.precipitation_probability) ? current.precipitation_probability : undefined,
    precipitationType,
    windDirectionDegrees: finite(current.wind_direction_10m) ? current.wind_direction_10m : undefined,
    fetchedAt, source: "open-meteo",
  };
}

async function fetchOpenWeatherMap(latitude: number, longitude: number): Promise<PracticeWeather | undefined> {
  const key = process.env.OPENWEATHERMAP_API_KEY?.trim();
  if (!key) return undefined;
  const params = new URLSearchParams({ lat: String(latitude), lon: String(longitude), appid: key, units: "metric", lang: "kr", _t: String(Date.now()) });
  const payload = await fetchJson(`https://api.openweathermap.org/data/2.5/weather?${params}`, 3000);
  const temperatureC = payload?.main?.temp;
  const relativeHumidityPercent = payload?.main?.humidity;
  const windSpeedMps = payload?.wind?.speed;
  const fetchedAt = providerTimestamp(payload?.dt);
  if (!finite(temperatureC) || !finite(relativeHumidityPercent) || !finite(windSpeedMps) || !fetchedAt) return undefined;
  const id = payload?.weather?.[0]?.id;
  const main = String(payload?.weather?.[0]?.main ?? "").toLowerCase();
  const precipitationType = (finite(id) && id >= 600 && id <= 622) || main === "snow" ? "snow"
    : (finite(id) && id >= 200 && id <= 599) || ["rain", "drizzle", "thunderstorm"].includes(main) ? "rain" : undefined;
  return {
    temperatureC, relativeHumidityPercent, windSpeedKmh: windSpeedMps * 3.6,
    apparentTemperatureC: finite(payload?.main?.feels_like) ? payload.main.feels_like : undefined,
    precipitationType, windDirectionDegrees: finite(payload?.wind?.deg) ? payload.wind.deg : undefined,
    fetchedAt, source: "openweathermap",
  };
}

/** 기상청(최대 5초) → Open-Meteo(4초) → OpenWeatherMap(선택, 3초). */
export async function getServerWeather(latitude: number, longitude: number, preferredProvider: WeatherProvider = "auto"): Promise<PracticeWeather | undefined> {
  if (!finite(latitude) || !finite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return undefined;
  // 각 제공자 실패를 격리해 JSON 오류나 네트워크 장애도 반드시 다음 API로 넘긴다.
  const providers = {
    kma: [fetchKmaWeather, fetchOpenMeteo, fetchOpenWeatherMap],
    "open-meteo": [fetchOpenMeteo, fetchKmaWeather, fetchOpenWeatherMap],
    openweathermap: [fetchOpenWeatherMap, fetchKmaWeather, fetchOpenMeteo],
    auto: [fetchKmaWeather, fetchOpenMeteo, fetchOpenWeatherMap],
  } satisfies Record<WeatherProvider, Array<(lat: number, lng: number) => Promise<PracticeWeather | undefined>>>;
  for (const provider of providers[preferredProvider] ?? providers.auto) {
    try {
      const weather = await provider(latitude, longitude);
      if (weather) return weather;
    } catch {
      // 비밀키가 포함될 수 있는 예외 원문은 외부에 노출하지 않는다.
    }
  }
  return undefined;
}
