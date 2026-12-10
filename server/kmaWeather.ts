import type { PracticeWeather } from "../client/src/lib/weather";
import { fetchAwsWeather } from "./awsWeather.js";

/**
 * Official KMA API Hub specification:
 * https://apihub.kma.go.kr/specs/09-forecast-warning/01-short-term-forecast/04-village-forecast-query/01-very-short-nowcast.yml
 * API Hub uses the authKey query parameter and a 149 × 253 DFS grid.
 * Never log a request URL or propagate provider errors.
 */
const KMA_ENDPOINT = "https://apihub.kma.go.kr/api/typ02/openApi/VilageFcstInfoService_2.0/getUltraSrtNcst";
const HOUR_MS = 60 * 60 * 1000;
const TEN_MINUTES_MS = 10 * 60 * 1000;
const KST_OFFSET_MS = 9 * HOUR_MS;
const REQUEST_TIMEOUT_MS = 2500;
const TOTAL_TIMEOUT_MS = 5000;

type KmaGrid = { nx: number; ny: number };
export type KmaBaseTime = { baseDate: string; baseTime: string };
type ParsedKmaWeather =
  | { kind: "weather"; weather: PracticeWeather }
  | { kind: "no-data" }
  | { kind: "error" };

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

/** Log provider diagnostics without exposing the service key or full request URL. */
function logKmaResult(payload: unknown, base: KmaBaseTime, grid: KmaGrid): void {
  const root = record(payload);
  const response = record(root?.response);
  const header = record(response?.header);
  const resultCode = String(header?.resultCode ?? root?.resultCode ?? "UNKNOWN").replace(/[\r\n]/g, "").slice(0, 32);
  const resultMsg = String(header?.resultMsg ?? root?.resultMsg ?? "").replace(/[\r\n]/g, "").slice(0, 160);
  // console.log is intentionally used instead of console.info for Vercel log-stream compatibility.
  console.log(`[KMA] resultCode=${resultCode} resultMsg=${resultMsg || "-"} baseDate=${base.baseDate} baseTime=${base.baseTime} nx=${grid.nx} ny=${grid.ny}`);
}

function logKmaTransport(status: number | string, base: KmaBaseTime, grid: KmaGrid, detail = "-"): void {
  const safeDetail = detail.replace(/[\r\n]/g, "").slice(0, 160);
  console.log(`[KMA] transport=${String(status).replace(/[\r\n]/g, "")} detail=${safeDetail} baseDate=${base.baseDate} baseTime=${base.baseTime} nx=${grid.nx} ny=${grid.ny}`);
}

/** KMA's Lambert conformal conic / DFS projection, using one-based grid indices. */
export function toKmaGrid(latitude: number, longitude: number): KmaGrid | undefined {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
    || latitude <= -90 || latitude >= 90 || longitude < -180 || longitude > 180) return undefined;

  const rad = Math.PI / 180;
  const re = 6371.00877 / 5;
  const slat1 = 30 * rad;
  const slat2 = 60 * rad;
  const sn = Math.log(Math.cos(slat1) / Math.cos(slat2))
    / Math.log(Math.tan(Math.PI / 4 + slat2 / 2) / Math.tan(Math.PI / 4 + slat1 / 2));
  const sf = Math.pow(Math.tan(Math.PI / 4 + slat1 / 2), sn) * Math.cos(slat1) / sn;
  const ro = re * sf / Math.pow(Math.tan(Math.PI / 4 + 38 * rad / 2), sn);
  const ra = re * sf / Math.pow(Math.tan(Math.PI / 4 + latitude * rad / 2), sn);
  let theta = longitude * rad - 126 * rad;
  if (theta > Math.PI) theta -= 2 * Math.PI;
  if (theta < -Math.PI) theta += 2 * Math.PI;
  theta *= sn;

  // Official C sample: xo=210/5, yo=675/5, then int(projected + 1.5).
  const nx = Math.floor(ra * Math.sin(theta) + 43 + 0.5);
  const ny = Math.floor(ro - ra * Math.cos(theta) + 136 + 0.5);
  if (!Number.isFinite(nx) || !Number.isFinite(ny) || nx < 1 || nx > 149 || ny < 1 || ny > 253) return undefined;
  return { nx, ny };
}

/** Latest 10-minute KMA observation slot, independent of server timezone. */
export function getKmaBaseTime(now: Date = new Date(), slotsBack = 0): KmaBaseTime {
  const shifted = new Date(
    Math.floor((now.getTime() + KST_OFFSET_MS) / TEN_MINUTES_MS) * TEN_MINUTES_MS
      - slotsBack * TEN_MINUTES_MS,
  );
  const baseDate = `${shifted.getUTCFullYear()}${String(shifted.getUTCMonth() + 1).padStart(2, "0")}${String(shifted.getUTCDate()).padStart(2, "0")}`;
  return { baseDate, baseTime: `${String(shifted.getUTCHours()).padStart(2, "0")}${String(shifted.getUTCMinutes()).padStart(2, "0")}` };
}

