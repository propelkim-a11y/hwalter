/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppSkin } from "@/lib/appSkin";

const mocks = vi.hoisted(() => ({
  from: vi.fn((table: string) => {
    if (table === "clubs") return { select: () => ({ order: async () => ({ data: [] }) }) };
    if (table === "app_settings") return { select: async () => ({ data: [] }), upsert: async () => ({ error: null }) };
    return { upsert: async () => ({ error: null }) };
  }),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: mocks.from,
    rpc: async (name: string) => ({ data: name === "get_user_stats" ? { total: 0, online: 0 } : 0, error: null }),
    storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: () => ({ data: { publicUrl: "" } }) }) },
  },
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("nanoid", () => ({ nanoid: () => "test-session" }));
vi.mock("@/components/GrowingTree", () => ({ GrowingTree: () => <div /> }));
vi.mock("@/components/PastNoticePanel", () => ({ PastNoticePanel: () => null }));
vi.mock("@/components/SortableMainCard", () => ({ SortableMainCard: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

import Home from "./Home";

const skinNames: Record<AppSkin, string> = {
  bamboo: "대나무 숲",
  autumn: "가을 숲",
  winter: "겨울 숲",
};

async function openAppSkinSettings(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "설정 열기" }));
  const toggle = screen.getByRole("button", { name: /^화면 설정 (펼치기|접기)$/ });
  if (toggle.getAttribute("aria-expanded") === "false") {
    await user.click(toggle);
  }
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
}

function getSkinButton(skin: AppSkin) {
  return within(screen.getByRole("group", { name: "앱 스킨 선택" })).getByRole("button", {
    name: new RegExp(skinNames[skin]),
  });
}

function expectSelectedSkin(selected: AppSkin) {
  expect(document.documentElement.dataset.appSkin).toBe(selected);
  expect(localStorage.getItem("app_skin")).toBe(selected);
  for (const skin of Object.keys(skinNames) as AppSkin[]) {
    expect(getSkinButton(skin).getAttribute("aria-pressed")).toBe(String(skin === selected));
  }
}

