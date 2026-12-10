import type { PracticeWeather } from "../client/src/lib/weather";
import { interpolateAwsWeather, type AwsWindStation } from "../shared/ballisticWind.js";
import { AWS_STATIONS } from "./awsStations.js";

const OBSERVATION_ENDPOINT = "https://apihub.kma.go.kr/api/typ01/cgi-bin/url/nph-aws2_min";
const HOUR_MS = 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * HOUR_MS;
const REQUEST_TIMEOUT_MS = 4500;

type AwsObservation = Record<string, unknown>;

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}

function numberValue(value: unknown): number | undefined {
  const number = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  return Number.isFinite(number) ? number : undefined;
}

function timestampFromKst(value: unknown): string | undefined {
  const normalized = typeof value === "number" ? String(Math.trunc(value)) : typeof value === "string" ? value.trim() : "";
  if (!/^\d{12}$/.test(normalized)) return undefined;
  const year = Number(normalized.slice(0, 4));
  const month = Number(normalized.slice(4, 6));
  const day = Number(normalized.slice(6, 8));
  const hour = Number(normalized.slice(8, 10));
  const minute = Number(normalized.slice(10, 12));
  const local = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (local.getUTCFullYear() !== year || local.getUTCMonth() !== month - 1 || local.getUTCDate() !== day) return undefined;
  return new Date(local.getTime() - KST_OFFSET_MS).toISOString();
}

function collectObservations(value: unknown, output: AwsObservation[] = []): AwsObservation[] {
  if (Array.isArray(value)) { for (const item of value) collectObservations(item, output); return output; }
  const object = record(value);
  if (!object) return output;
  if (timestampFromKst(object.TM ?? object.tm)) output.push(object);
  for (const child of Object.values(object)) collectObservations(child, output);
  return output;
}

function splitTextRow(line: string): string[] {
  const trimmed = line.replace(/^\s*[#:]?\s*/, "").trim();
  if (!trimmed) return [];
  if (trimmed.includes(",")) return trimmed.split(",").map(value => value.trim());
  return trimmed.split(/\s+/);
}

function normalizeTextHeader(value: string): string {
  const normalized = value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (normalized === "YYMMDDHHMI" || normalized === "YYYYMMDDHHMI" || normalized === "DATE" || normalized === "DATETIME") return "TM";
  return normalized;
}

function parseAwsTextPayload(text: string): AwsObservation[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const rows = lines.map(splitTextRow).filter(row => row.length > 0);
  const headerIndex = rows.findIndex(row => row.some(value => normalizeTextHeader(value) === "TM") && row.some(value => normalizeTextHeader(value) === "STN"));
  if (headerIndex >= 0) {
    const header = rows[headerIndex].map(normalizeTextHeader);
    return rows.slice(headerIndex + 1).flatMap(row => {
      if (row.length < 2 || row[0].startsWith("#") || !/^\d{12}$/.test(row[0])) return [];
      const item: AwsObservation = {};
      header.forEach((name, index) => { if (name && row[index] !== undefined) item[name] = row[index]; });
      return timestampFromKst(item.TM) ? [item] : [];
    });
  }
  return rows.flatMap(row => {
    const tmIndex = row.findIndex(value => /^\d{12}$/.test(value));
    if (tmIndex < 0 || row.length < tmIndex + 4) return [];
    const item: AwsObservation = { TM: row[tmIndex], STN: row[tmIndex + 1], WD1: row[tmIndex + 2], WS1: row[tmIndex + 3] };
    return [item];
  });
}

export function parseAwsObservationRows(payload: unknown): AwsObservation[] {
  if (typeof payload === "string") {
    try {
      return collectObservations(JSON.parse(payload));
    } catch {
      return parseAwsTextPayload(payload);
    }
  }
  return collectObservations(payload);
}

function compactKst(date: Date): string {
  const shifted = new Date(date.getTime() + KST_OFFSET_MS);
  return `${shifted.getUTCFullYear()}${String(shifted.getUTCMonth() + 1).padStart(2, "0")}${String(shifted.getUTCDate()).padStart(2, "0")}${String(shifted.getUTCHours()).padStart(2, "0")}${String(shifted.getUTCMinutes()).padStart(2, "0")}`;
}

export function parseAwsWeatherPayload(payload: unknown): PracticeWeather | undefined {
  const observations = parseAwsObservationRows(payload)
    .map(item => ({ item, fetchedAt: timestampFromKst(item.TM ?? item.tm) }))
    .filter((entry): entry is { item: AwsObservation; fetchedAt: string } => Boolean(entry.fetchedAt))
    .sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt));
  for (const { item, fetchedAt } of observations) {
    const temperatureC = numberValue(item.TA ?? item.ta);
    const relativeHumidityPercent = numberValue(item.HM ?? item.hm);
    const windSpeedMps = numberValue(item.WS1 ?? item.WS10 ?? item.ws1 ?? item.ws10);
    if (temperatureC === undefined || relativeHumidityPercent === undefined || windSpeedMps === undefined || relativeHumidityPercent < 0 || relativeHumidityPercent > 100 || windSpeedMps < 0) continue;
    const windDirectionDegrees = numberValue(item.WD1 ?? item.WD10 ?? item.wd1 ?? item.wd10);
    const rainAmount = numberValue(item["RN-60m"] ?? item.RN60M ?? item.RN_60M ?? item["RN-HR1"]);
    return {
      temperatureC, relativeHumidityPercent, windSpeedKmh: windSpeedMps * 3.6,
      ...(windDirectionDegrees !== undefined && windDirectionDegrees >= 0 && windDirectionDegrees <= 360 ? { windDirectionDegrees } : {}),
      ...(rainAmount !== undefined && rainAmount >= 0 ? { precipitationAmountMm: rainAmount, precipitationAmountLabel: rainAmount === 0 ? "강수없음" : `${rainAmount}mm`, ...(rainAmount > 0 ? { precipitationType: "rain" as const } : {}) } : {}),
      observationSource: "aws" as const,
      fetchedAt, source: "kma",
    };
  }
  return undefined;
}