/** Parse the actual response observation time; never substitute request/receipt time. */
export function kmaObservationTimestamp(baseDate: unknown, baseTime: unknown): string | undefined {
  if (typeof baseDate !== "string" || typeof baseTime !== "string"
    || !/^\d{8}$/.test(baseDate) || !/^\d{4}$/.test(baseTime)) return undefined;
  const year = Number(baseDate.slice(0, 4));
  const month = Number(baseDate.slice(4, 6));
  const day = Number(baseDate.slice(6, 8));
  const hour = Number(baseTime.slice(0, 2));
  const minute = Number(baseTime.slice(2, 4));
  if (year < 2000 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return undefined;
  const local = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (local.getUTCFullYear() !== year || local.getUTCMonth() !== month - 1 || local.getUTCDate() !== day) return undefined;
  return new Date(local.getTime() - KST_OFFSET_MS).toISOString();
}

/** Decode an Encoding key once, then let URLSearchParams encode it exactly once. */
export function normalizeKmaAuthKey(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  try {
    return decodeURIComponent(trimmed);
  } catch {
    return undefined;
  }
}

/** 표준 이름과 기존 Vercel 설정 이름을 모두 서버에서만 호환한다. */
export function getKmaAuthKey(): string | undefined {
  return normalizeKmaAuthKey(process.env.KMA_API_KEY || process.env.KMA_SERVICE_KEY);
}

function observationNumber(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== "number" && typeof value !== "string") return undefined;
  if (typeof value === "string" && (!value.trim() || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim()))) return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number > -900 && number < 900 && number >= min && number <= max
    ? number : undefined;
}

function precipitationType(value: unknown): PracticeWeather["precipitationType"] {
  const code = observationNumber(value, 0, 7);
  if (code === 1 || code === 4 || code === 5) return "rain";
  if (code === 2 || code === 6) return "mixed";
  if (code === 3 || code === 7) return "snow";
  return undefined;
}

/** RN1 is numeric mm for observations, unlike forecast RN1/PCP ranges. */
export function parseKmaPrecipitation(value: unknown): {
  precipitationAmountMm?: number;
  precipitationAmountLabel?: string;
} {
  const amount = observationNumber(value, 0, 899.999);
  if (amount !== undefined) {
    return { precipitationAmountMm: amount, precipitationAmountLabel: amount === 0 ? "강수없음" : `${amount}mm` };
  }
  // Preserve meaningful provider labels without inventing an exact mm amount.
  if (typeof value !== "string") return {};
  const label = value.trim();
  if (label === "강수없음") return { precipitationAmountMm: 0, precipitationAmountLabel: label };
  if (/^\d+(?:\.\d+)?\s*mm\s*(?:미만|이상)$/.test(label)
    || /^\d+(?:\.\d+)?\s*~\s*\d+(?:\.\d+)?\s*mm$/.test(label)) {
    return { precipitationAmountLabel: label };
  }
  const withUnit = label.match(/^(\d+(?:\.\d+)?)\s*mm$/);
  return withUnit ? parseKmaPrecipitation(withUnit[1]) : {};
}

export function parseKmaWeatherPayload(payload: unknown): ParsedKmaWeather {
  const root = record(payload);
  const rootArray = Array.isArray(payload) ? payload : undefined;
  const response = record(root?.response);
  const envelope = response ?? root;
  const header = record(response?.header);
  const code = header?.resultCode ?? root?.resultCode ?? (rootArray ? "00" : undefined);
  if (code === "03" || code === "3" || code === 3) return { kind: "no-data" };
  if (code !== "00" && code !== "0" && code !== 0) return { kind: "error" };
  const body = record(envelope?.body);
  const itemsContainer = record(body?.items) ?? record(envelope?.items);
  const rawItems = itemsContainer?.item ?? envelope?.item ?? rootArray;
  const items = Array.isArray(rawItems)
    ? rawItems
    : record(rawItems)
      ? [rawItems]
      : root?.category !== undefined
        ? [root]
        : [];
  if (items.length === 0) return { kind: "no-data" };

  // Never combine mandatory fields from different observation times.
  const observations = new Map<string, Map<string, unknown>>();
  for (const rawItem of items) {
    const item = record(rawItem);
    const timestamp = kmaObservationTimestamp(item?.baseDate, item?.baseTime);
    if (!item || !timestamp || typeof item.category !== "string") continue;
    let values = observations.get(timestamp);
    if (!values) {
      values = new Map();
      observations.set(timestamp, values);
    }
    values.set(item.category, item.obsrValue);
  }
  for (const [fetchedAt, values] of Array.from(observations.entries()).sort(([a], [b]) => b.localeCompare(a))) {
    // Broad physical bounds also reject sentinels and nonsensical provider data.
    const temperatureC = observationNumber(values.get("T1H"), -100, 60);
    const relativeHumidityPercent = observationNumber(values.get("REH"), 0, 100);
    const windSpeedMps = observationNumber(values.get("WSD"), 0, 150);
    if (temperatureC === undefined || relativeHumidityPercent === undefined || windSpeedMps === undefined) continue;
    const windDirectionDegrees = observationNumber(values.get("VEC"), 0, 360);
    const type = precipitationType(values.get("PTY"));
    return {
      kind: "weather",
      weather: {
        temperatureC,
        relativeHumidityPercent,
        windSpeedKmh: windSpeedMps * 3.6,
        ...(windDirectionDegrees !== undefined ? { windDirectionDegrees } : {}),
        ...(type ? { precipitationType: type } : {}),
        ...parseKmaPrecipitation(values.get("RN1")),
        fetchedAt,
        source: "kma",
        // No apparent temperature or precipitation probability in this API.
      },
    };
  }
  return { kind: "no-data" };
}

