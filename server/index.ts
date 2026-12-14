import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import { handleWeatherRequest } from "./weatherHttp.js";
import { handleBallisticWindRequest } from "./ballisticWindHttp.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = createServer(app);

  app.all("/api/weather", (req, res) => { void handleWeatherRequest(req, res); });
  app.all("/api/aws-wind", (req, res) => { void handleBallisticWindRequest(req, res); });
  app.use("/api", (_req, res) => { res.status(404).json({ error: "Not found" }); });

  const staticPath = process.env.NODE_ENV === "production"
    ? path.resolve(__dirname, "public")
    : path.resolve(__dirname, "..", "dist", "public");
  app.use(express.static(staticPath));
  app.get("*", (_req, res) => { res.sendFile(path.join(staticPath, "index.html")); });

  const port = process.env.PORT || 3000;
  server.listen(port, () => { console.log(`Server running on http://localhost:${port}/`); });
}

startServer().catch(console.error);