export function parseAwsInterpolatedWeatherPayload(payload: unknown, latitude: number, longitude: number): PracticeWeather | undefined {
  const rows = parseAwsObservationRows(payload);
  const stationById = new Map<number, (typeof AWS_STATIONS)[number]>(AWS_STATIONS.map(station => [station.stn, station]));
  const latestByStation = new Map<number, { row: AwsObservation; fetchedAt: string }>();
  const sortedRows = rows
    .map(row => ({ row, fetchedAt: timestampFromKst(row.TM ?? row.tm), stn: numberValue(row.STN ?? row.stn) }))
    .filter((entry): entry is { row: AwsObservation; fetchedAt: string; stn: number } => Boolean(entry.fetchedAt) && entry.stn !== undefined)
    .sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt));
  for (const { row, fetchedAt, stn } of sortedRows) {
    const station = stationById.get(stn);
    if (!station) continue;
    const windDirectionDeg = numberValue(row.WD1 ?? row.WD10 ?? row.wd1 ?? row.wd10);
    const windSpeedMps = numberValue(row.WS1 ?? row.WS10 ?? row.ws1 ?? row.ws10);
    const temperatureC = numberValue(row.TA ?? row.ta);
    const humidityPercent = numberValue(row.HM ?? row.hm);
    if (windDirectionDeg === undefined || windDirectionDeg < 0 || windDirectionDeg > 360 || windSpeedMps === undefined || windSpeedMps < 0 || temperatureC === undefined || humidityPercent === undefined || humidityPercent < 0 || humidityPercent > 100) continue;
    // 최신 행이 결측이면 이 관측소를 고정하지 않고, 정렬된 다음 이전 정상 행을 계속 탐색한다.
    if (latestByStation.has(stn)) continue;
    latestByStation.set(stn, { row, fetchedAt });
  }
  const candidates: AwsWindStation[] = [];
  for (const [stn, entry] of Array.from(latestByStation.entries())) {
    const station = stationById.get(stn);
    if (!station) continue;
    const windDirectionDeg = numberValue(entry.row.WD1 ?? entry.row.WD10 ?? entry.row.wd1 ?? entry.row.wd10);
    const windSpeedMps = numberValue(entry.row.WS1 ?? entry.row.WS10 ?? entry.row.ws1 ?? entry.row.ws10);
    if (windDirectionDeg === undefined || windSpeedMps === undefined) continue;
    candidates.push({
      stn: station.stn, latitude: station.latitude, longitude: station.longitude, elevationM: station.elevationM,
      windDirectionDeg, windSpeedMps,
      temperatureC: numberValue(entry.row.TA ?? entry.row.ta),
      humidityPercent: numberValue(entry.row.HM ?? entry.row.hm),
      pressureHpa: numberValue(entry.row.PA ?? entry.row.pa),
      rainAmountMm: numberValue(entry.row["RN-60m"] ?? entry.row.RN60M ?? entry.row.RN_60M ?? entry.row["RN-HR1"]),
    });
  }
  const interpolated = interpolateAwsWeather({ latitude, longitude }, candidates);
  if (!interpolated || interpolated.temperatureC === undefined || interpolated.humidityPercent === undefined) return undefined;
  const selectedIds = interpolated.stations.map(station => station.stn);
  const selectedNames = selectedIds.map(stn => stationById.get(stn)?.name ?? `지점 ${stn}`);
  const latestFetchedAt = interpolated.stations.map(station => latestByStation.get(station.stn)?.fetchedAt).filter((value): value is string => Boolean(value)).sort().at(-1);
  const rainAmount = interpolated.rainAmountMm;
  return {
    temperatureC: interpolated.temperatureC,
    relativeHumidityPercent: interpolated.humidityPercent,
    windSpeedKmh: interpolated.windSpeedMps * 3.6,
    windDirectionDegrees: interpolated.windDirectionDeg,
    ...(rainAmount !== undefined && rainAmount >= 0 ? { precipitationAmountMm: rainAmount, precipitationAmountLabel: rainAmount === 0 ? "강수없음" : `${rainAmount.toFixed(1)}mm`, ...(rainAmount > 0 ? { precipitationType: "rain" as const } : {}) } : {}),
    observationSource: "aws",
    observationStationIds: selectedIds,
    observationStationNames: selectedNames,
    fetchedAt: latestFetchedAt ?? new Date().toISOString(),
    source: "kma",
  };
}

