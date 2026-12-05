import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";
import { getServerWeather } from "./weatherService";
import handler from "../api/weather";

const meteo = { current: { temperature_2m: 12, relative_humidity_2m: 50, wind_speed_10m: 9, apparent_temperature: 10, time: "2026-12-03T00:00" } };
function json(value: unknown, status = 200) { return new Response(JSON.stringify(value), { status }); }
function kma(url: string) {
  const params = new URL(url).searchParams;
  return { response: { header: { resultCode: "00" }, body: { items: { item: Object.entries({ T1H: "5.1", REH: "82", WSD: "2", VEC: "90", PTY: "1", RN1: "0.5" }).map(([category, obsrValue]) => ({
    category, obsrValue, baseDate: params.get("base_date"), baseTime: params.get("base_time"), nx: Number(params.get("nx")), ny: Number(params.get("ny")),
  })) } } } };
}
async function request(url: string, method = "GET") {
  const headers: Record<string, string> = {};
  const result = { statusCode: 200, setHeader: (key: string, value: string) => { headers[key] = value; }, end: vi.fn() };
  await handler({ url, method } as IncomingMessage, result as unknown as ServerResponse);
  return { status: result.statusCode, headers, body: JSON.parse(result.end.mock.calls[0][0]) };
}

describe("날씨 공통 서비스·Vercel 함수", () => {
  beforeEach(() => { vi.stubEnv("KMA_API_KEY", ""); vi.stubEnv("OPENWEATHERMAP_API_KEY", ""); });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.useRealTimers(); });

  it("기상청 설정이 있으면 먼저 실황을 받고 외부 예비 요청은 생략한다", async () => {
    vi.stubEnv("KMA_API_KEY", "server-secret");
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async url => json(kma(String(url))));
    const result = await request("/api/weather?lat=37.5665&lng=126.9780");
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ source: "kma", temperatureC: 5.1, windSpeedKmh: 7.2 });
    expect(result.body).not.toHaveProperty("apparentTemperatureC");
    expect(result.body).not.toHaveProperty("precipitationProbabilityPercent");
    expect(JSON.stringify(result)).not.toContain("server-secret");
    expect(fetch).toHaveBeenCalledOnce();
    expect(String(fetch.mock.calls[0][0])).toContain("getUltraSrtNcst");
    expect(result.headers["Cache-Control"]).toContain("no-store");
    expect(result.headers["Vercel-CDN-Cache-Control"]).toBe("no-store");
  });

  it("Open-Meteo를 선택하면 서버가 Open-Meteo를 먼저 조회한다", async () => {
    vi.stubEnv("KMA_API_KEY", "server-secret");
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(json(meteo));
    const result = await request("/api/weather?lat=37.5&lng=127&source=open-meteo");
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ source: "open-meteo", temperatureC: 12 });
    expect(fetch).toHaveBeenCalledOnce();
    expect(String(fetch.mock.calls[0][0])).toContain("open-meteo.com");
  });

  it("키가 없으면 기상청을 건너뛰고 Open-Meteo를 사용한다", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(json(meteo));
    expect(await getServerWeather(37.5, 127)).toMatchObject({ source: "open-meteo", fetchedAt: "2026-12-03T00:00:00.000Z" });
    expect(fetch).toHaveBeenCalledOnce();
    expect(String(fetch.mock.calls[0][0])).toContain("open-meteo.com");
  });

  it("기상청 인증 오류는 즉시 예비 API로 전환한다", async () => {
    vi.stubEnv("KMA_API_KEY", "unapproved-key");
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(json({ response: { header: { resultCode: "30", resultMsg: "not registered" } } })).mockResolvedValueOnce(json(meteo));
    expect((await getServerWeather(37.5, 127))?.source).toBe("open-meteo");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("기상청 XML 오류와 Open-Meteo JSON 오류 후에도 OpenWeatherMap으로 넘어간다", async () => {
    vi.stubEnv("KMA_API_KEY", "test-key");
    vi.stubEnv("OPENWEATHERMAP_API_KEY", "backup-key");
    const fetch = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("<OpenAPI_ServiceResponse><error>denied</error></OpenAPI_ServiceResponse>"))
      .mockResolvedValueOnce(new Response("not-json"))
      .mockResolvedValueOnce(json({ main: { temp: 15, humidity: 70 }, wind: { speed: 3 }, dt: 1796256000 }));
    const weather = await getServerWeather(37.5, 127);
    expect(weather?.source).toBe("openweathermap");
    expect(weather?.windSpeedKmh).toBeCloseTo(10.8);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("본문 파싱이 지연되어도 timeout을 해제하지 않고 예비 API로 넘어간다", async () => {
    vi.useFakeTimers();
    vi.stubEnv("OPENWEATHERMAP_API_KEY", "backup-key");
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementationOnce(async (_url, init) => ({ ok: true, json: () => new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("timeout")))) }) as Response)
      .mockResolvedValueOnce(json({ main: { temp: 15, humidity: 70 }, wind: { speed: 3 }, dt: 1796256000 }));
    const work = getServerWeather(37.5, 127);
    await vi.advanceTimersByTimeAsync(4001);
    expect((await work)?.source).toBe("openweathermap");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each(["", "?lat=&lng=127", "?lat=37.5", "?lat=no&lng=127", "?lat=91&lng=127", "?lat=37&lng=181", "?lat=37&lat=38&lng=127"])("잘못된 좌표 %s는 상위 API를 호출하지 않는다", async query => {
    const fetch = vi.spyOn(globalThis, "fetch");
    expect((await request(`/api/weather${query}`)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("GET 외 요청은 405이고 허용 메서드를 반환한다", async () => {
    const result = await request("/api/weather?lat=37&lng=127", "POST");
    expect(result.status).toBe(405);
    expect(result.headers.Allow).toBe("GET");
  });

  it("모든 제공자 장애는 안전한 502 JSON으로 응답한다", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("URL might contain a secret"));
    const result = await request("/api/weather?lat=37&lng=127");
    expect(result.status).toBe(502);
    expect(result.body).toEqual({ error: "Weather providers unavailable" });
    expect(JSON.stringify(result)).not.toContain("secret");
  });
});
