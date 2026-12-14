export type AppSkin = "bamboo" | "autumn" | "winter";

/** 이전 저장값과 백업 파일을 읽어도 지원하지 않는 스킨은 기본값으로 복원한다. */
export function normalizeAppSkin(value: unknown): AppSkin {
  return value === "autumn" || value === "winter" ? value : "bamboo";
}

export const APP_SKIN_HEADER_COLORS: Record<AppSkin, string> = {
  bamboo: "#294B31",
  autumn: "#5C3026",
  winter: "#244653",
};
