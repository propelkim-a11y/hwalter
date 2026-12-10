export interface PracticeWeather {
  temperatureC: number;
  apparentTemperatureC?: number;
  relativeHumidityPercent: number;
  windSpeedKmh: number;
  precipitationProbabilityPercent?: number;
  precipitationType?: "snow" | "rain" | "mixed";
  /** 초단기실황 RN1: 강수확률과 별개의 1시간 관측 강수량(mm). */
  precipitationAmountMm?: number;
  precipitationAmountLabel?: string;
  windDirectionDegrees?: number;
	/** KMA 선택 시 실제 관측 경로: AWS 매분자료 또는 초단기실황. */
	observationSource?: "aws" | "ultra-short";
	/** AWS IDW 보간에 실제 사용한 최근접 관측소 3곳. */
	observationStationIds?: number[];
	observationStationNames?: string[];
	fetchedAt: string;
  source: "open-meteo" | "kma";
}

export type WeatherProvider = "kma" | "open-meteo";

interface OpenMeteoResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    precipitation_probability?: number;
    weather_code?: number;
    wind_direction_10m?: number;
  };
}


function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function getOpenMeteoPrecipitationType(weatherCode: unknown): PracticeWeather["precipitationType"] {
  if (!isFiniteNumber(weatherCode)) return undefined;
  if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) return "snow";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(weatherCode)) return "rain";
  return undefined;
}


function providerTimestamp(value: unknown): string {
  const raw = String(value ?? "");
  // Open-Meteo는 timezone=UTC 요청에도 offset 없는 ISO 시각을 반환할 수 있다.
  // 브라우저의 로컬 시간대로 해석되지 않도록 UTC를 명시한다.
  const normalized = typeof value === "number" || !raw || /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? raw : `${raw}Z`;
  const date = typeof value === "number" ? new Date(value * 1000) : new Date(normalized);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function isPracticeWeather(value: unknown): value is PracticeWeather {
  if (!value || typeof value !== "object") return false;
  const weather = value as Partial<PracticeWeather>;
  return isFiniteNumber(weather.temperatureC)
    && isFiniteNumber(weather.relativeHumidityPercent)
    && isFiniteNumber(weather.windSpeedKmh)
    && (weather.source === "open-meteo" || weather.source === "kma")
    && typeof weather.fetchedAt === "string";
}


async function fetchServerWeather(latitude: number, longitude: number, preferredProvider: WeatherProvider): Promise<PracticeWeather | undefined> {
  const params = new URLSearchParams({ lat: String(latitude), lng: String(longitude), source: preferredProvider, _t: String(Date.now()) });
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`/api/weather?${params.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return undefined;
    const payload = await response.json() as unknown;
    return isPracticeWeather(payload) ? payload : undefined;
  } catch {
    return undefined;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}


export function getWindDirectionLabel(degrees: number): string {
  const directions = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
  return directions[Math.round((((degrees % 360) + 360) % 360) / 45) % directions.length];
}

export async function fetchCurrentWeather(latitude: number, longitude: number, preferredProvider: WeatherProvider = "kma"): Promise<PracticeWeather | undefined> {
  if (!isFiniteNumber(latitude) || !isFiniteNumber(longitude)) return undefined;

  // 모바일 브라우저에서는 동일 출처 서버 프록시를 먼저 사용해 외부 API 연결 제한을 우회한다.
  const serverWeather = await fetchServerWeather(latitude, longitude, preferredProvider);
  if (serverWeather) return serverWeather;


  // 선택한 제공자만 직접 재시도한다. KMA 실패를 Open-Meteo로 바꾸지 않는다.
  if (preferredProvider !== "open-meteo") {
    return undefined;
  }

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation_probability,weather_code,wind_direction_10m",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh",
    timezone: "UTC",
  });
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), 15000);
  try {
    const requestUrl = `https://api.open-meteo.com/v1/forecast?${params.toString()}&_t=${Date.now()}`;
    const response = await fetch(requestUrl, {
      signal: controller.signal,
      cache: "no-store",
      credentials: "omit",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return undefined;
    const payload = await response.json() as OpenMeteoResponse;
    const current = payload.current;
    if (!current || !isFiniteNumber(current.temperature_2m) || !isFiniteNumber(current.relative_humidity_2m) || !isFiniteNumber(current.wind_speed_10m)) {
      return undefined;
    }
    return {
      temperatureC: current.temperature_2m,
      apparentTemperatureC: isFiniteNumber(current.apparent_temperature) ? current.apparent_temperature : undefined,
      relativeHumidityPercent: current.relative_humidity_2m,
      windSpeedKmh: current.wind_speed_10m,
      precipitationProbabilityPercent: isFiniteNumber(current.precipitation_probability) ? current.precipitation_probability : undefined,
      precipitationType: getOpenMeteoPrecipitationType(current.weather_code),
      windDirectionDegrees: isFiniteNumber(current.wind_direction_10m) ? current.wind_direction_10m : undefined,
      fetchedAt: providerTimestamp(current.time),
      source: "open-meteo",
    };
  } catch {
    return undefined;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}


export interface BallisticWind {
  windDirectionDeg: number;
  windSpeedMps: number;
  eastMps: number;
  northMps: number;
  source: "kma-aws-idw";
  fetchedAt: string;
  stations: Array<{ stn: number; distanceM: number; weight: number }>;
}

export async function fetchBallisticWind(latitude: number, longitude: number, altitude?: number): Promise<BallisticWind | undefined> {
  if (!isFiniteNumber(latitude) || !isFiniteNumber(longitude)) return undefined;
  const params = new URLSearchParams({ lat: String(latitude), lng: String(longitude), _t: String(Date.now()) });
  if (isFiniteNumber(altitude)) params.set("altitude", String(altitude));
  try {
    const response = await fetch(`/api/aws-wind?${params}`, { cache: "no-store", headers: { Accept: "application/json" } });
    if (!response.ok) return undefined;
    const value = await response.json() as Partial<BallisticWind>;
    return isFiniteNumber(value.windDirectionDeg) && isFiniteNumber(value.windSpeedMps) && value.source === "kma-aws-idw" && typeof value.fetchedAt === "string" ? value as BallisticWind : undefined;
  } catch { return undefined; }
}
