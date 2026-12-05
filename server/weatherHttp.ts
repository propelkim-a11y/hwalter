import type { IncomingMessage, ServerResponse } from "node:http";
import { getServerWeather } from "./weatherService.js";
import type { WeatherProvider } from "../client/src/lib/weather";

export async function handleWeatherRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const send = (status: number, payload: unknown) => { res.statusCode = status; res.end(JSON.stringify(payload)); };
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    send(405, { error: "Method not allowed" });
    return;
  }
  const params = new URL(req.url ?? "/api/weather", "http://localhost").searchParams;
  const rawLat = params.get("lat");
  const rawLng = params.get("lng");
  const latitude = Number(rawLat);
  const longitude = Number(rawLng);
  const requestedSource = params.get("source");
  const preferredProvider: WeatherProvider = requestedSource === "kma" || requestedSource === "open-meteo" || requestedSource === "openweathermap" ? requestedSource : "auto";
  if (params.getAll("lat").length !== 1 || params.getAll("lng").length !== 1 || !rawLat?.trim() || !rawLng?.trim()
    || !Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    send(400, { error: "Invalid coordinates" });
    return;
  }
  try {
    const weather = await getServerWeather(latitude, longitude, preferredProvider);
    send(weather ? 200 : 502, weather ?? { error: "Weather providers unavailable" });
  } catch {
    send(502, { error: "Weather providers unavailable" });
  }
}
