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


/** 설정된 제공자 하나만 조회한다. 제공자 간 자동 교차 폴백은 사용하지 않는다. */
export async function getServerWeather(latitude: number, longitude: number, preferredProvider: WeatherProvider = "kma"): Promise<PracticeWeather | undefined> {
  if (!finite(latitude) || !finite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return undefined;
  // 선택된 제공자만 시도해 KMA와 Open-Meteo 결과가 서로 섞이지 않게 한다.
  const providers = {
    kma: [fetchKmaWeather],
    "open-meteo": [fetchOpenMeteo],
  } satisfies Record<WeatherProvider, Array<(lat: number, lng: number) => Promise<PracticeWeather | undefined>>>;
  for (const provider of providers[preferredProvider] ?? providers.kma) {
    try {
      const weather = await provider(latitude, longitude);
      if (weather) return weather;
    } catch {
      // 비밀키가 포함될 수 있는 예외 원문은 외부에 노출하지 않는다.
    }
  }
  return undefined;
}