export async function fetchAwsWeather(latitude: number, longitude: number, key: string): Promise<PracticeWeather | undefined> {
  const latestConfirmedMinute = new Date(Math.floor((Date.now() - 60 * 1000) / 60_000) * 60_000);
  const params = new URLSearchParams({
    tm1: compactKst(new Date(latestConfirmedMinute.getTime() - 3 * 60 * 1000)),
    tm2: compactKst(latestConfirmedMinute),
    stn: "0",
    disp: "1",
    help: "0",
    authKey: key,
  });
  try {
    const response = await fetch(`${OBSERVATION_ENDPOINT}?${params.toString()}&_t=${Date.now()}`, {
      cache: "no-store",
      headers: { Accept: "text/plain, text/csv, application/json", "Cache-Control": "no-cache", Pragma: "no-cache" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const body = await response.text();
    if (!response.ok) {
      console.log(`[KMA] AWS observation HTTP_${response.status} stn=0 body=${body.slice(0, 240).replace(/\s+/g, " ")}`);
      return undefined;
    }
    const parsedRows = parseAwsObservationRows(body);
    const weather = parseAwsInterpolatedWeatherPayload(body, latitude, longitude);
    if (weather) {
      console.log(`[KMA] source=AWS stn=${weather.observationStationIds?.join(",") ?? "0"} fetchedAt=${weather.fetchedAt} mode=idw-3`);
    } else {
      const knownStations = new Set(parsedRows.map(row => numberValue(row.STN ?? row.stn)).filter((value): value is number => value !== undefined && AWS_STATIONS.some(station => station.stn === value))).size;
      console.log(`[KMA] AWS observation parsed-empty stn=0 rows=${parsedRows.length} knownStations=${knownStations} validCandidates=0 body=${body.slice(0, 240).replace(/\s+/g, " ")}`);
    }
    return weather;
  } catch (error) {
    console.log(`[KMA] AWS observation failed stn=0 error=${error instanceof Error ? error.name : "unknown"}`);
    return undefined;
  }
}
