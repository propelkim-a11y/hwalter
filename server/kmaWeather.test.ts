import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchKmaWeather,
  getKmaAuthKey,
  getKmaBaseTime,
  kmaObservationTimestamp,
  normalizeKmaAuthKey,
  parseKmaPrecipitation,
  parseKmaWeatherPayload,
  toKmaGrid,
} from "./kmaWeather";
import { fetchAwsWeather, parseAwsInterpolatedWeatherPayload, parseAwsObservationRows, parseAwsWeatherPayload } from "./awsWeather";

// Coordinates and release/missing-value rules are taken from the official
// 261019 guide and its 2610 grid spreadsheet:
// https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=FILE_000000007732424&fileDetailSn=1
const SEOUL = [37.5635694444444, 126.980008333333] as const;
const NOW = new Date("2026-12-03T00:45:00.000Z"); // 09:45 KST

type Values = Record<string, unknown>;
function payload(values: Values = {}, baseDate = "20261203", baseTime = "0900") {
  const defaults: Values = { T1H: "4.5", REH: "73", WSD: "2.5", VEC: "315", PTY: "0", RN1: "0" };
  return {
    response: {
      header: { resultCode: "00", resultMsg: "NORMAL_SERVICE" },
      body: {
        totalCount: 6,
        items: {
          item: Object.entries({ ...defaults, ...values }).map(([category, obsrValue]) => ({
            baseDate, baseTime, category, obsrValue, nx: 60, ny: 127,
          })),
        },
      },
    },
  };
}
function response(body: unknown, status = 200): Response {
	const isText = typeof body === "string" && !body.trimStart().startsWith("{") && !body.trimStart().startsWith("[");
	return new Response(isText ? body : JSON.stringify(body), { status, headers: { "Content-Type": isText ? "text/plain" : "application/json" } });
}
function errorPayload(resultCode: string) {
  return { response: { header: { resultCode, resultMsg: "provider error" } } };
}
function parsedWeather(values: Values = {}, date?: string, time?: string) {
  const result = parseKmaWeatherPayload(payload(values, date, time));
  expect(result.kind).toBe("weather");
  if (result.kind !== "weather") throw new Error("Expected weather");
  return result.weather;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv("KMA_API_KEY", "test/key+value=");
  vi.stubEnv("KMA_AWS_ENABLED", "false");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("official DFS / Lambert grid", () => {
  it.each([
    [SEOUL[0], SEOUL[1], 60, 127],
    [35.1770194444444, 129.076952777777, 98, 76],
    [33.4963111111111, 126.533208333333, 53, 38], // Jeju City, not provincial office (52,38)
    [33.4856944444444, 126.500333333333, 52, 38],
  ])("converts official coordinate (%s, %s) to (%s, %s)", (lat, lon, nx, ny) => {
    expect(toKmaGrid(lat, lon)).toEqual({ nx, ny });
  });
  it.each([
    [40.7128, -74.006], [51.5072, -0.1276], [35.6762, 139.6503],
    [-33.8688, 151.2093], [0, 0], [NaN, 127], [37, Infinity],
    [90, 127], [-90, 127], [91, 127], [37, 181], [37, -181],
  ])("skips invalid/out-of-grid coordinate (%s, %s)", (lat, lon) => {
    expect(toKmaGrid(lat, lon)).toBeUndefined();
  });
});

describe("KST availability and actual observation timestamp", () => {
  it.each([
    ["2026-12-03T00:09:59.999Z", "20261203", "0900"],
    ["2026-12-03T00:10:00.000Z", "20261203", "0910"],
    ["2026-12-03T00:39:59.999Z", "20261203", "0930"],
    ["2026-12-03T00:40:00.000Z", "20261203", "0940"],
    ["2026-12-02T14:59:59.999Z", "20261202", "2350"],
    ["2026-12-02T15:00:00.000Z", "20261203", "0000"],
    ["2026-12-31T14:59:59.999Z", "20261231", "2350"],
    ["2026-12-31T15:00:00.000Z", "20270101", "0000"],
  ])("selects latest available 10-minute slot for %s", (iso, baseDate, baseTime) => {
    expect(getKmaBaseTime(new Date(iso))).toEqual({ baseDate, baseTime });
  });
  it("previous 10-minute slot crosses the KST year boundary", () => {
    expect(getKmaBaseTime(new Date("2026-12-31T15:00:00.000Z"), 1))
      .toEqual({ baseDate: "20261231", baseTime: "2350" });
  });
  it("converts response KST time into UTC, including leap-day and year boundaries", () => {
    expect(kmaObservationTimestamp("20270101", "0000")).toBe("2026-12-31T15:00:00.000Z");
    expect(kmaObservationTimestamp("20240229", "0010")).toBe("2024-02-28T15:10:00.000Z");
  });
  it.each([
    ["20260229", "0900"], ["20261301", "0900"], ["20261200", "0900"],
    ["20261203", "2400"], ["20261203", "0960"], ["20261203", "9"],
    ["2026-12-03", "0900"], [undefined, "0900"], ["20261203", undefined],
  ])("rejects invalid response timestamp %s/%s", (date, time) => {
    expect(kmaObservationTimestamp(date, time)).toBeUndefined();
  });
});

describe("service key", () => {
  it("supports the existing KMA_SERVICE_KEY alias and prefers KMA_API_KEY", () => {
    vi.stubEnv("KMA_API_KEY", "");
    vi.stubEnv("KMA_SERVICE_KEY", "legacy/auth+key=");
    expect(getKmaAuthKey()).toBe("legacy/auth+key=");
    vi.stubEnv("KMA_API_KEY", "standard/auth+key=");
    expect(getKmaAuthKey()).toBe("standard/auth+key=");
  });

  it("accepts a decoded key unchanged including plus characters", () => {
    expect(normalizeKmaAuthKey("  abc/xyz+123=  ")).toBe("abc/xyz+123=");
  });
  it("decodes a portal Encoding key exactly once", () => {
    expect(normalizeKmaAuthKey("abc%2Fxyz%2B123%3D")).toBe("abc/xyz+123=");
    expect(normalizeKmaAuthKey("abc%252Fxyz")).toBe("abc%2Fxyz");
  });
  it.each([undefined, "", "   ", "bad%key"])("rejects missing/malformed key %s", key => {
    expect(normalizeKmaAuthKey(key)).toBeUndefined();
  });
});

describe("observation parser", () => {
  it("parses the KMA API Hub flat item response", () => {
    const result = parseKmaWeatherPayload({
      resultCode: "00",
      resultMsg: "NORMAL_SERVICE",
      dataType: "JSON",
      item: Object.entries({ T1H: "7.2", REH: "61", WSD: "3", VEC: "180", PTY: "0", RN1: "0" })
        .map(([category, obsrValue]) => ({ category, obsrValue, baseDate: "20261203", baseTime: "0900", nx: 60, ny: 127 })),
    });
    expect(result.kind).toBe("weather");
    if (result.kind === "weather") expect(result.weather.source).toBe("kma");
  });
  it("returns real observations in UI units with no invented apparent temperature or probability", () => {
    const weather = parsedWeather();
    expect(weather).toEqual({
      temperatureC: 4.5,
      relativeHumidityPercent: 73,
      windSpeedKmh: 9,
      windDirectionDegrees: 315,
      precipitationAmountMm: 0,
      precipitationAmountLabel: "강수없음",
      fetchedAt: "2026-12-03T00:00:00.000Z",
      source: "kma",
    });
    expect(weather.apparentTemperatureC).toBeUndefined();
    expect(weather.precipitationProbabilityPercent).toBeUndefined();
    expect(weather.precipitationType).toBeUndefined();
  });
  it.each([
    [0, undefined], [1, "rain"], [2, "mixed"], [3, "snow"],
    [4, "rain"], [5, "rain"], [6, "mixed"], [7, "snow"],
    [-999, undefined], [1.5, undefined], [9, undefined],
  ])("maps PTY %s to %s", (code, expected) => {
    expect(parsedWeather({ PTY: String(code) }).precipitationType).toBe(expected);
  });
  it("preserves measured RN1 and response observation time rather than request time", () => {
    const weather = parsedWeather({ RN1: "1.1", T1H: "-5.4", WSD: "0" }, "20261202", "2300");
    expect(weather.precipitationAmountMm).toBe(1.1);
    expect(weather.precipitationAmountLabel).toBe("1.1mm");
    expect(weather.temperatureC).toBe(-5.4);
    expect(weather.windSpeedKmh).toBe(0);
    expect(weather.fetchedAt).toBe("2026-12-02T14:00:00.000Z");
  });
  it.each([
    ["T1H", "-999"], ["T1H", "-998.9"], ["T1H", "900"], ["T1H", "61"],
    ["T1H", "-101"], ["REH", "101"], ["REH", "-1"], ["WSD", "-0.1"],
    ["WSD", "999"], ["WSD", "151"], ["T1H", "NaN"], ["REH", ""],
    ["REH", " "], ["WSD", null], ["WSD", undefined], ["T1H", true],
  ])("rejects missing or implausible required observation %s=%s", (category, value) => {
    expect(parseKmaWeatherPayload(payload({ [category]: value }))).toEqual({ kind: "no-data" });
  });
  it("accepts numeric observation values including zero", () => {
    const weather = parsedWeather({ T1H: 0, REH: 0, WSD: 0 });
    expect(weather.temperatureC).toBe(0);
    expect(weather.relativeHumidityPercent).toBe(0);
    expect(weather.windSpeedKmh).toBe(0);
  });
  it.each([undefined, null, "-999", "-998.9", "900", "361", "-1", "bad"])("omits invalid optional VEC %s", value => {
    const weather = parsedWeather({ VEC: value });
    expect(weather).not.toHaveProperty("windDirectionDegrees");
  });
  it("does not combine required values from different response times", () => {
    const data = payload();
    data.response.body.items.item.find(item => item.category === "REH")!.baseTime = "0800";
    expect(parseKmaWeatherPayload(data)).toEqual({ kind: "no-data" });
  });
  it.each(["03", "3"])("marks result code %s as eligible for one previous-hour attempt", code => {
    expect(parseKmaWeatherPayload(errorPayload(code))).toEqual({ kind: "no-data" });
  });
  it.each(["20", "22", "23", "30", "31", "99"])("does not retry provider error %s", code => {
    expect(parseKmaWeatherPayload(errorPayload(code))).toEqual({ kind: "error" });
  });
  it.each([null, {}, { response: {} }, "<xml>error</xml>"])("handles malformed envelopes safely", data => {
    expect(parseKmaWeatherPayload(data)).toEqual({ kind: "error" });
  });
});

describe("AWS 매분자료 우선 경로", () => {
  it("AWS JSON 응답의 최신 관측값을 앱 날씨 단위로 변환한다", () => {
    expect(parseAwsWeatherPayload({
      response: { item: [{ TM: "202612030940", STN: 413, TA: "4.2", HM: "68", WD1: "270", WS1: "3.5", "RN-60m": "0.4" }] },
    })).toEqual({
      temperatureC: 4.2,
      relativeHumidityPercent: 68,
      windSpeedKmh: 12.6,
      windDirectionDegrees: 270,
      precipitationAmountMm: 0.4,
      precipitationAmountLabel: "0.4mm",
      precipitationType: "rain",
      observationSource: "aws",
      fetchedAt: "2026-12-03T00:40:00.000Z",
      source: "kma",
    });
  });

	it("필수 AWS 관측값이 없으면 사용할 수 없는 자료로 처리한다", () => {
		expect(parseAwsWeatherPayload({ item: [{ TM: "202612030940", TA: "4.2", HM: "-999", WS1: "3.5" }] })).toBeUndefined();
	});

	it("공식 AWS CSV/text 응답의 헤더와 값을 파싱한다", () => {
		const payload = [
			"TM,STN,WD1,WS1,TA,HM,PA,RN-60m",
			"202612030940,413,270,3.5,4.2,68,1012.4,0.0",
		].join("\n");
		expect(parseAwsObservationRows(payload)[0]).toMatchObject({ TM: "202612030940", STN: "413", TA: "4.2", HM: "68" });
		expect(parseAwsWeatherPayload(payload)?.observationSource).toBe("aws");
	});

	it("AWS 고정폭 text 응답의 YYMMDDHHMI 헤더를 파싱한다", () => {
		const payload = [
			"# YYMMDDHHMI STN WD1 WS1 WDS WSS WD10 WS10 TA RE RN-15m RN-60m RN-12H RN-DAY HM PA PS TD",
			"202612030940 413 270 3.5 270 5.0 275 3.2 4.2 0 0 0.0 0.0 0.0 68 1012.4 1015.1 -0.8",
		].join("\n");
		expect(parseAwsWeatherPayload(payload)).toMatchObject({ temperatureC: 4.2, relativeHumidityPercent: 68, windSpeedKmh: 12.6, observationSource: "aws" });
	});

		it("GPS 주변 AWS 3개소를 거리 역가중해 보간하고 관측소를 반환한다", () => {
		const payload = [
			"TM,STN,WD1,WS1,TA,HM,PA,RN-60m",
			"202612030940,413,270,3.5,4.2,68,1012.4,0.0",
			"202612030940,116,180,2.0,2.0,60,1010.0,0.3",
			"202612030940,119,90,4.0,6.0,72,1014.0,0.0",
		].join("\n");
		const weather = parseAwsInterpolatedWeatherPayload(payload, ...SEOUL);
		expect(weather?.observationStationIds).toEqual([413, 116, 119]);
		expect(weather?.observationStationNames).toEqual(["광진", "관악(레) *", "수원"]);
		expect(weather?.windSpeedKmh).toBeGreaterThan(0);
			expect(weather?.temperatureC).toBeGreaterThan(2);
		});

		it("최신 행의 결측값 대신 같은 관측소의 이전 유효 행을 사용한다", () => {
			const payload = [
				"TM,STN,WD1,WS1,TA,HM,PA,RN-60m",
				"202612030940,413,-99.9,-99.9,-99.9,-99.9,1012.4,-99.9",
				"202612030939,413,270,3.5,4.2,68,1012.4,0.0",
				"202612030940,116,180,2.0,2.0,60,1010.0,0.3",
			].join("\n");
			const weather = parseAwsInterpolatedWeatherPayload(payload, ...SEOUL);
			expect(weather?.observationStationIds).toContain(413);
			expect(weather?.temperatureC).toBeGreaterThan(2);
			expect(weather?.windSpeedKmh).toBeGreaterThan(0);
		});

	it("관측소 목록 API 없이 AWS 전체 지점을 한 번에 조회한다", async () => {
		vi.stubEnv("KMA_AWS_ENABLED", "true");
		const fetchMock = vi.fn()
			.mockResolvedValueOnce(response("TM,STN,WD1,WS1,TA,HM,PA,RN-60m\n202612030940,413,270,3.5,4.2,68,1012.4,0"));
		vi.stubGlobal("fetch", fetchMock);
		const weather = await fetchAwsWeather(...SEOUL, "test/key+value=");
		expect(weather?.temperatureC).toBe(4.2);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		const requestUrl = new URL(fetchMock.mock.calls[0][0]);
		expect(requestUrl.pathname).toContain("nph-aws2_min");
		expect(requestUrl.searchParams.get("stn")).toBe("0");
		expect(requestUrl.searchParams.get("disp")).toBe("1");
		expect(requestUrl.searchParams.get("tm1")).toBe("202612030941");
		expect(requestUrl.searchParams.get("tm2")).toBe("202612030944");
	});
});

describe("RN1 amount and labels", () => {
  it.each([
    ["0", { precipitationAmountMm: 0, precipitationAmountLabel: "강수없음" }],
    [0.3, { precipitationAmountMm: 0.3, precipitationAmountLabel: "0.3mm" }],
    ["30", { precipitationAmountMm: 30, precipitationAmountLabel: "30mm" }],
    ["50.5mm", { precipitationAmountMm: 50.5, precipitationAmountLabel: "50.5mm" }],
    ["1mm 미만", { precipitationAmountLabel: "1mm 미만" }],
    ["30.0~50.0mm", { precipitationAmountLabel: "30.0~50.0mm" }],
    ["50.0mm 이상", { precipitationAmountLabel: "50.0mm 이상" }],
    ["강수없음", { precipitationAmountMm: 0, precipitationAmountLabel: "강수없음" }],
    ["-999", {}], ["-998.9", {}], ["999", {}], ["-", {}], ["", {}],
    [null, {}], [undefined, {}], ["not precipitation", {}],
  ])("parses RN1 %s without interpreting ranges as precise amounts", (value, expected) => {
    expect(parseKmaPrecipitation(value)).toEqual(expected);
  });
});

describe("fetchKmaWeather", () => {
  it.each(["abc/xyz+123=", "abc%2Fxyz%2B123%3D"])("sends key %s with exactly one URL encoding", async key => {
    vi.stubEnv("KMA_API_KEY", key);
    const fetchMock = vi.fn().mockResolvedValue(response(payload({}, "20261203", "0940")));
    vi.stubGlobal("fetch", fetchMock);
    expect((await fetchKmaWeather(...SEOUL))?.source).toBe("kma");
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe("https://apihub.kma.go.kr/api/typ02/openApi/VilageFcstInfoService_2.0/getUltraSrtNcst");
    expect(url.searchParams.get("authKey")).toBe("abc/xyz+123=");
    expect(url.href).not.toContain("%252F");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      authKey: "abc/xyz+123=", pageNo: "1", numOfRows: "100", dataType: "JSON",
      base_date: "20261203", base_time: "0940", nx: "60", ny: "127",
    });
    expect(url.searchParams.get("_t")).toMatch(/^\d+$/);
    expect(url.searchParams.has("serviceKey")).toBe(false);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: "no-store", signal: expect.any(AbortSignal) });
  });
  it("skips network when no server service key is configured", async () => {
    vi.stubEnv("KMA_API_KEY", " ");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchKmaWeather(...SEOUL)).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("skips foreign or invalid coordinates before any network request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchKmaWeather(40.7128, -74.006)).toBeUndefined();
    expect(await fetchKmaWeather(NaN, 127)).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it.each([
    ["03 result", errorPayload("03")],
    ["empty body", { response: { header: { resultCode: "00" }, body: { items: "", totalCount: 0 } } }],
    ["empty items", { response: { header: { resultCode: "00" }, body: { items: { item: [] } } } }],
    ["missing mandatory observation", payload({ T1H: "-998.9" })],
  ])("queries exactly the previous 10-minute slot once after %s", async (_name, first) => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(first))
      .mockResolvedValueOnce(response(payload({ PTY: "6" }, "20261203", "0930")));
    vi.stubGlobal("fetch", fetchMock);
    const weather = await fetchKmaWeather(...SEOUL);
    expect(weather?.precipitationType).toBe("mixed");
    expect(weather?.fetchedAt).toBe("2026-12-03T00:30:00.000Z");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls.map(call => new URL(call[0]).searchParams.get("base_time"))).toEqual(["0940", "0930"]);
  });
  it("does not accept an older observation returned for the latest slot", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(payload({}, "20261203", "0930")))
      .mockResolvedValueOnce(response(payload({ PTY: "3" }, "20261203", "0930")));
    vi.stubGlobal("fetch", fetchMock);
    const weather = await fetchKmaWeather(...SEOUL);
    expect(weather?.fetchedAt).toBe("2026-12-03T00:30:00.000Z");
    expect(weather?.precipitationType).toBe("snow");
    expect(fetchMock.mock.calls.map(call => new URL(call[0]).searchParams.get("base_time"))).toEqual(["0940", "0930"]);
  });
  it("does not retry a third 10-minute slot if both attempts have no data", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => response(errorPayload("03")));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchKmaWeather(...SEOUL)).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("previous 10-minute retry crosses midnight and year-end correctly", async () => {
    vi.setSystemTime(new Date("2026-12-31T15:00:00.000Z"));
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(errorPayload("03")))
      .mockResolvedValueOnce(response(payload({}, "20261231", "2350")));
    vi.stubGlobal("fetch", fetchMock);
    expect((await fetchKmaWeather(...SEOUL))?.fetchedAt).toBe("2026-12-31T14:50:00.000Z");
    expect(fetchMock.mock.calls.map(call => {
      const url = new URL(call[0]);
      return [url.searchParams.get("base_date"), url.searchParams.get("base_time")];
    })).toEqual([["20270101", "0000"], ["20261231", "2350"]]);
  });
  it.each(["20", "22", "23", "30", "31"])("returns fallback without retry for auth/quota error %s", async code => {
    const fetchMock = vi.fn().mockResolvedValue(response(errorPayload(code)));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchKmaWeather(...SEOUL)).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it.each(["<OpenAPI_ServiceResponse><returnReasonCode>30</returnReasonCode></OpenAPI_ServiceResponse>", "not json"])("safely handles non-JSON gateway response without retry", async body => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(body));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchKmaWeather(...SEOUL)).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it.each([401, 403, 429, 500])("does not retry HTTP error %s", async status => {
    const fetchMock = vi.fn().mockResolvedValue(response({}, status));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchKmaWeather(...SEOUL)).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("does not propagate or log errors containing a secret URL", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const fetchMock = vi.fn().mockRejectedValue(new Error("URL includes serviceKey=test-secret"));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchKmaWeather(...SEOUL)).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });
  it("aborts a stalled fetch after 2.5 seconds even when fetch ignores the signal", async () => {
    const fetchMock = vi.fn().mockImplementation(() => new Promise(() => undefined));
    vi.stubGlobal("fetch", fetchMock);
    const promise = fetchKmaWeather(...SEOUL);
    await vi.advanceTimersByTimeAsync(2500);
    expect(await promise).toBeUndefined();
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("timeout covers stalled JSON body parsing after response headers", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => new Promise(() => undefined) });
    vi.stubGlobal("fetch", fetchMock);
    const promise = fetchKmaWeather(...SEOUL);
    await vi.advanceTimersByTimeAsync(2500);
    expect(await promise).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("keeps two observation attempts within the 5-second aggregate network budget", async () => {
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => new Promise(resolve => setTimeout(() => resolve(response(errorPayload("03"))), 2400)))
      .mockImplementationOnce(() => new Promise(() => undefined));
    vi.stubGlobal("fetch", fetchMock);
    const startedAt = Date.now();
    const promise = fetchKmaWeather(...SEOUL);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await promise).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(Date.now() - startedAt).toBeLessThanOrEqual(5000);
    expect(fetchMock.mock.calls[1][1].signal.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("clears the timeout after a successful request", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response(payload())));
    await fetchKmaWeather(...SEOUL);
    expect(vi.getTimerCount()).toBe(0);
  });
});
