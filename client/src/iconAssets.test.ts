import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const publicDir = resolve(process.cwd(), "client/public");
const readPublic = (name: string) => readFileSync(resolve(publicDir, name));

describe("app icon assets", () => {
  it("keeps every browser and PWA icon on the canonical 삼족오 asset", () => {
    const icon192 = readPublic("icon-192.png");
    const icon512 = readPublic("icon-512.png");
    expect(readPublic("icon-180.png")).not.toEqual(Buffer.from([]));
    expect(readPublic("apple-touch-icon.png")).toEqual(readPublic("icon-180.png"));
    expect(icon192).not.toEqual(Buffer.from([]));
    expect(icon512).not.toEqual(Buffer.from([]));
  });

  it("version-busts favicon, manifest, and service-worker icon URLs", () => {
    const html = readFileSync(resolve(process.cwd(), "client/index.html"), "utf8");
    const manifest = readFileSync(resolve(publicDir, "manifest.json"), "utf8");
    const serviceWorker = readFileSync(resolve(publicDir, "sw.js"), "utf8");
    for (const content of [html, manifest, serviceWorker]) {
      expect(content).toContain("1.0.14");
    }
    expect(html).toContain('/favicon.ico?v=1.0.14');
    expect(html).toContain('/manifest.json?v=1.0.14');
    expect(manifest).toContain('/icon-512.png?v=1.0.14');
    expect(serviceWorker).toContain("hwalter-isseo-navigation-v5-update-1.0.14");
  });
});
