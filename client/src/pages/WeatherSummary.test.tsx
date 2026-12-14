/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { WeatherSummary } from "./Home";
import type { PracticeWeather } from "@/lib/weather";

const weather: PracticeWeather = { temperatureC: 5.1, relativeHumidityPercent: 82, windSpeedKmh: 7.2, windDirectionDegrees: 90, precipitationType: "rain", precipitationAmountMm: 0.5, fetchedAt: "2026-12-03T00:00:00.000Z", source: "kma" };
afterEach(cleanup);

describe("기상청 실황 카드", () => {
  it("기상청 출처·KST 실제 시각·1시간 강수량을 표시하고 체감·확률 수치를 만들지 않는다", () => {
    render(<WeatherSummary weather={weather} />);
    expect(screen.getByLabelText("날씨 정보 출처").textContent).toContain("기상청 초단기실황");
    expect(screen.getByLabelText("날씨 기준 시각").textContent).toContain("2026.12.03 09:00");
    expect(screen.getByLabelText("1시간 강수량").textContent).toBe("1시간 강수 0.5mm");
    expect(screen.getByLabelText("날씨 상태: 비 관측")).toBeTruthy();
    expect(screen.queryByLabelText("강수확률")).toBeNull();
    expect(screen.queryByLabelText("체감온도")).toBeNull();
    expect(screen.queryByLabelText("종풍 횡풍")).toBeNull();
  });
  it("한파 상태여도 비·눈과 문자열 관측 강수량을 별도로 표시한다", () => {
    render(<WeatherSummary weather={{ ...weather, temperatureC: -2, precipitationType: "mixed", precipitationAmountMm: undefined, precipitationAmountLabel: "1mm 미만" }} targetBearingDegrees={0} />);
    expect(screen.getByLabelText("날씨 상태: 한파")).toBeTruthy();
    expect(screen.getByLabelText("비와 눈").textContent).toBe("비·눈");
    expect(screen.getByLabelText("1시간 강수량").textContent).toContain("1mm 미만");
    expect(screen.getByLabelText("종풍 횡풍")).toBeTruthy();
  });
  it("강수확률 없이 0mm를 실황으로 표시하며 맑음이라고 추정하지 않는다", () => {
    render(<WeatherSummary weather={{ ...weather, precipitationType: undefined, precipitationAmountMm: 0 }} />);
    expect(screen.getByLabelText("1시간 강수량").textContent).toContain("0mm");
    expect(screen.getByLabelText("날씨 상태: 실황")).toBeTruthy();
  });
  it("이전 Open-Meteo 기록의 체감·확률·출처는 그대로 표시한다", () => {
    render(<WeatherSummary weather={{ ...weather, source: "open-meteo", apparentTemperatureC: 3, precipitationProbabilityPercent: 80 }} />);
    expect(screen.getByLabelText("날씨 정보 출처").textContent).toContain("Open-Meteo");
    expect(screen.getByLabelText("강수확률").textContent).toContain("80%");
    expect(screen.getByLabelText("체감온도").textContent).toContain("3.0°C");
    expect(screen.queryByLabelText("1시간 강수량")).toBeNull();
  });
});