async function requestObservation(
  key: string,
  grid: KmaGrid,
  base: KmaBaseTime,
  timeoutMs: number,
): Promise<ParsedKmaWeather> {
  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  // Race the entire operation, including body parsing: mocks/nonconforming fetch
  // implementations may ignore AbortSignal or stall after headers arrive.
  const expired = new Promise<ParsedKmaWeather>(resolve => {
    timeout = setTimeout(() => {
      controller.abort();
      resolve({ kind: "error" });
    }, timeoutMs);
  });
  const operation = async (): Promise<ParsedKmaWeather> => {
    try {
      const params = new URLSearchParams({
        authKey: key,
        pageNo: "1",
        numOfRows: "100",
        dataType: "JSON",
        base_date: base.baseDate,
        base_time: base.baseTime,
        nx: String(grid.nx),
        ny: String(grid.ny),
      });
      // 같은 10분 슬롯이라도 중간 프록시가 이전 응답을 재사용하지 않도록
      // 요청마다 고유한 쿼리를 추가한다. KMA API는 알 수 없는 쿼리 항목을 무시한다.
      const response = await fetch(`${KMA_ENDPOINT}?${params.toString()}&_t=${Date.now()}`, {
        signal: controller.signal,
        cache: "no-store",
        headers: { Accept: "application/json", "Cache-Control": "no-cache", Pragma: "no-cache" },
      });
      if (!response.ok) {
        logKmaTransport(`HTTP_${response.status}`, base, grid, "non-2xx response");
        return { kind: "error" };
      }
      // Gateway auth/quota errors can be XML even when dataType=JSON.
      let payload: unknown;
      try {
        payload = await response.json() as unknown;
      } catch {
        logKmaTransport("INVALID_JSON", base, grid, "response body was not JSON");
        return { kind: "error" };
      }
      logKmaResult(payload, base, grid);
      const parsed = parseKmaWeatherPayload(payload);
      // 요청한 슬롯보다 오래된 응답을 성공으로 처리하지 않는다. 이런 응답은
      // 자료 미제공으로 간주해 기존의 직전 10분 슬롯 재조회 정책을 사용한다.
      if (parsed.kind === "weather" && parsed.weather.fetchedAt !== kmaObservationTimestamp(base.baseDate, base.baseTime)) {
        return { kind: "no-data" };
      }
      return parsed;
    } catch {
      return { kind: "error" };
    }
  };
  try {
    return await Promise.race([operation(), expired]);
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
  }
}

/** Server-only KMA provider. Missing or stale observations are reported as unavailable. */
export async function fetchKmaWeather(latitude: number, longitude: number): Promise<PracticeWeather | undefined> {
  const key = getKmaAuthKey();
  const grid = toKmaGrid(latitude, longitude);
  if (!key || !grid) return undefined;
  // API Hub AWS 매분자료를 우선 사용한다. AWS 활용신청이 아직 없는 환경은
  // KMA_AWS_ENABLED=false로 기존 초단기실황 격자 조회만 사용할 수 있다.
  if (process.env.KMA_AWS_ENABLED !== "false") {
    const awsWeather = await fetchAwsWeather(latitude, longitude, key);
    if (awsWeather) return awsWeather;
  }
  const now = new Date();
  const deadline = now.getTime() + TOTAL_TIMEOUT_MS;
  for (let slotsBack = 0; slotsBack <= 1; slotsBack++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return undefined;
    const result = await requestObservation(key, grid, getKmaBaseTime(now, slotsBack), Math.min(REQUEST_TIMEOUT_MS, remaining));
    if (result.kind === "weather") return result.weather;
    // No retries for authentication, quota, network, timeout or malformed JSON.
    if (result.kind !== "no-data") return undefined;
  }
  return undefined;
}
