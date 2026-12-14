import { describe, expect, it } from "vitest";
import { haversineDistanceM, interpolateAwsWind, selectNearestValidAwsStations, type AwsWindStation } from "./ballisticWind";

const station = (stn: number, latitude: number, longitude: number, windDirectionDeg = 0, windSpeedMps = 4, elevationM = 100): AwsWindStation => ({ stn, latitude, longitude, windDirectionDeg, windSpeedMps, elevationM });

describe("GPS AWS ballistic wind interpolation", () => {
  it("calculates a known meridian distance", () => expect(haversineDistanceM({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 })).toBeCloseTo(111195, -1));
  it("filters missing wind and elevation difference at 300m or more", () => {
    const result = selectNearestValidAwsStations({ latitude: 0, longitude: 0, elevationM: 100 }, [station(1, 0, 0.01, 0, 4, 400), station(2, 0, 0.02, -1, 4), station(3, 0, 0.03, 0, -1), station(4, 0, 0.04, 0, 4, 399.9), station(5, 0, 0.05, 0, 4, 100)], 3);
    expect(result.map(item => item.stn)).toEqual([5]);
  });
  it("selects at most three nearest valid stations", () => expect(selectNearestValidAwsStations({ latitude: 0, longitude: 0 }, [1, 2, 3, 4].map((id) => station(id, 0, id / 100)), 3).map(item => item.stn)).toEqual([1, 2, 3]));
  it("handles an exact station without infinite IDW weights", () => { const result = interpolateAwsWind({ latitude: 0, longitude: 0 }, [station(1, 0, 0, 90, 5), station(2, 0, 0.1, 0, 1)]); expect(result?.windSpeedMps).toBe(5); expect(result?.windDirectionDeg).toBe(90); });
  it("restores wind direction using the inflow convention", () => { const result = interpolateAwsWind({ latitude: 0, longitude: 0 }, [station(1, 0, 0, 0, 5)]); expect(result?.northMps).toBe(-5); expect(result?.windDirectionDeg).toBe(0); });
});
