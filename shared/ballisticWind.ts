export interface AwsWindStation {
  stn: number;
  latitude: number;
  longitude: number;
  elevationM?: number;
  windDirectionDeg: number;
  windSpeedMps: number;
  temperatureC?: number;
  humidityPercent?: number;
  pressureHpa?: number;
  rainAmountMm?: number;
}

export interface GpsPosition { latitude: number; longitude: number; elevationM?: number }
export interface WindInterpolationResult {
  windDirectionDeg: number;
  windSpeedMps: number;
  eastMps: number;
  northMps: number;
  stations: Array<AwsWindStation & { distanceM: number; weight: number }>;
}
export interface WeatherInterpolationResult {
  temperatureC?: number;
  humidityPercent?: number;
  pressureHpa?: number;
  rainAmountMm?: number;
  windDirectionDeg: number;
  windSpeedMps: number;
  stations: Array<AwsWindStation & { distanceM: number; weight: number }>;
}

const EARTH_RADIUS_M = 6_371_008.8;

export function haversineDistanceM(a: Pick<GpsPosition, "latitude" | "longitude">, b: Pick<GpsPosition, "latitude" | "longitude">): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const lat1 = a.latitude * rad;
  const lat2 = b.latitude * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function selectNearestValidAwsStations(position: GpsPosition, stations: AwsWindStation[], limit = 3): Array<AwsWindStation & { distanceM: number }> {
  return stations
    .filter(station => Number.isFinite(station.windSpeedMps) && station.windSpeedMps >= 0 && Number.isFinite(station.windDirectionDeg) && station.windDirectionDeg >= 0 && station.windDirectionDeg <= 360)
    .filter(station => position.elevationM === undefined || station.elevationM === undefined || Math.abs(station.elevationM - position.elevationM) < 300)
    .map(station => ({ ...station, distanceM: haversineDistanceM(position, station) }))
    .sort((a, b) => a.distanceM - b.distanceM)
    .slice(0, limit);
}

function weightedWind(selected: Array<AwsWindStation & { distanceM: number }>): { eastMps: number; northMps: number; weighted: Array<AwsWindStation & { distanceM: number; weight: number }> } {
  const exact = selected.find(station => station.distanceM < 1);
  const weighted = exact ? [{ ...exact, weight: 1 }] : selected.map(station => ({ ...station, weight: 1 / (station.distanceM ** 2) }));
  const weightSum = weighted.reduce((sum, station) => sum + station.weight, 0);
  let eastMps = 0;
  let northMps = 0;
  for (const station of weighted) {
    const rad = station.windDirectionDeg * Math.PI / 180;
    eastMps += station.weight * (-station.windSpeedMps * Math.sin(rad));
    northMps += station.weight * (-station.windSpeedMps * Math.cos(rad));
  }
  return { eastMps: eastMps / weightSum, northMps: northMps / weightSum, weighted };
}

export function interpolateAwsWind(position: GpsPosition, stations: AwsWindStation[]): WindInterpolationResult | undefined {
  const selected = selectNearestValidAwsStations(position, stations, 3);
  if (selected.length === 0) return undefined;
  const { eastMps, northMps, weighted } = weightedWind(selected);
  return { windDirectionDeg: (Math.atan2(-eastMps, -northMps) * 180 / Math.PI + 360) % 360, windSpeedMps: Math.hypot(eastMps, northMps), eastMps, northMps, stations: weighted };
}

export function interpolateAwsWeather(position: GpsPosition, stations: AwsWindStation[]): WeatherInterpolationResult | undefined {
  const selected = selectNearestValidAwsStations(position, stations, 3);
  if (selected.length === 0) return undefined;
  const { eastMps, northMps, weighted } = weightedWind(selected);
  const scalar = (field: "temperatureC" | "humidityPercent" | "pressureHpa" | "rainAmountMm"): number | undefined => {
    const values = weighted.filter(station => typeof station[field] === "number");
    if (!values.length) return undefined;
    const weightSum = values.reduce((sum, station) => sum + station.weight, 0);
    return values.reduce((sum, station) => sum + station.weight * Number(station[field]), 0) / weightSum;
  };
  return {
    temperatureC: scalar("temperatureC"), humidityPercent: scalar("humidityPercent"), pressureHpa: scalar("pressureHpa"), rainAmountMm: scalar("rainAmountMm"),
    windDirectionDeg: (Math.atan2(-eastMps, -northMps) * 180 / Math.PI + 360) % 360,
    windSpeedMps: Math.hypot(eastMps, northMps), stations: weighted,
  };
}
