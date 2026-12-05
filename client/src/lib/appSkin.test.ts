import { describe, expect, expectTypeOf, it } from "vitest";
import { normalizeAppSkin, type AppSkin } from "./appSkin";

describe("앱 스킨 정규화", () => {
  it("세 가지 스킨 타입과 unknown 입력 계약을 제공한다", () => {
    expectTypeOf<AppSkin>().toEqualTypeOf<"bamboo" | "autumn" | "winter">();
    expectTypeOf(normalizeAppSkin).parameters.toEqualTypeOf<[unknown]>();
    expectTypeOf(normalizeAppSkin).returns.toEqualTypeOf<AppSkin>();
  });

  it.each<AppSkin>(["bamboo", "autumn", "winter"])(
    "유효한 저장값 %s를 그대로 유지한다",
    (value) => {
      expect(normalizeAppSkin(value)).toBe(value);
    },
  );

  it.each<{ label: string; value: unknown }>([
    { label: "저장값 없음", value: null },
    { label: "정의되지 않은 값", value: undefined },
    { label: "빈 문자열", value: "" },
    { label: "알 수 없는 스킨", value: "spring" },
    { label: "대문자 스킨", value: "WINTER" },
    { label: "앞뒤 공백이 있는 스킨", value: " winter " },
    { label: "숫자", value: 1 },
    { label: "NaN", value: Number.NaN },
    { label: "참", value: true },
    { label: "거짓", value: false },
    { label: "객체", value: { skin: "winter" } },
    { label: "배열", value: ["winter"] },
    { label: "객체로 감싼 문자열", value: new String("winter") },
    { label: "심벌", value: Symbol("winter") },
    { label: "함수", value: () => "winter" },
  ])("$label 입력은 대나무 숲으로 복원한다", ({ value }) => {
    expect(normalizeAppSkin(value)).toBe("bamboo");
  });
});