describe("설정 앱 스킨 선택", () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.from.mockClear();
    delete document.documentElement.dataset.appSkin;
    document.documentElement.style.fontSize = "";
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    delete document.documentElement.dataset.appSkin;
    document.documentElement.style.fontSize = "";
  });

  it("앱 스킨을 펼치면 겨울 숲을 포함한 세 선택지와 기본 선택 상태를 제공한다", async () => {
    const user = userEvent.setup();
    render(<Home />);

    await openAppSkinSettings(user);

    expectSelectedSkin("bamboo");
  });

  it("겨울 스킨의 모바일 브라우저 상단색을 적용하고 기본 스킨 복귀 시 되돌린다", async () => {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = "#294B31";
    document.head.append(meta);
    try {
      const user = userEvent.setup();
      render(<Home />);
      await openAppSkinSettings(user);
      await user.click(getSkinButton("winter"));
      expect(meta.content).toBe("#244653");
      await user.click(getSkinButton("bamboo"));
      expect(meta.content).toBe("#294B31");
    } finally {
      cleanup();
      meta.remove();
    }
  });

  it("겨울 숲을 적용·저장하고 재진입 후 복원하며 가을·대나무 숲으로 전환할 수 있다", async () => {
    const user = userEvent.setup();
    const firstView = render(<Home />);

    await openAppSkinSettings(user);
    await user.click(getSkinButton("winter"));
    expectSelectedSkin("winter");

    firstView.unmount();
    expect(localStorage.getItem("app_skin")).toBe("winter");
    render(<Home />);
    expect(document.documentElement.dataset.appSkin).toBe("winter");
    expect(localStorage.getItem("app_skin")).toBe("winter");

    await openAppSkinSettings(user);
    expectSelectedSkin("winter");

    await user.click(getSkinButton("autumn"));
    expectSelectedSkin("autumn");

    await user.click(getSkinButton("bamboo"));
    expectSelectedSkin("bamboo");

    await user.click(getSkinButton("winter"));
    expectSelectedSkin("winter");
  });

  it("가을 숲 선택과 브라우저 상단색을 저장하고 다시 진입해도 복원한다", async () => {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = "#294B31";
    document.head.append(meta);
    try {
      const user = userEvent.setup();
      const firstView = render(<Home />);
      await openAppSkinSettings(user);
      await user.click(getSkinButton("autumn"));
      expectSelectedSkin("autumn");
      expect(meta.content).toBe("#5C3026");

      firstView.unmount();
      expect(localStorage.getItem("app_skin")).toBe("autumn");
      render(<Home />);
      expect(document.documentElement.dataset.appSkin).toBe("autumn");
      expect(meta.content).toBe("#5C3026");
      await openAppSkinSettings(user);
      expectSelectedSkin("autumn");

      await user.click(getSkinButton("bamboo"));
      expectSelectedSkin("bamboo");
      expect(meta.content).toBe("#294B31");
    } finally {
      cleanup();
      meta.remove();
    }
  });

  it.each<AppSkin>(["bamboo", "autumn", "winter"])(
    "%s 스킨에서 O/X 입력은 클릭·키보드로 입력 전→관중→불중→입력 전 순환한다",
    async (skin) => {
      localStorage.setItem("app_skin", skin);
      const user = userEvent.setup();
      render(<Home />);

      const shot = await screen.findByRole("button", { name: "1시 입력 전" });
      expect(shot.dataset.shotState).toBe("empty");
      const emptyMark = shot.textContent;
      await user.click(shot);
      expect(screen.getByRole("button", { name: "1시 관중" })).toBe(shot);
      expect(shot.dataset.shotState).toBe("hit");
      expect(shot.textContent).toBe("O");

      await user.keyboard("{Enter}");
      expect(screen.getByRole("button", { name: "1시 불중" })).toBe(shot);
      expect(shot.dataset.shotState).toBe("miss");
      expect(shot.textContent).toBe("X");

      await user.keyboard(" ");
      expect(screen.getByRole("button", { name: "1시 입력 전" })).toBe(shot);
      expect(shot.dataset.shotState).toBe("empty");
      expect(shot.textContent).toBe(emptyMark);
      for (const number of [2, 3, 4, 5]) {
        expect(screen.getByRole("button", { name: `${number}시 입력 전` }).dataset.shotState).toBe("empty");
      }
      expect(document.documentElement.dataset.appSkin).toBe(skin);
    },
  );

  it("가을 스킨의 처음 사용 안내는 현재 앱명 활터왔소를 표시하고 다시 열 수 있다", async () => {
    localStorage.setItem("app_skin", "autumn");
    const user = userEvent.setup();
    render(<Home />);

    await user.click(await screen.findByRole("button", { name: "처음 사용 안내 열기" }));
    const guide = screen.getByRole("dialog", { name: "처음 사용 간편 가이드" });
    expect(guide.getAttribute("aria-modal")).toBe("true");
    expect(within(guide).getByText("활터왔소", { exact: true })).toBeTruthy();
    expect(within(guide).queryByText("활터에 있소")).toBeNull();

    await user.click(within(guide).getByRole("button", { name: "간편 가이드 닫기" }));
    expect(screen.queryByRole("dialog", { name: "처음 사용 간편 가이드" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "처음 사용 안내 열기" }));
    expect(within(screen.getByRole("dialog", { name: "처음 사용 간편 가이드" })).getByText("활터왔소")).toBeTruthy();
    expect(document.documentElement.dataset.appSkin).toBe("autumn");
  });

  it("설정 모달을 열면 닫기 버튼에 포커스하고 Escape로 닫은 뒤 설정 버튼에 복원한다", async () => {
    const user = userEvent.setup();
    render(<Home />);

    const trigger = await screen.findByRole("button", { name: "설정 열기" });
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", { name: /설정/ });
    const closeButton = within(dialog).getByRole("button", { name: "설정 닫기" });
    await waitFor(() => expect(document.activeElement).toBe(closeButton));

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: /설정/ })).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("설정 모달의 Tab 포커스가 모달 밖으로 빠져나가지 않는다", async () => {
    const user = userEvent.setup();
    render(<Home />);
    await user.click(await screen.findByRole("button", { name: "설정 열기" }));

    const dialog = screen.getByRole("dialog", { name: /설정/ });
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    last.focus();

    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
  });
});
