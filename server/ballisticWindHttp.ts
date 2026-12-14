import type { Request, Response } from "express";
import { getBallisticWind } from "./ballisticWindService.js";

export async function handleBallisticWindRequest(req: Request, res: Response): Promise<void> {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const altitudeValue = req.query.altitude;
  const altitude = altitudeValue === undefined || altitudeValue === "" ? undefined : Number(altitudeValue);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180 || (altitude !== undefined && !Number.isFinite(altitude))) {
    res.status(400).json({ error: "lat, lng and optional altitude must be valid numbers" });
    return;
  }
  const result = await getBallisticWind({ latitude: lat, longitude: lng, elevationM: altitude });
  if (!result) { res.status(503).json({ error: "KMA AWS wind data unavailable" }); return; }
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.json({ ...result, source: "kma-aws-idw", fetchedAt: new Date().toISOString() });
}
