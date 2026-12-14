import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { list, parse, type Rule } from "postcss";
import { describe, expect, it } from "vitest";

const css = parse(
  readFileSync(fileURLToPath(new URL("./index.css", import.meta.url)), "utf8"),
);
const homeSource = readFileSync(
  fileURLToPath(new URL("./pages/Home.tsx", import.meta.url)),
  "utf8",
);
const autumnScope = /\[data-app-skin\s*=\s*["']autumn["']\]/;
const rules: Rule[] = [];
css.walkRules((rule) => {
  rules.push(rule);
});
const autumnRules = rules.filter((rule) => autumnScope.test(rule.selector));

// PostCSS handles comments, multiline values and selector lists (including commas
// inside :is() and quoted rgb() attributes), rather than matching whole CSS blocks.
const normalize = (value: string) =>
  value.replace(/\s+/g, " ").replace(/\s*([,>])\s*/g, "$1").trim();

function declarationsFor(selector: string) {
  const matches = rules.filter((rule) =>
    list.comma(rule.selector).some((entry) => normalize(entry) === normalize(selector)),
  );
  expect(matches.length, `Missing CSS selector: ${selector}`).toBeGreaterThan(0);
  const declarations: Record<string, string> = {};
  for (const rule of matches) {
    rule.walkDecls((declaration) => {
      declarations[declaration.prop] = normalize(declaration.value.toLowerCase());
    });
  }
  return declarations;
}

function declarationNames(rule: Rule) {
  const names: string[] = [];
  rule.walkDecls((declaration) => {
    names.push(declaration.prop);
  });
  return names;
}

const autumn = 'html[data-app-skin="autumn"]';

describe("가을 숲의 안전한 스타일 계약", () => {
  it("장식은 셸 배경에 합성하고 고정 모달의 기준점이나 광역 stacking을 만들지 않는다", () => {
    const shell = declarationsFor(`${autumn} .app-shell`);
    expect(shell.background).toContain("radial-gradient(");
    expect(shell).toMatchObject({
      width: "100%",
      "max-width": "100%",
      "min-width": "0",
      "overflow-x": "clip",
    });

    for (const rule of autumnRules) {
      expect(rule.selector).not.toMatch(/\.app-shell\s*::?(?:before|after)\b/);
      expect(rule.selector).not.toMatch(/\.app-shell\s*>\s*(?::not\(|\*)/);
      expect(
        declarationNames(rule),
        `Skin-only stacking/containing block in ${rule.selector}`,
      ).not.toEqual(expect.arrayContaining(["isolation"]));
      for (const property of declarationNames(rule)) {
        expect(property, rule.selector).not.toMatch(
          /^(?:position|z-index|transform|translate|rotate|scale|filter|backdrop-filter|perspective|contain|will-change)$/,
        );
      }
    }
  });

  it("메인 카드와 지정된 중립 크림 표면만 교체하고 광역 rounded 인라인 덮기는 사용하지 않는다", () => {
    const mainCard = declarationsFor(
      `${autumn} [data-main-card-id] > :is(div, section)[style]`,
    );
    expect(mainCard).toHaveProperty("background-color");
    expect(mainCard).toHaveProperty("border-color");

    for (const rule of autumnRules) {
      expect(rule.selector).not.toMatch(/\.rounded-(?:xl|2xl)\s*\[style\]/);
    }

    const neutralSurfaceRules = autumnRules.filter((rule) =>
      rule.selector.includes('[style*="background: rgb('),
    );
    expect(neutralSurfaceRules.length).toBeGreaterThan(0);
    const creamColors = new Set([
      "245,240,232",
      "247,244,238",
      "253,250,245",
      "247,242,233",
    ]);
    const matchedColors = new Set<string>();
    for (const rule of neutralSurfaceRules) {
      expect(rule.selector).toContain(":not(.app-shell)");
      expect(rule.selector).toContain(":not([data-skin-option])");
      expect(rule.selector).toContain(":not([data-weather-summary])");
      const colors = [...rule.selector.matchAll(/\[style\*=["']background:\s*rgb\(([^)]+)\)["']\]/g)];
      expect(colors.length).toBeGreaterThan(0);
      for (const [, color] of colors) {
        const compact = color.replace(/\s/g, "");
        expect(creamColors.has(compact), `Non-neutral surface: ${color}`).toBe(true);
        matchedColors.add(compact);
      }
    }
    expect(matchedColors).toEqual(creamColors);
  });

  it("모든 스킨의 O/X 버튼은 좁은 5열에서도 줄어들며 터치 높이와 정사각형 비율을 유지한다", () => {
    expect(declarationsFor(".practice-ox-button")).toMatchObject({
      width: "100%",
      "min-width": "0",
      height: "auto",
      "min-height": "clamp(2.75rem,14vw,3.5rem)",
      "aspect-ratio": "1",
    });
    expect(declarationsFor(".practice-ox-grid")).toMatchObject({
      "grid-template-columns": "repeat(5,minmax(0,1fr))",
      gap: "clamp(4px,2vw,8px)",
    });
    expect(homeSource).toContain('className="practice-ox-grid mb-4 grid"');
  });

  it("헤더 고정 위치는 공통 규칙에만 두고 가을 키보드 포커스와 O/X 상태는 구별한다", () => {
    expect(declarationsFor(".app-header")).toMatchObject({
      position: "sticky",
      top: "0",
      "z-index": "50",
      "min-height": "4rem",
    });
    expect(
      declarationsFor(`${autumn} .app-shell :is(button, input, textarea, select, a):focus-visible`),
    ).toMatchObject({ outline: "3px solid #9b552d", "outline-offset": "3px" });

    const backgrounds = ["hit", "miss", "empty"].map((state) => {
      const declarations = declarationsFor(
        `${autumn} .app-shell .practice-ox-button[data-shot-state="${state}"]`,
      );
      expect(declarations).toHaveProperty("color");
      expect(declarations).toHaveProperty("border-color");
      expect(declarations).toHaveProperty("background");
      return declarations.background;
    });
    expect(new Set(backgrounds).size).toBe(3);
  });

  it("가을 모달·스플래시는 표면색만 바꾸고 공통 크기·여백·배치를 덮지 않는다", () => {
    const surfaceProperties = new Set([
      "background", "background-color", "background-image", "color",
      "border", "border-color", "box-shadow",
    ]);
    const surfaceRules = autumnRules.filter((rule) =>
      /\[data-(?:settings-modal|first-use-guide-modal|club-notes-manager-modal|app-splash(?:-title|-dot)?)\]/.test(rule.selector),
    );
    expect(surfaceRules.length).toBeGreaterThan(0);
    for (const rule of surfaceRules) {
      for (const property of declarationNames(rule)) {
        expect(surfaceProperties.has(property), `${rule.selector}: ${property}`).toBe(true);
      }
    }
    for (const selector of ["[data-first-use-guide-modal]", "[data-club-notes-manager-modal]"]) {
      expect(declarationsFor(selector)).toMatchObject({
        "box-sizing": "border-box",
        width: "100%",
        "min-width": "0",
        "max-height": "calc(100svh - 2rem)",
        "overscroll-behavior": "contain",
      });
    }
    expect(declarationsFor("[data-settings-modal]")).toMatchObject({
      width: "100%",
      "max-width": "28rem",
      "min-width": "0",
      "justify-self": "center",
      "align-self": "center",
    });
    expect(declarationsFor(`${autumn} [data-first-use-guide-modal] > div:first-child`).background).toBe("#5c3026");
    expect(declarationsFor(`${autumn} [data-app-splash]`)).toHaveProperty("background");
    expect(declarationsFor(`${autumn} [data-app-splash-title]`)).toHaveProperty("color");
    expect(declarationsFor(`${autumn} [data-app-splash-dot]`)).toHaveProperty("background-color");
  });
});
