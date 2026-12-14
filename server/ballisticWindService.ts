import type { AwsWindStation, GpsPosition, WindInterpolationResult } from "../shared/ballisticWind.js";
import { interpolateAwsWind } from "../shared/ballisticWind.js";
import { getKmaAuthKey } from "./kmaWeather.js";

const AWS_URL = "https://apihub.kma.go.kr/api/typ01/cgi-bin/url/nph-aws2_min";
const KST = 9 * 60 * 60 * 1000;

function object(value: unknown): Record<string, unknown> | undefined { return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined; }
function number(value: unknown): number | undefined { const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN; return Number.isFinite(n) ? n : undefined; }
function walk(value: unknown, visit: (item: Record<string, unknown>) => void): void { if (Array.isArray(value)) { value.forEach(item => walk(item, visit)); return; } const item = object(value); if (!item) return; visit(item); Object.values(item).forEach(child => walk(child, visit)); }
function compactKst(date: Date): string { const d = new Date(date.getTime() + KST); return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}${String(d.getUTCHours()).padStart(2, "0")}${String(d.getUTCMinutes()).padStart(2, "0")}`; }
function timestamp(value: unknown): string | undefined {
  const normalized = typeof value === "number" ? String(Math.trunc(value)) : typeof value === "string" ? value.trim() : "";
  if (!/^\d{12}$/.test(normalized)) return undefined;
  const utcMs = Date.UTC(Number(normalized.slice(0, 4)), Number(normalized.slice(4, 6)) - 1, Number(normalized.slice(6, 8)), Number(normalized.slice(8, 10)), Number(normalized.slice(10, 12)));
  return new Date(utcMs - KST).toISOString();
}

/** AWS 매분자료 API의 stn=0 응답에서 좌표가 함께 제공되는 경우에만 보간 후보를 구성한다. */
function parseStations(payload: unknown): AwsWindStation[] {
  const stations: AwsWindStation[] = [];
  walk(payload, row => {
    const stn = number(row.STN ?? row.stn);
    const latitude = number(row.LAT ?? row.lat ?? row.LATITUDE ?? row.latitude);
    const longitude = number(row.LON ?? row.lon ?? row.LONGITUDE ?? row.longitude);
    const windDirectionDeg = number(row.WD1 ?? row.WD10);
    const windSpeedMps = number(row.WS1 ?? row.WS10);
    if (stn === undefined || latitude === undefined || longitude === undefined || windDirectionDeg === undefined || windSpeedMps === undefined || windSpeedMps < 0) return;
    if (stations.some(candidate => candidate.stn === stn)) return;
    stations.push({ stn, latitude, longitude, windDirectionDeg, windSpeedMps, temperatureC: number(row.TA), humidityPercent: number(row.HM), pressureHpa: number(row.PA) });
  });
  return stations;
}

export async function getBallisticWind(position: GpsPosition): Promise<WindInterpolationResult | undefined> {
  const key = getKmaAuthKey();
  if (!key) return undefined;
  const now = new Date();
  const query = new URLSearchParams({ tm1: compactKst(new Date(now.getTime() - 10 * 60 * 1000)), tm2: compactKst(now), stn: "0", disp: "1", help: "0", authKey: key });
  try {
    const response = await fetch(`${AWS_URL}?${query}&_t=${Date.now()}`, { cache: "no-store", headers: { Accept: "text/plain, text/csv, application/json", "Cache-Control": "no-cache" }, signal: AbortSignal.timeout(5000) });
    const body = await response.text();
    if (!response.ok) { console.log(`[KMA] AWS wind HTTP_${response.status} stn=0 body=${body.slice(0, 180).replace(/\s+/g, " ")}`); return undefined; }
    let payload: unknown = body;
    try { payload = JSON.parse(body); } catch { /* AWS text/CSV 응답은 좌표가 포함된 경우에만 아래 공통 순회로 처리 */ }
    const stations = parseStations(payload);
    if (!stations.length) { console.log("[KMA] AWS wind parsed-empty stn=0"); return undefined; }
    return interpolateAwsWind(position, stations);
  } catch (error) { console.log(`[KMA] AWS wind failed stn=0 error=${error instanceof Error ? error.name : "unknown"}`); return undefined; }
}
