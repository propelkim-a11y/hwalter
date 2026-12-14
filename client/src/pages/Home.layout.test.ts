import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const homeSource = readFileSync(
  fileURLToPath(new URL("./Home.tsx", import.meta.url)),
  "utf8",
);
const globalStyles = readFileSync(
  fileURLToPath(new URL("../index.css", import.meta.url)),
  "utf8",
);
const firstUseGuideSource = readFileSync(
  fileURLToPath(new URL("../components/FirstUseGuide.tsx", import.meta.url)),
  "utf8",
);
const indexSource = readFileSync(
  fileURLToPath(new URL("../../index.html", import.meta.url)),
  "utf8",
);
const manifestSource = readFileSync(
  fileURLToPath(new URL("../../public/manifest.json", import.meta.url)),
  "utf8",
);
const practiceResultCardSource = readFileSync(
  fileURLToPath(new URL("../lib/practiceResultCard.ts", import.meta.url)),
  "utf8",
);
const splashScreenSource = readFileSync(
  fileURLToPath(new URL("../components/SplashScreen.tsx", import.meta.url)),
  "utf8",
);

describe("활터 선택 UI 배치", () => {
  it("당근 활터 섹션 최상단에 활터 검색 선택기를 둔다", () => {
    const currentRangeStart = homeSource.indexOf('icon="location" title="당근 활터"');
    const statusStart = homeSource.indexOf('icon="status" title="왔소 현황"');
    const currentRangeSection = homeSource.slice(currentRangeStart, statusStart);

    expect(currentRangeStart).toBeGreaterThanOrEqual(0);
    expect(statusStart).toBeGreaterThan(currentRangeStart);
    expect(currentRangeSection).toContain("활터 검색");
    expect(currentRangeSection).toContain("🔍");
    expect(currentRangeSection).toContain("ref={clubSearchRef}");
    expect(currentRangeSection).toContain('className="relative order-first mb-3" ref={clubSearchRef}');
    expect(currentRangeSection).toContain("현재원 {clubCount}명");
    expect(currentRangeSection).toContain("data-club-target-bearing");
    expect(currentRangeSection).toContain("다음 습사 기록에 자동 입력");
    expect(currentRangeSection).toContain("aria-label={`${selectedClub.name} 과녁 방위각`}");
    expect(currentRangeSection).toContain("selectedDistance");
    expect(currentRangeSection).toContain("bearingLabel(selectedBearing)");
    expect(homeSource).toContain('id="mapProvider"');
    expect(homeSource).toContain("data-map-provider-toggle");
    expect(currentRangeSection).not.toContain("data-map-provider-toggle");
    expect(currentRangeSection).toContain("data-club-personal-note");
    expect(currentRangeSection).toContain("활터 개인 메모");
    expect(currentRangeSection).toContain("clubPersonalNoteOpen");
    expect(currentRangeSection).toContain("활터 개인 메모 접기");
    expect(homeSource).toContain('const CLUB_PERSONAL_NOTE_OPEN_KEY = "club_personal_note_open"');
    expect(homeSource).toContain("toggleClubPersonalNote");
    expect(currentRangeSection).toContain("메모 저장");
    expect(currentRangeSection).toContain("사진 첨부");
    expect(currentRangeSection).toContain("club-personal-media-input");
    expect(currentRangeSection).toContain("웹 링크");
    expect(currentRangeSection).toContain("링크 추가");
    expect(homeSource).toContain("활터 개인 메모 CSV를 연결한 폴더에 저장했습니다.");
    expect(homeSource).toContain("활터 개인 메모 JSON을 연결한 폴더에 저장했습니다.");
    expect(homeSource).toContain("메모 작성·사진·링크는 자동 저장됩니다.");
    expect(homeSource).toContain("메모 CSV 불러오기");
    expect(homeSource).toContain("메모 JSON 불러오기");
    expect(homeSource).toContain("CLUB_PERSONAL_NOTES_KEY");
    expect(homeSource).toContain("data-map-provider={provider}");
    expect(homeSource).toContain("<MapProviderIcon provider={provider} />");
    expect(homeSource).toContain("query=${encodeURIComponent(selectedClub.name)}");
    expect(homeSource).toContain("function MapProviderIcon");
    expect(homeSource).toContain("#03C75A");
    expect(homeSource).toContain("#1A73E8");
    expect(homeSource).toContain('["google", "naver"]');
    expect(homeSource).toContain("map.naver.com/p/search");
    expect(homeSource).toContain("data-naver-coordinate-link");
    expect(homeSource).toContain("getNaverPlaceAppUrl");
    expect(homeSource).toContain("nmap://place?");
    expect(homeSource).toContain("appname: NAVER_MAP_APP_NAME");
    expect(homeSource).toContain("webFallbackUrl");
    expect(homeSource).toContain("map.naver.com/p/search");
    expect(homeSource).toContain('const MAP_PROVIDER_KEY = "map_provider"');
    expect(currentRangeSection).toContain("getVisibleClubComment(selectedClub?.comment)");
    expect(currentRangeSection).toContain("위치 권한을 허용하면 가까운 활터 5곳과 거리·방향을 보여드립니다.");
    expect(currentRangeSection).not.toContain("GPS 수신 중");
    expect(currentRangeSection).toContain('className="flex flex-col px-4 pb-4"');
    const nearbyStart = currentRangeSection.indexOf("data-nearby-club-list");
    const searchStart = currentRangeSection.indexOf("data-club-search");
    const nearbySection = currentRangeSection.slice(nearbyStart, searchStart);
    expect(nearbySection).toContain("data-nearby-club-option");
    expect(nearbySection).toContain("setClubSearch(c.name)");
    expect(nearbySection).toContain("setClubDropdownOpen(true)");
    expect(nearbySection).not.toContain("data-map-provider-link");
    expect(nearbySection).not.toContain("data-google-coordinate-link");
    expect(nearbySection).not.toContain("data-naver-coordinate-link");
  });


  it("가까운 활터 순서는 메달·꽃 대신 숫자 배지로 표시한다", () => {
    const currentRangeStart = homeSource.indexOf('icon="location" title="당근 활터"');
    const statusStart = homeSource.indexOf('icon="status" title="왔소 현황"');
    const currentRangeSection = homeSource.slice(currentRangeStart, statusStart);

    expect(currentRangeSection).toContain('aria-label={`가까운 활터 ${idx + 1}위`}');
    expect(currentRangeSection).toContain("{idx + 1}</span>");
    expect(currentRangeSection).not.toContain("🥇");
    expect(currentRangeSection).not.toContain("🥈");
    expect(currentRangeSection).not.toContain("🥉");
    expect(currentRangeSection).not.toContain("🌹");
  });

  it("습사 일지 활터 목록 카드 오른쪽에 방문 날짜와 누적 방문일을 표시한다", () => {
    const journalStart = homeSource.indexOf('icon="journal" title="습사 일지"');
    const statsStart = homeSource.indexOf('icon="support" title="전문가용 앱"', journalStart);
    const journalSection = homeSource.slice(journalStart, statsStart > journalStart ? statsStart : undefined);

    expect(journalSection).toContain("latestVisitDate");
    expect(journalSection).toContain("{formatDate(group.latestVisitDate)} · 누적 {group.visitDays}일");
    expect(journalSection).not.toContain("최근 방문 {formatDate(group.latestVisitDate)}");
    expect(journalSection).toContain("visitDays");
    expect(journalSection).toContain("· 누적 {group.visitDays}일");
    expect(journalSection).toContain('className="shrink-0 text-[11px] font-medium"');
  });

  it("왔소 현황 섹션에는 중복된 활터 선택기가 없다", () => {
    const statusStart = homeSource.indexOf('icon="status" title="왔소 현황"');
    const statsStart = homeSource.indexOf('icon="statistics" title="시수 통계"', statusStart);
    const statusSection = homeSource.slice(statusStart, statsStart);

    expect(statusSection).not.toContain("ref={clubSearchRef}");
    expect(statusSection).not.toContain('label="활터 현재원"');
    expect(statusSection).not.toContain("selectedClub.name} 지도에서 보기");
    expect(statusSection).not.toContain("selectedClub?.comment");
  });

  it("왔소 현황에 전체 활터 현재원과 현재원이 있는 소속정 이름을 표시한다", () => {
    const statusStart = homeSource.indexOf('icon="status" title="왔소 현황"');
    const statsStart = homeSource.indexOf('icon="statistics" title="시수 통계"', statusStart);
    const statusSection = homeSource.slice(statusStart, statsStart);

    expect(homeSource).toContain("activeClubStatuses");
    expect(statusSection).toContain("전체 활터 현재원");
    expect(statusSection).toContain("현재원이 있는 소속정이 없습니다.");
    expect(statusSection).toContain("{club.name}");
    expect(statusSection).toContain("{club.count}명");
  });

  it("현재원 안내는 전체 활터 현재원 아래에 두고 실시간 기준 안내는 삭제한다", () => {
    const locationStart = homeSource.indexOf('icon="location" title="당근 활터"');
    const statusStart = homeSource.indexOf('icon="status" title="왔소 현황"');
    const statsStart = homeSource.indexOf('icon="statistics" title="시수 통계"', statusStart);
    const locationSection = homeSource.slice(locationStart, statusStart);
    const statusSection = homeSource.slice(statusStart, statsStart);

    expect(locationSection).not.toContain("현재원: 반경");
    expect(statusSection).toContain("현재원: 반경");
    expect(statusSection.indexOf("전체 활터 현재원")).toBeLessThan(statusSection.indexOf("현재원: 반경"));
    expect(statusSection).not.toContain("실시간 5분 기준 · 누적 전체");
  });

  it("왔소 현황의 실시간 접속자와 전체 누적 카드를 같은 높이로 정렬한다", () => {
    expect(homeSource).toContain('className="grid grid-cols-2 items-stretch gap-2 mb-3"');
    expect(homeSource).toContain('mobile-stat-box relative flex h-full min-h-[92px] flex-col items-center justify-center rounded-xl p-3 text-center');
    expect(homeSource).toContain('label="실시간 접속자"');
    expect(homeSource).toContain('label="전체 누적"');
  });

  it("전체 활터 현재원에 겹친 사람 선형 아이콘을 표시한다", () => {
    expect(homeSource).toContain("Users");
    expect(homeSource).toContain('<Users size={15} strokeWidth={2.2} aria-hidden="true" />');
    expect(homeSource).not.toContain("🏹 전체 활터 현재원");
  });

  it("왔소 현황에 도착·이동을 뜻하는 발자국 선형 아이콘을 사용한다", () => {
    expect(homeSource).toContain("Footprints");
    expect(homeSource).toContain("status: Footprints");
    expect(homeSource).not.toContain("status: BarChart3");
  });

  it("전문가용 앱에 느낌표가 포함된 원형 알림 선형 아이콘을 사용한다", () => {
    expect(homeSource).toContain("CircleAlert");
    expect(homeSource).toContain("support: CircleAlert");
    expect(homeSource).not.toContain("support: HandHeart");
  });

  it("상단 공지를 카드 형태로 표시하고 접기와 닫기 조작을 제공한다", () => {
    expect(homeSource).toContain("NOTICE_COLLAPSED_KEY");
    expect(homeSource).toContain("NOTICE_DISMISSED_KEY");
    expect(homeSource).toContain("공지 카드");
    expect(homeSource).toContain("공지</span>");
    expect(homeSource).toContain("notice-card-content");
    expect(homeSource).toContain("mx-auto max-w-2xl rounded-2xl border shadow-sm");
    expect(homeSource).toContain("공지 접기");
    expect(homeSource).toContain("공지 닫기");
    expect(homeSource).toContain("탭하여 펼치기");
    expect(homeSource).toContain('className={`flex h-14 items-center justify-between ${noticeCollapsed ? "px-4" : "px-0"}`}');
    expect(homeSource).toContain("✕ 닫기");
  });

  it("상단 헤더에 전용 브랜드 마크와 선형 설정 아이콘을 표시한다", () => {
    expect(homeSource).toContain('import { BrandMark } from "@/components/BrandMark"');
    expect(homeSource).toContain('import { HomeScreenInstallCard } from "@/components/HomeScreenInstallCard"');
    expect(homeSource).toContain("<BrandMark size={40}");
    expect(homeSource).toContain('className={`samjoko-brand-mark shrink-0 mix-blend-screen${brandPulse ? " samjoko-brand-mark--active" : ""}`}');
    expect(homeSource).toContain("triggerBrandPulse");
    expect(homeSource).toContain('role="button"');
    expect(homeSource).toContain("tabIndex={0}");
    expect(homeSource).toContain('aria-label="활터 왔소 브랜드, 활성화하려면 Enter 또는 Space"');
    expect(homeSource).toContain("isBrandActivationKey");
    expect(homeSource).toContain("event.preventDefault()");
    expect(homeSource).toContain("inline-flex items-center gap-1.5 text-xl");
    expect(homeSource).toContain('className="app-brand-lockup inline-flex items-center gap-1.5 text-xl');
    expect(globalStyles).toContain(".app-header .app-brand-lockup");
    expect(homeSource).toContain("absolute right-4 flex items-center gap-1");
    expect(homeSource).toContain("className=\"grid size-9 place-items-center rounded-lg border transition-colors active:scale-95\"");
    expect(homeSource).toContain('background: "#294B31"');
    expect(homeSource).toContain("<Settings size={17}");
    expect(homeSource).toContain("sticky top-0 z-50 relative flex items-center justify-center");
    expect(homeSource).not.toContain("🏹 활터 왔소");
  });

  it("헤더에 SNS 공유 버튼과 미지원 환경용 링크 복사 폴백을 제공한다", () => {
    expect(homeSource).toContain("Share2");
    expect(homeSource).toContain('aria-label="SNS로 앱 공유"');
    expect(homeSource).toContain('title="SNS로 앱 공유"');
    expect(homeSource).toContain("navigator.share");
    expect(homeSource).toContain("navigator.clipboard.writeText");
    expect(homeSource).toContain("SNS에 붙여넣어 공유하세요.");
    expect(homeSource).toContain("공유할 서비스를 선택하세요");
    expect(homeSource).toContain("카카오톡으로 공유");
    expect(homeSource).toContain("네이버 밴드로 공유");
    expect(homeSource).toContain("const handleKakaoShare = async () =>");
    expect(homeSource).not.toContain("sharer.kakao.com");
    expect(homeSource).toContain('title: "활터왔소"');
    expect(homeSource).toContain("bandapp://create/post");
    expect(homeSource).toContain("https://band.us/plugin/share");
    expect(indexSource).toContain('<meta name="application-name" content="활터왔소" />');
    expect(indexSource).toContain('<title>활터 왔소</title>');
    expect(manifestSource).toContain('"name": "활터왔소"');
    expect(manifestSource).toContain('"short_name": "활터왔소"');
  });

  it("헤더 아래에 기기별 홈 화면 추가 안내 카드를 배치한다", () => {
    expect(homeSource).toContain("<HomeScreenInstallCard />");
    expect(homeSource.indexOf("<HomeScreenInstallCard />")).toBeLessThan(homeSource.indexOf("{/* 공지 카드 */}"));
  });

  it("처음 사용자를 위한 간편 가이드를 제공하고 언제든 다시 열 수 있다", () => {
    expect(homeSource).toContain('import { FirstUseGuide } from "@/components/FirstUseGuide"');
    expect(homeSource).toContain("<FirstUseGuide />");
    expect(firstUseGuideSource).toContain("처음 사용 안내");
    expect(firstUseGuideSource).toContain("활터 선택부터 기록·백업까지 1분 안에 알아보세요.");
    expect(firstUseGuideSource).toContain("aria-modal=\"true\"");
    expect(firstUseGuideSource).toContain("data-first-use-guide");
    expect(homeSource).toContain("data-first-use-guide-host");
  });

  it("설정 화면은 아이콘 선택 목록 없이 기존 사용자 설정만 표시한다", () => {
    expect(homeSource).not.toContain('LinearIconMenu');
    expect(homeSource).not.toContain("선형 아이콘 메뉴");
  });

  it("위치 권한은 사용자가 내 위치 확인을 선택한 이후에만 요청한다", () => {
    expect(homeSource).toContain("LOCATION_PERMISSION_REQUEST_KEY");
    expect(homeSource).toContain("if (!isPageVisible || !locationRequested || !navigator.geolocation) return;");
    expect(homeSource).toContain('localStorage.setItem(LOCATION_PERMISSION_REQUEST_KEY, "true")');
    expect(homeSource).toContain("내 위치 확인");
  });

  it("접힌 공지 카드는 다른 접힌 카드와 같은 56px 높이를 유지한다", () => {
    expect(homeSource).toContain('noticeCollapsed ? "h-14 p-0" : "p-4"');
    expect(homeSource).toContain('noticeCollapsed ? "px-4" : "px-0"');
  });

  it("습사 기록 카드를 접고 펼치며 마지막 상태를 저장한다", () => {
    expect(homeSource).toContain("RECORD_OPEN_KEY");
    expect(homeSource).toContain('"section_record_open"');
    expect(homeSource).toContain("recordOpen");
    expect(homeSource).toContain("습사 기록 접기");
    expect(homeSource).toContain("습사 기록 펼치기");
    expect(homeSource).toContain("collapsible");
  });

  it("가을 테마의 O/X 입력 버튼은 상태·접근성·포커스 표시를 명확히 제공한다", () => {
    expect(homeSource).toContain('data-practice-ox-button');
    expect(homeSource).toContain('data-shot-state={s === true ? "hit" : s === false ? "miss" : "empty"}');
    expect(homeSource).toContain('aria-label={`${i + 1}시 ${s === true ? "관중" : s === false ? "불중" : "입력 전"}`}');
    expect(homeSource).toContain('appSkin === "autumn"');
    expect(globalStyles).toContain(".practice-ox-button:focus-visible");
    expect(globalStyles).toContain('html[data-app-skin="autumn"] .app-shell .practice-ox-button[data-shot-state="hit"]');
    expect(globalStyles).toContain('html[data-app-skin="autumn"] .app-shell .practice-ox-button[data-shot-state="miss"]');
    expect(globalStyles).toContain('html[data-app-skin="autumn"] .app-shell .practice-ox-button[data-shot-state="empty"]');
    expect(homeSource).toContain("data-settings-modal");
    expect(globalStyles).toContain('html[data-app-skin="autumn"] [data-settings-modal]');
    expect(globalStyles).not.toContain("@keyframes autumn-settings-panel-rise");
    expect(globalStyles).not.toContain('html[data-app-skin="autumn"] [data-settings-modal].card-enter');
    expect(globalStyles).toContain(".card-enter {\n    animation: card-enter 200ms");
    expect(globalStyles).toContain("[data-settings-modal] {\n  box-sizing: border-box;");
    expect(globalStyles).toContain("overflow-x: hidden !important");
    expect(globalStyles).toContain("[data-settings-overlay] {\n  box-sizing: border-box;\n  position: fixed !important;");
    expect(globalStyles).toContain("display: grid !important");
    expect(globalStyles).toContain("place-items: center !important");
    expect(globalStyles).toContain("z-index: 60 !important");
    expect(globalStyles).toContain("width: 100vw !important");
    expect(globalStyles).toContain("height: 100svh;");
    expect(globalStyles).toContain("env(safe-area-inset-bottom)");
    expect(globalStyles).toContain("100svh - max(1rem, env(safe-area-inset-top))");
    expect(globalStyles).toContain("본문 스크롤바 폭을 제외해 모달이 한쪽으로 치우칠 수 있다");
    expect(globalStyles).toContain("justify-self: center;");
    expect(globalStyles).toContain("align-self: center;");
    expect(globalStyles).toContain("모바일 브라우저 하단 영역과 홈 인디케이터 위에 안전 여백을 남긴다");
    expect(homeSource).toContain("settings-modal-surface");
    expect(homeSource).toContain("data-practice-save-button");
    expect(homeSource).toContain('aria-label="기록 저장"');
    expect(globalStyles).toContain('button[data-practice-save-button]');
    expect(globalStyles).toContain('html[data-app-skin] .app-shell button.practice-save-button');
    expect(globalStyles).not.toMatch(/\.rounded-(?:xl|2xl)\s*\[style\]\s*(?:,|\{)/);
    expect(globalStyles).toMatch(/\[data-main-card-id\]\s*>\s*:is\(\s*div\s*,\s*section\s*\)\s*\[style\]/);
    expect(globalStyles).toContain('display: grid !important');
    expect(globalStyles).toContain('place-items: center !important');
    expect(globalStyles).toContain('text-align: center !important');
    expect(globalStyles).toContain('background: #3d5a3e !important');
    expect(globalStyles).toContain("background-color: #3d5a3e !important");
    expect(globalStyles).toContain('-webkit-text-fill-color: #ffffff !important');
    expect(globalStyles).toContain('button[data-practice-save-button]:disabled');
    expect(globalStyles).toContain("opacity: 1 !important");
    expect(globalStyles).toContain("visibility: visible !important");
  });

  it("320px 화면에서도 O/X 5열이 남은 폭을 균등하게 사용한다", () => {
    expect(homeSource).toContain('className="practice-ox-grid mb-4 grid"');
    expect(homeSource).not.toContain("practice-ox-grid grid grid-cols-5 gap-2");
    expect(homeSource).not.toContain("practice-ox-button w-14 h-14");
    expect(globalStyles).toContain("grid-template-columns: repeat(5, minmax(0, 1fr));");
    expect(globalStyles).toContain("min-height: clamp(2.75rem, 14vw, 3.5rem);");
    expect(globalStyles).toContain("width: 100%;");
  });

  it("설정 모달은 자동 포커스·Escape·포커스 순환을 제공한다", () => {
    expect(homeSource).toContain("settingsTriggerRef");
    expect(homeSource).toContain("settingsCloseButtonRef");
    expect(homeSource).toContain("settingsModalRef");
    expect(homeSource).toContain('event.key === "Escape"');
    expect(homeSource).toContain('event.key !== "Tab"');
    expect(homeSource).toContain("document.addEventListener(\"keydown\", handleSettingsKeyDown)");
    expect(homeSource).toContain("settingsCloseButtonRef.current?.focus()");
    expect(homeSource).toContain("previouslyFocused");
  });

  it("모바일 스플래시 앱명과 헤더 브랜드는 두 테마에서 화면 중앙·원래 높이를 유지한다", () => {
    expect(globalStyles).toContain(".app-header {\n  box-sizing: border-box;\n  min-height: 4rem;");
    expect(globalStyles).toContain("height: 2.5rem;");
    expect(splashScreenSource).toContain('width: "100vw"');
    expect(splashScreenSource).toContain('height: "100dvh"');
    expect(splashScreenSource).toContain('left: "50%"');
    expect(splashScreenSource).toContain('top: "50%"');
    expect(splashScreenSource).toContain('width: "max-content"');
    expect(splashScreenSource).toContain('translate(-50%, -50%)');
  });

  it("개별 습사 기록에는 순별 공유 버튼을 표시하지 않는다", () => {
    expect(homeSource).not.toContain("createPracticeResultCard");
    expect(homeSource).not.toContain('aria-label="습사 결과 이미지 카드 SNS 공유"');
    expect(homeSource).not.toContain('aria-label="습사 결과 이미지 카드 저장"');
    expect(practiceResultCardSource).not.toContain("PracticeResultCardData");
  });

  it("일별·활터별 습사 일지를 전체 순 또는 선택한 순으로 공유한다", () => {
    expect(homeSource).toContain("createPracticeSummaryCard");
    expect(homeSource).toContain("JournalShareControls");
    expect(homeSource).toContain('const JOURNAL_SHARE_OPEN_KEY = "journal_share_open"');
    expect(homeSource).toContain('aria-controls="journal-summary-share-content"');
    expect(homeSource).toContain("toggleJournalShareOpen");
    expect(homeSource).toContain('공유 카드</span>');
    expect(homeSource).toContain('전체 순');
    expect(homeSource).toContain('선택한 순만');
    expect(homeSource).toContain('aria-label="공유할 순 선택"');
    expect(homeSource).toContain('type="checkbox"');
    expect(homeSource).toContain('aria-label="공유 그래픽 커스텀 문구"');
    expect(homeSource).toContain('JOURNAL_SHARE_CAPTION_KEY');
    expect(homeSource).toContain('customCaption: journalShareCaption');
    expect(homeSource).toContain('selectedRoundIds.includes(record.id)');
    expect(homeSource).toContain('journalShareRoundIds.includes(record.id)');
    expect(homeSource).toContain('title: "활터왔소 습사 일지"');
    expect(homeSource).toContain('활터왔소-${isDateView ? "날짜" : "활터"}-');
    expect(practiceResultCardSource).toContain("createPracticeSummaryCard");
    expect(practiceResultCardSource).not.toContain("포함된 순");
    expect(practiceResultCardSource).toContain("practiceRangeName?: string");
    expect(practiceResultCardSource).not.toContain("습사정 ·");
    expect(practiceResultCardSource).toContain('context.fillText(`${rangeLabel}${treeName ? ` · ${treeName}` : ""}`, 80, 128);');
    expect(practiceResultCardSource).toContain("const treeName = data.treeName?.trim();");
    expect(practiceResultCardSource).toContain("${treeName ? ` · ${treeName}` : \"\"}");
    expect(practiceResultCardSource).not.toContain("습사 일지 공유");
    expect(practiceResultCardSource).not.toContain("나의 나무 ·");
    expect(practiceResultCardSource).not.toContain("날짜별 습사기록");
    expect(practiceResultCardSource).toContain("headerImageUrl?: string");
    expect(practiceResultCardSource).toContain("drawContainImage");
    expect(practiceResultCardSource).toContain("const imageAspectRatio = headerImage && headerImage.naturalHeight > 0");
    expect(practiceResultCardSource).toContain("const imageFrameWidth = headerImage");
    expect(practiceResultCardSource).toContain("const imageFrameHeight = 190;");
    expect(practiceResultCardSource).toContain("const imageX = headerImage ? CARD_WIDTH - 160 - imageFrameWidth : 0;");
    expect(practiceResultCardSource).toContain("Math.min(500, Math.max(390, imageX - 92 - 28))");
    expect(practiceResultCardSource).toContain("getWrappedLineCount");
    expect(practiceResultCardSource).toContain("const summaryBottomPadding = 28;");
    expect(practiceResultCardSource).toContain("const textContentBottom = customCaption");
    expect(practiceResultCardSource).toContain("imageContentHeight + 56");
    expect(practiceResultCardSource).toContain("canvas.height = Math.max(2000, footerY + 80);");
    expect(practiceResultCardSource).toContain("context.fillRect(0, 0, CARD_WIDTH, 190);");
    expect(practiceResultCardSource).toContain("700 44px 'Noto Serif KR'");
    expect(practiceResultCardSource).toContain("const rowsHeight = isTwoColumnLayout ? 900");
    expect(practiceResultCardSource).toContain("formatRowWeather");
    expect(practiceResultCardSource).toContain("🌡");
    expect(practiceResultCardSource).toContain("💧");
    expect(practiceResultCardSource).toContain("☔");
    expect(practiceResultCardSource).toContain("💨");
    expect(practiceResultCardSource).toContain("getWindArrow");
    expect(practiceResultCardSource).toContain("apparentTemperatureC");
    expect(practiceResultCardSource).toContain("windDirectionDegrees");
    expect(practiceResultCardSource).not.toContain("longitudinalMps");
    expect(practiceResultCardSource).not.toContain("crosswindMps");
    expect(practiceResultCardSource).toContain("data.rows.length > 9");
    expect(practiceResultCardSource).toContain("data.rows.slice(0, isTwoColumnLayout ? 18 : 9)");
    expect(practiceResultCardSource).toContain("const columnCount = isTwoColumnLayout ? 2 : 1");
    expect(practiceResultCardSource).toContain("customCaption?: string");
    expect(practiceResultCardSource).toContain("drawWrappedText(context, `“${customCaption}”`");
    expect(practiceResultCardSource).toContain('shot === true ? "O" : shot === false ? "X"');
    expect(practiceResultCardSource).toContain('mark === "O" ? COLORS.red');
    expect(practiceResultCardSource).not.toContain('data.scopeLabel');
    expect(homeSource).toContain("const practiceRangeName =");
    expect(homeSource).toContain("practiceRangeName,");
    expect(homeSource).toContain('aria-label="공유 카드 헤더 사진 첨부"');
    expect(homeSource).toContain("weather: record.weather");
    expect(homeSource).toContain("headerImageUrl: journalShareHeaderImage");
  });

  it("메인 카드에 점 표시 없이 드래그앤드롭 순서와 저장된 순서를 적용한다", () => {
    expect(homeSource).toContain("MAIN_CARD_ORDER_KEY");
    expect(homeSource).toContain("mainCardOrder");
    expect(homeSource).toContain("moveMainCard");
    expect(homeSource).toContain("SortableMainCard");
    expect(homeSource).toContain('cardId="tree"');
    expect(homeSource).toContain('cardId="location"');
    expect(homeSource).toContain('cardId="status"');
    expect(homeSource).toContain('cardId="record"');
    expect(homeSource).toContain('cardId="stats"');
    expect(homeSource).toContain('cardId="journal"');
    expect(homeSource).toContain('cardId="support"');
    expect(homeSource).not.toContain("⠿ 손잡이");
    expect(homeSource).toContain("setMainCardOrder(current => moveMainCardOrder(current, source, target))");
  });

  it("첫 카드 이동 전에는 방법을, 이동 중에는 놓기 안내를 표시하고 완료 뒤 저장한다", () => {
    expect(homeSource).toContain("MAIN_CARD_MOVE_GUIDE_DONE_KEY");
    expect(homeSource).toContain("showMainCardMoveGuide");
    expect(homeSource).toContain("빈 곳을 길게 누른 뒤 위아래로 움직여 순서를 바꿔보세요.");
    expect(homeSource).toContain("원하는 위치에 놓으세요.");
    expect(homeSource).toContain('localStorage.setItem(MAIN_CARD_MOVE_GUIDE_DONE_KEY, "true")');
    expect(homeSource).toContain("onDragStateChange={setMainCardMoveActive}");
  });

  it("전문가용 앱 카드는 접기·닫기 상태를 기기별로 저장하고 다시 표시할 수 있다", () => {
    expect(homeSource).toContain("SUPPORT_EVENT_OPEN_KEY");
    expect(homeSource).toContain("SUPPORT_EVENT_DISMISSED_KEY");
    expect(homeSource).toContain("전문가용 앱");
    expect(homeSource).toContain("전문가용 앱 내용이 등록되면 이곳에 표시됩니다.");
    expect(homeSource).toContain("전문가용 앱 닫기");
    expect(homeSource).toContain("restoreAllMainCards");
    expect(homeSource).not.toContain("전문가용 앱 다시 표시");
    expect(homeSource).toContain('cardId="support"');
  });

  it("관리자가 전문가용 앱를 최대 5건까지 저장하면 사용자 카드에 최신순으로 표시한다", () => {
    expect(homeSource).toContain("SUPPORT_EVENTS_KEY");
    expect(homeSource).toContain("supportEventsInput");
    expect(homeSource).toContain("displaySupportEvents");
    expect(homeSource).toContain("MAX_SUPPORT_EVENTS");
    expect(homeSource).toContain("normalizeSupportEvents(supportEventsInput)");
    expect(homeSource).toContain("전문가용 앱 추가");
    expect(homeSource).toContain("날짜가 최신인 순서로 표시됩니다.");
  });

  it("관리자가 전문가용 앱에 JPEG 이미지를 첨부하고 사용자 카드에서 함께 볼 수 있다", () => {
    expect(homeSource).toContain('const SUPPORT_IMAGE_BUCKET = "support-images"');
    expect(homeSource).toContain("SUPPORT_IMAGE_MAX_BYTES");
    expect(homeSource).toContain('accept="image/jpeg"');
    expect(homeSource).toContain("uploadSupportEventImage");
    expect(homeSource).toContain("supabase.storage.from(SUPPORT_IMAGE_BUCKET).upload");
    expect(homeSource).toContain("이미지 첨부에 실패했습니다");
    expect(homeSource).toContain("이미지 해제");
    expect(homeSource).toContain("safeSupportImageUrl");
    expect(homeSource).toContain("<SupportEventImage imageUrl={event.imageUrl}");
  });

	  it("관리자는 행사 날짜와 사용 링크를 저장하고 사용자 카드는 안전한 웹 링크만 표시한다", () => {
    expect(homeSource).toContain('key: SUPPORT_EVENTS_KEY');
    expect(homeSource).toContain("event.date");
    expect(homeSource).toContain("event.locationUrl");
    expect(homeSource).toContain("safeExternalUrl(event.locationUrl)");
    expect(homeSource).toContain("📅 {formatDate(event.date)}");
	    expect(homeSource).toContain("📍 사용하기");
	    expect(homeSource).toContain('placeholder="사용 링크 (https://...)"');
	    expect(homeSource).toContain("min-h-9 items-center whitespace-nowrap");
    expect(homeSource).toContain('target="_blank"');
  });

  it("관리자는 후원·행사 안내 카드를 전체 사용자에게 보여주거나 숨길 수 있다", () => {
    expect(homeSource).toContain("SUPPORT_EVENT_ENABLED_KEY");
    expect(homeSource).toContain("supportEventEnabledInput");
    expect(homeSource).toContain("전체 사용자에게 전문가용 앱 표시");
    expect(homeSource).toContain('key: SUPPORT_EVENT_ENABLED_KEY, value: String(supportEventEnabledInput)');
    expect(homeSource).toContain("mainCardVisibility.support && supportEventEnabled && !supportEventDismissed");
  });

  it("메인 카드는 정돈된 테두리·그림자·오버플로우 스타일을 공유한다", () => {
    expect(homeSource).toContain("shadow-[0_4px_14px_rgba(61,90,62,0.08)]");
    expect(homeSource).toContain("border: \"1px solid #E6DED0\"");
    expect(homeSource).toContain("rounded-2xl overflow-hidden");
    expect(homeSource).toContain('rounded-2xl overflow-hidden shadow-[0_4px_14px_rgba(61,90,62,0.08)] ${collapsible ? "p-0" : "p-4"}');
  });

  it("공지와 메인 카드의 접힘 화살표를 공통 Chevron UI로 통일한다", () => {
    expect(homeSource).toContain("function CollapseChevron");
    expect(homeSource).toContain("<CollapseChevron open={treeOpen} />");
    expect(homeSource).toContain("<CollapseChevron open={locationOpen} />");
    expect(homeSource).toContain("<CollapseChevron open={statusOpen} />");
    expect(homeSource).toContain("<CollapseChevron open={open} />");
    expect(homeSource).toContain("<CollapseChevron open={statOpen} />");
    expect(homeSource).toContain("<CollapseChevron open={journalOpen} />");
  });

  it("접힌 메인 카드의 헤더 높이와 제목·화살표 정렬을 통일한다", () => {
    expect(homeSource).toContain("flex h-14 items-center justify-between px-4");
    expect(homeSource).toContain("flex h-14 w-full items-center justify-between px-4");
    expect(homeSource).toContain('collapsible ? "p-0" : "p-4"');
    expect(homeSource).toContain('className="flex h-14 w-full items-center justify-between px-4 text-left');
  });

  it("접힌 카드에 설명 없이 핵심 요약 값을 표시한다", () => {
    expect(homeSource).toContain("collapsedLocationSummary");
    expect(homeSource).toContain("latestRecordSummary");
    expect(homeSource).toContain("visitedClubSummary");
    expect(homeSource).toContain("visitedClubDaysSummary");
    expect(homeSource).toContain("totalClubUserCount");
    expect(homeSource).toContain("summary={latestRecordSummary}");
    expect(homeSource).toContain("summary={!statOpen ? `활터 ${visitedClubSummary}곳` : undefined}");
    expect(homeSource).toContain("summary={!statusOpen ? `현재원 ${totalClubUserCount}명` : undefined}");
    expect(homeSource).toContain("summary={!journalOpen ? `${visitedClubDaysSummary}일` : undefined}");
    expect(homeSource).not.toContain("totalMollgiSummary");
  });

  it("시수 통계의 방문 활터 수는 메모 전용·0중 기록도 포함한다", () => {
    expect(homeSource).toContain("const visitedClubRecords = useMemo(");
    expect(homeSource).toContain("records.filter((record) => isValidDate(record.date) && Boolean(record.clubName?.trim()))");
    expect(homeSource).toContain("visitedClubRecords.map((record) => record.clubName?.trim())");
    expect(homeSource).not.toContain("practiceRounds.map((record) => record.clubName?.trim())");
  });

  it("메인 카드를 펼치면 해당 카드가 보이도록 부드럽게 자동 스크롤한다", () => {
    expect(homeSource).toContain("previousMainCardOpenRef");
    expect(homeSource).toContain('data-main-card-id="${openedCardId}"');
    expect(homeSource).toContain('querySelector<HTMLElement>("header.sticky")');
    expect(homeSource).toContain("getBoundingClientRect().height");
    expect(homeSource).toContain("window.scrollTo({ top: Math.max(0, top), behavior: \"smooth\" })");
    expect(homeSource).toContain("- headerHeight - 12");
    expect(homeSource).toContain("}, 380);");
  });

  it("메인 카드 헤더의 아이콘·제목·요약을 공통 형식으로 정돈한다", () => {
    expect(homeSource).toContain("function CardHeaderContent");
    expect(homeSource).toContain('icon="location" title="당근 활터"');
    expect(homeSource).toContain('icon="status" title="왔소 현황"');
    expect(homeSource).toContain('icon="record"');
    expect(homeSource).toContain('icon="journal" title="습사 일지"');
    expect(homeSource).toContain("function CardIcon");
    expect(homeSource).toContain("CARD_ICON_MAP");
    expect(homeSource).toContain("CARD_ICON_HINTS");
    expect(homeSource).toContain('title={CARD_ICON_HINTS[name]}');
    expect(homeSource).toContain('aria-label={CARD_ICON_HINTS[name]}');
    expect(homeSource).toContain("활터를 선택하거나 검색");
    expect(homeSource).toContain("기간별 습사 통계");
    expect(homeSource).toContain("grid-cols-[1.75rem_5rem_minmax(0,1fr)]");
    expect(homeSource).toContain("mobile-card-heading min-w-0 truncate text-base font-bold leading-tight");
    expect(homeSource).toContain("mobile-card-summary justify-self-start max-w-full truncate rounded-full px-2 py-0.5 text-center text-xs font-semibold leading-4 tabular-nums");
  });

  it("휴대폰에서 카드 제목·보조 문구·통계 수치를 읽기 쉬운 공통 스타일로 표시한다", () => {
    expect(globalStyles).toContain("@media (max-width: 480px)");
    expect(globalStyles).toContain(".text-xs");
    expect(globalStyles).toContain("font-size: 0.8125rem");
    expect(globalStyles).toContain("line-height: 1.45");
    expect(globalStyles).toContain("text-rendering: optimizeLegibility");
  });

  it("습사 일지 도구 버튼도 공통 선형 아이콘 체계를 사용한다", () => {
    expect(homeSource).toContain("RecordToolIconButton");
    expect(homeSource).toContain('data-testid={id === "recordTools" ? "journal-record-tools" : undefined}');
    expect(homeSource).toContain('id="recordTools"');
    expect(homeSource).toContain("JOURNAL_RECORD_TOOLS_OPEN_KEY");
    expect(homeSource).toContain("userSettingsOpen.recordTools");
    expect(homeSource).toContain('toggleUserSettingsSection("recordTools")');
    expect(homeSource).toContain("저장·백업");
    expect(homeSource).toContain("처음이면 여기서 순서대로 확인하세요");
    expect(homeSource).toContain("처음 사용자 안내");
    expect(homeSource).toContain("대부분은 아무것도 누르지 않아도 됩니다.");
    expect(homeSource).toContain("data-management-steps");
    expect(homeSource).toContain("평소에는 자동 저장");
    expect(homeSource).toContain("파일로 옮길 때는 CSV·JSON");
    expect(homeSource).toContain("활터왔소 폴더 연결");
    expect(homeSource).toContain("appDirectorySupported");
    expect(homeSource).toContain("openFromAppDirectory");
    expect(homeSource).toContain("saveToAppDirectory");
    expect(homeSource).toContain("기기 변경용 전체 백업");
    expect(homeSource).toContain("습사 기록 파일");
    expect(homeSource).toContain("활터 메모 관리");
    expect(homeSource).toContain("활터 메모 목록 열기");
    expect(homeSource).toContain("data-club-notes-manager-overlay");
    expect(homeSource).toContain("저장·백업은 설정의 ‘저장·백업’에서 한 곳에 관리합니다.");
    expect(homeSource).toContain('className="mt-2 grid grid-cols-2 gap-2"');
    expect(homeSource).toContain('className="mt-2 grid grid-cols-3 gap-2"');
    expect(homeSource).toContain(">보기</span>");
    expect(homeSource).toContain('icon="backup" label="전체 백업 저장"');
    expect(homeSource).toContain('icon="restore" label="전체 백업 불러오기"');
    expect(homeSource).toContain('icon="import" label="습사 CSV 불러오기"');
    expect(homeSource).toContain('icon="delete" label="습사 기록 초기화"');
    expect(homeSource).toContain('icon="download" label="습사 CSV 저장"');
    expect(homeSource).toContain('<CardIcon name="backup" />');
    expect(homeSource).toContain('<CardIcon name="record" />');
    const settingsIndex = homeSource.indexOf('aria-labelledby="user-settings-title"');
    const recordToolsIndex = homeSource.indexOf('id="recordTools"');
    const mainIndex = homeSource.indexOf('<main');
    expect(settingsIndex).toBeGreaterThanOrEqual(0);
    expect(recordToolsIndex).toBeGreaterThan(settingsIndex);
    expect(recordToolsIndex).toBeLessThan(mainIndex);
    expect(recordToolsIndex).toBeLessThan(homeSource.indexOf('id="cardVisibility"'));
    expect(homeSource).toContain('ref={importFileRef}');
    expect(homeSource).toContain('ref={portableBackupFileRef}');
  });


  it("설정 카드는 각각 접고 펼칠 수 있으며 마지막 상태를 저장한다", () => {
    expect(homeSource).toContain("USER_SETTINGS_SECTIONS_KEY");
    expect(homeSource).toContain("type UserSettingsSectionId");
    expect(homeSource).toContain("function UserSettingsSection");
    expect(homeSource).toContain("setUserSettingsOpen");
    expect(homeSource).toContain('aria-controls={`user-settings-${id}`}');
    expect(homeSource).toContain('data-settings-section={id}');
    expect(homeSource).toContain('id="targetBearing"');
    expect(homeSource).toContain('data-target-bearing-settings');
    expect(homeSource).toContain('활터별 과녁 방위각');
    expect(homeSource).toContain('활터마다 최근 입력값을 보고 수정합니다');
    expect(homeSource).toContain('saveTargetBearingForClub(club.name, event.target.value)');
    expect(homeSource).toContain('`${club.name} 과녁 방위각 설정`');
    expect(homeSource).toContain('targetBearingByClub[club.name] ?? ""');
    expect(homeSource).toContain('방위각 CSV 저장');
    expect(homeSource).toContain('방위각 CSV 불러오기');
    expect(homeSource).toContain('활터명,과녁방위각(°)');
    expect(homeSource).toContain('방위각 CSV 미리보기');
    expect(homeSource).toContain('확인하고 저장');
    expect(homeSource).toContain('pendingTargetBearingCsv');
    expect(homeSource).toContain('id="appearance"');
    expect(homeSource).toContain('data-text-scale-settings');
    expect(homeSource).toContain('id="mapProvider"');
    expect(homeSource).toContain('title="지도·날씨 설정"');
    expect(homeSource).toContain('WEATHER_PROVIDER_KEY');
    expect(homeSource).toContain('data-weather-provider-toggle');
    expect(homeSource).toContain('aria-label="날씨 정보 소스 선택"');
    expect(homeSource).toContain('["kma", "기상청"]');
    expect(homeSource).toContain('["open-meteo", "Open-Meteo"]');
    expect(homeSource).not.toContain('["auto", "기상청 우선"]');
    expect(homeSource).toContain('선택한 소스만 조회하며, 실패하면 기존 날씨 정보를 유지합니다.');
    expect(homeSource).toContain('APP_SKIN_KEY');
    expect(homeSource).toContain('data-app-skin');
    expect(homeSource).toContain('title="화면 설정"');
    expect(homeSource).not.toContain('<UserSettingsSection id="appSkin"');
    expect(homeSource).not.toContain('<UserSettingsSection id="textScale"');
    expect(homeSource).toContain('대나무 숲');
    expect(homeSource).toContain('가을 숲');
    expect(homeSource).toContain('id="cardVisibility"');
    expect(homeSource).toContain("PastNoticePanel");
    expect(homeSource).not.toContain('data-card-order-settings');
    expect(homeSource).toContain("홈 화면에서 사용할 카드만 선택하세요. 선택은 이 기기에 저장됩니다.");
    expect(homeSource).not.toContain("카드 순서 기본값으로 되돌리기");
    expect(homeSource).not.toContain('<UserSettingsSection id="cardOrder"');
  });

  it("가을 숲 스킨은 별도 장식 레이어 없이 공통 구조와 전역 팔레트를 유지한다", () => {
    expect(globalStyles).toContain('html[data-app-skin="autumn"]');
    expect(globalStyles).toContain("#5c3026");
    expect(globalStyles).toContain("#f3e4cf");
    expect(globalStyles).toContain('html[data-app-skin="autumn"] body');
    expect(globalStyles).toContain("overflow-anchor: none");
    expect(globalStyles).toContain('html[data-app-skin="autumn"] .app-header');
    expect(globalStyles).toMatch(/html\[data-app-skin="autumn"\]\s+\.app-shell\s*\{[^}]*radial-gradient\(/);
    expect(globalStyles).not.toMatch(/html\[data-app-skin="autumn"\]\s+\.app-shell\s*::?(?:before|after)/);
    expect(globalStyles).not.toMatch(/html\[data-app-skin="autumn"\]\s+\.app-shell\s*>\s*:not\(/);
    expect(homeSource).toContain('selectAppSkin("autumn")');
    expect(homeSource).toContain('selectAppSkin("bamboo")');
    expect(homeSource).toContain('<Leaf size={15}');
    expect(homeSource).toContain('className="grid grid-cols-3 gap-1.5" role="group" aria-label="앱 스킨 선택"');
    expect(homeSource).toContain('className="winter-skin-swatch flex h-7 w-full');
  });

  it("기존 습사 기록에도 로컬 미디어를 추가할 수 있다", () => {
    expect(homeSource).toContain("const addMediaToRecord = async");
    expect(homeSource).toContain("saveRecordMedia(id, accepted)");
    expect(homeSource).toContain("media: [...(item.media ?? []), ...savedMedia]");
    expect(homeSource).toContain('data-testid={`record-media-input-${record.id}`}');
    expect(homeSource).toContain('aria-label={`이 기록에 사진, 동영상 또는 음성 첨부');
    expect(homeSource).toContain("미디어 첨부");
    expect(homeSource).toContain("이 기기에 저장");
  });

  it("기록의 첨부 파일은 개별 삭제 확인 후 기기 저장소와 기록 정보에서 제거한다", () => {
    expect(homeSource).toContain("const deleteMediaFromRecord = async");
    expect(homeSource).toContain("await deleteRecordMedia([mediaId])");
    expect(homeSource).toContain("media: (item.media ?? []).filter((media) => media.id !== mediaId)");
    expect(homeSource).toContain('aria-label={`${attachment.name} 첨부 삭제`}');
    expect(homeSource).toContain('role="alertdialog"');
    expect(homeSource).toContain("파일만 삭제합니다. 이 작업은 되돌릴 수 없습니다.");
    expect(homeSource).toContain("첨부 삭제");
  });

  it("날씨는 습사 기록 카드 진입 시 즉시 최신 조회하고 캐시·수동 갱신 실패 시 이전 값을 유지한다", () => {
    expect(homeSource).toContain('import { fetchCurrentWeather, getWindDirectionLabel, type PracticeWeather, type WeatherProvider } from "@/lib/weather"');
    expect(homeSource).toContain('const PRACTICE_WEATHER_CACHE_KEY = "practice_weather_cache"');
    expect(homeSource).toContain("const WEATHER_SAVE_MAX_AGE_MS = 10 * 60 * 1000");
    expect(homeSource).toContain('localStorage.getItem(PRACTICE_WEATHER_CACHE_KEY)');
    expect(homeSource).toContain("const weather = latestWeather ?? practiceWeather ?? undefined");
    expect(homeSource).toContain("weather,");
    expect(homeSource).toContain("weather.temperatureC.toFixed(1)");
    expect(homeSource).toContain("relativeHumidityPercent");
    expect(homeSource).toContain("windSpeedKmh.toFixed(1)");
    expect(homeSource).toContain("precipitationProbabilityPercent");
    expect(homeSource).toContain("windDirectionDegrees");
    expect(homeSource).toContain("targetBearingDegrees");
    expect(homeSource).toContain("과녁 방위각");
    expect(homeSource).toContain("종풍");
    expect(homeSource).toContain("횡풍");
    expect(homeSource).toContain("longitudinalMps");
    expect(homeSource).toContain("crosswindMps");
    expect(homeSource).toContain("weather.windSpeedKmh / 3.6");
    expect(homeSource).toContain("longitudinalMps: -windSpeedMps * Math.cos(relativeRadians)");
    expect(homeSource).toContain("crosswindMps: -windSpeedMps * Math.sin(relativeRadians)");
    expect(homeSource).toContain("formatSignedMps");
    expect(homeSource).toContain('value >= 0 ? "+" : ""');
    expect(homeSource).toContain("longitudinalMps: -windSpeedMps * Math.cos(relativeRadians)");
    expect(homeSource).toContain("crosswindMps: -windSpeedMps * Math.sin(relativeRadians)");
    expect(homeSource).toContain("formatSignedMps");
    expect(homeSource).toContain('value >= 0 ? "+" : ""');
    expect(homeSource).toContain('const TARGET_BEARING_BY_CLUB_KEY = "target_bearing_by_club"');
    expect(homeSource).toContain("readTargetBearingByClub");
    expect(homeSource).toContain("targetBearingByClub[selectedClub.name]");
    expect(homeSource).toContain('setTargetBearingInput(targetBearingByClub[selectedClub.name] ?? "")');
    expect(homeSource).toContain('const [targetBearingInput, setTargetBearingInput] = useState("")');
    expect(homeSource).toContain('const [targetBearingClubName, setTargetBearingClubName] = useState<string | null>(null)');
    expect(homeSource).toContain("setTargetBearingClubName(selectedClub.name)");
    expect(homeSource).toContain("targetBearingClubName === selectedClub?.name ? parseTargetBearing(targetBearingInput) : undefined");
    expect(homeSource).toContain("[selectedClub?.name, targetBearingByClub]");
    expect(homeSource).toContain("getWindDirectionLabel");
    expect(homeSource).toContain("기온(°C),습도(%),풍속(km/h),강수확률(%),풍향(°),과녁방위각(°)");
    expect(homeSource).toContain("강수확률");
    expect(homeSource).toContain("풍향");
    expect(homeSource).toContain("Open-Meteo");
    expect(homeSource).toContain("const [currentWeather, setCurrentWeather]");
    expect(homeSource).toContain("targetBearingByClub[selectedClub.name] ?? \"\"");
    expect(homeSource).toContain("const latitude = myLatRef.current ?? selectedClub?.latitude ?? null");
    expect(homeSource).toContain("const longitude = myLngRef.current ?? selectedClub?.longitude ?? null");
    expect(homeSource).toContain("등록된 활터 전체를 순회하지 않고");
    expect(homeSource).toContain("data-practice-card-weather");
    expect(homeSource).toContain("현재 위치·현재 활터 날씨");
    expect(homeSource).toContain("현재 위치·현재 활터 날씨 새로고침");
    expect(homeSource).toContain("WEATHER_MANUAL_REFRESH_COOLDOWN_MS = 5_000");
    expect(homeSource).toContain("if (weatherRefreshing || now - lastWeatherRefreshAtRef.current < WEATHER_MANUAL_REFRESH_COOLDOWN_MS) return");
    expect(homeSource).toContain("const practiceWeather = currentWeather");
    expect(homeSource).toContain("const weatherLoadedOnRecordOpenRef = useRef(false);");
    expect(homeSource).toContain("if (!recordOpen) {");
    expect(homeSource).toContain("weatherLoadedOnRecordOpenRef.current = false;");
    expect(homeSource).toContain("weatherLoadedOnRecordOpenRef.current = true;");
    expect(homeSource).toContain("[recordOpen, isPageVisible]");
    expect(homeSource).toContain("void loadPracticeWeather();");
    expect(homeSource).toContain("const weatherAge = practiceWeather?.fetchedAt");
    expect(homeSource).toContain("const needsFreshWeather = !practiceWeather");
    expect(homeSource).toContain("const latestWeather = needsFreshWeather ? await loadPracticeWeather() : undefined");
    expect(homeSource).toContain("const weather = latestWeather ?? practiceWeather ?? undefined");
    expect(homeSource).toContain("const currentLocationClub = useMemo(() => {");
    expect(homeSource).toContain("filter(({ distance }) => distance * 1000 <= GEOFENCE_M)");
    expect(homeSource).toContain("currentLocationClub.name");
    expect(homeSource).toContain("현재 위치 · ${currentLocationClub.name}");
    expect(homeSource).toContain("const windComponents = typeof targetBearingDegrees === \"number\" ? getWindComponents(weather, targetBearingDegrees) : undefined");
    expect(homeSource).toContain('"내 위치 기준"');
    expect(homeSource).toContain("function formatKstWeatherTimestamp(value: string)");
    expect(homeSource).toContain('Intl.DateTimeFormat("ko-KR"');
    expect(homeSource).toContain('timeZone: "Asia/Seoul"');
    expect(homeSource).toContain('weather.precipitationType === "snow"');
    expect(homeSource).toContain('aria-label="강설"');
    expect(homeSource).toContain('aria-label="강수확률"');
    expect(homeSource).toContain("function getWeatherVisual(weather: PracticeWeather)");
    expect(homeSource).toContain("data-weather-visual={visual.kind}");
    expect(homeSource).toContain("data-weather-precipitation-level={visual.level}");
    expect(homeSource).toContain("Snowflake");
    expect(homeSource).toContain("CloudRain");
    expect(homeSource).toContain("ThermometerSnowflake");
    expect(homeSource).toContain("ThermometerSun");
    expect(homeSource).toContain("thermalTemperature < 0");
    expect(homeSource).toContain("thermalTemperature >= 33");
    expect(homeSource).toContain("const thermalTemperature = weather.apparentTemperatureC ?? weather.temperatureC");
    expect(homeSource).toContain('aria-label="체감온도"');
    expect(homeSource).toContain("apparentTemperatureC");
    expect(homeSource).toContain('background: "#FFF0ED"');
    expect(homeSource).toContain("windSpeedKmh >= 30");
    expect(homeSource).toContain('data-weather-wind-warning={visual.windWarning ? "true" : "false"}');
    expect(homeSource).toContain('aria-label="강풍 주의"');
    expect(homeSource).toContain("weather-wind-warning");
    expect(globalStyles).toContain("@keyframes weather-wind-sway");
    expect(globalStyles).toContain(".weather-wind-warning svg");
    expect(homeSource).toContain('probability >= 70');
    expect(homeSource).toContain('probability >= 40');
    expect(homeSource).toContain("날씨 기준 시각 미상");
    expect(homeSource).toContain('aria-label="날씨 기준 시각"');
    expect(homeSource).not.toContain("저장 시 함께 기록");
    expect(homeSource).toContain("내 위치 확인 필요");
    expect(homeSource).not.toContain("clubWeatherById");
    expect(homeSource).toContain("활터 검색 · 탭하여 변경");
    expect(homeSource).toContain("void loadPracticeWeather();");
    expect(homeSource).toContain("날씨 업데이트 지연 (이전 정보 표시 중)");
    expect(homeSource).not.toContain("WEATHER_AUTO_REFRESH_INTERVAL_MS");
    expect(homeSource).not.toContain("window.setInterval");
    expect(homeSource).toContain("새로고침 버튼을 누르면 기상청이 제공하는 최신 실황을 다시 조회합니다.");
    expect(homeSource).toContain("카드 진입 즉시 조회하고, 버튼으로 다시 갱신");
    expect(homeSource).toContain("localStorage.setItem(PRACTICE_WEATHER_CACHE_KEY");
    expect(homeSource).not.toContain("loadClubWeather");
    expect(homeSource).toContain("[isPageVisible, selectedClub?.id, selectedClub?.latitude, selectedClub?.longitude, weatherProvider]");
    expect(homeSource).toContain('aria-label="날씨 정보 출처"');
    expect(homeSource).toContain('weather.source === "kma" ? "기상청 초단기실황"');
    expect(homeSource).toContain('weather.source === "kma" ? "기상청 초단기실황" : "Open-Meteo"');
    expect(homeSource).toContain("출처 {sourceLabel}");
    expect(homeSource).toContain('aria-label="1시간 강수량"');
  });

  it("활터별 개인 메모를 검색하고 카드 목록에서 다시 활터로 이동한다", () => {
    expect(homeSource).toContain("showClubNotesManager");
    expect(homeSource).toContain("메모 목록 관리");
    expect(homeSource).toContain('id="club-notes-manager-title"');
    expect(homeSource).toContain("활터 메모 목록 검색");
    expect(homeSource).toContain("활터에서 열기");
    expect(homeSource).toContain("filteredClubNoteNames");
  });

  it("기기 이전용 ZIP은 기록·첨부·설정을 백업하고 병합 또는 전체 복원을 선택하게 한다", () => {
    expect(homeSource).toContain("createPortableBackup({ records, settings: getPortableSettings(), media })");
    expect(homeSource).toContain("readPortableBackup(file)");
    expect(homeSource).toContain("mergePortableBackup(records, currentMedia, pendingPortableBackup)");
    expect(homeSource).toContain("restoreRecordMedia(pendingPortableBackup.media, { replace: true })");
    expect(homeSource).toContain("병합 복원 · 권장");
    expect(homeSource).toContain("전체 복원 · 현재 데이터 덮어쓰기");
    expect(homeSource).toContain("PORTABLE_SETTING_KEYS");
    expect(homeSource).toContain("TARGET_BEARING_BY_CLUB_KEY");
    expect(homeSource).toContain("CLUB_PERSONAL_NOTES_KEY");
    expect(homeSource).toContain("CLUB_PERSONAL_LINKS_KEY");
    expect(homeSource).toContain("CLUB_PERSONAL_MEDIA_KEY");
  });

  it("전체 복원 직전에는 현재 상태를 자동 안전 ZIP으로 보관하고 실패 시 덮어쓰기를 시작하지 않는다", () => {
    expect(homeSource).toContain("createSafetyBackupBeforeReplace");
    expect(homeSource).toContain("saveLatestSafetyBackup(archive");
    expect(homeSource).toContain("await createSafetyBackupBeforeReplace()");
    expect(homeSource).toContain("현재 상태를 안전하게 보관하지 못해 전체 복원을 시작하지 않았습니다");
    expect(homeSource).toContain('data-testid="replace-safety-backup-notice"');
    expect(homeSource).toContain("자동 안전 백업 후 전체 복원");
    expect(homeSource).toContain("최근 안전 백업 보관됨");
  });

  it("접힌 카드 요약은 나의 나무 수령 배지와 같은 시작선에 정렬한다", () => {
    expect(homeSource).toContain('className="relative flex w-20 shrink-0 items-center group"');
    expect(homeSource).toContain("grid-cols-[1.75rem_5rem_minmax(0,1fr)]");
    expect(homeSource).toContain("justify-self-start max-w-full truncate rounded-full");
  });

  it("나의 나무 제목은 고정 폭 기준선에서도 편집 아이콘 때문에 잘리지 않는다", () => {
    expect(homeSource).toContain("min-w-0 flex-1 truncate pr-3 text-base");
    expect(homeSource).toContain("pointer-events-none absolute right-0 text-xs");
  });

  it("설정에서 카드별 표시·숨김 상태를 바꾸고 다시 모두 표시할 수 있다", () => {
    expect(homeSource).toContain("MAIN_CARD_VISIBILITY_KEY");
    expect(homeSource).toContain("mainCardVisibility");
    expect(homeSource).toContain("toggleMainCardVisibility");
    expect(homeSource).toContain("카드 표시");
    expect(homeSource).toContain("모든 카드 다시 표시");
    expect(homeSource).toContain("visible={mainCardVisibility.record}");
  });

  it("설정에는 별도의 카드 배치 카드가 없다", () => {
    const visibilityIndex = homeSource.indexOf('<UserSettingsSection id="cardVisibility"');
    const orderSettingsIndex = homeSource.indexOf("data-card-order-settings");
    expect(visibilityIndex).toBeGreaterThanOrEqual(0);
    expect(orderSettingsIndex).toBe(-1);
    expect(homeSource).not.toContain("카드 순서 기본값으로 되돌리기");
    expect(homeSource).not.toContain('open={userSettingsOpen.cardOrder}');
  });

  it("설정 메뉴에서 최근 닫은 공지를 확인하고 배너를 다시 표시할 수 있다", () => {
    expect(homeSource).toContain("PastNoticePanel");
    expect(homeSource).toContain("activeNotice={activeNotice}");
    expect(homeSource).toContain("dismissedNotice={dismissedNotice}");
    expect(homeSource).toContain("restoreDismissedNotice");
  });

  it("일반 사용자가 카드 표시 설정 안에서 지난 공지를 확인할 수 있다", () => {
    expect(homeSource).toContain("showUserSettings");
    expect(homeSource).toContain("설정 열기");
    expect(homeSource).toContain("⚙️ 설정");
    expect(homeSource).toContain("PastNoticePanel");
    expect(homeSource).not.toContain('<UserSettingsSection id="pastNotice"');
  });

  it("설정에서 네 단계 글자 크기를 선택하고 기기별로 저장해 앱 전체에 적용한다", () => {
    expect(homeSource).toContain("TEXT_SCALE_STORAGE_KEY");
    expect(homeSource).toContain("normalizeTextScale(localStorage.getItem(TEXT_SCALE_STORAGE_KEY))");
    expect(homeSource).toContain("document.documentElement.style.fontSize");
    expect(homeSource).toContain('aria-label="글자 크기 선택"');
    expect(homeSource).toContain('role="radio"');
    expect(homeSource).toContain("글자 크기");
    expect(homeSource).toContain("이 기기에서 계속 유지됩니다.");
    expect(homeSource).toContain("selectTextScale(option.value)");
    expect(homeSource).toContain("기본 크기로 되돌리기");
  });



  it("습사 일지는 전체·날짜·몰기·활터 순서 탭과 선택형 날짜·활터 상세 보기를 제공한다", () => {
    expect(homeSource).toContain('const [journalView, setJournalView] = useState<"날짜별" | "전체" | "몰기" | "활터별">');
    expect(homeSource).toContain('const [selectedJournalDate, setSelectedJournalDate] = useState<string | null>(null)');
    expect(homeSource).toContain('const [selectedJournalClub, setSelectedJournalClub] = useState<string | null>(null)');
    expect(homeSource).toContain('{ value: "전체", label: "전체" }');
    expect(homeSource).toContain('{ value: "날짜별", label: "날짜" }');
    expect(homeSource).toContain('{ value: "몰기", label: "몰기" }');
    expect(homeSource).toContain('{ value: "활터별", label: "활터" }');
    expect(homeSource).toContain('journalView === "활터별"');
    expect(homeSource).toContain('const journalClubGroups = Array.from');
    expect(homeSource).toContain('record.clubName?.trim() || "활터 미지정"');
    expect(homeSource).toContain('data-testid="journal-date-list"');
    expect(homeSource).toContain('data-testid="journal-date-detail"');
    expect(homeSource).toContain('data-testid="journal-club-list"');
    expect(homeSource).toContain('data-testid="journal-club-detail"');
    expect(homeSource).toContain("날짜 목록으로");
    expect(homeSource).toContain("활터 목록으로");
    expect(homeSource).not.toContain('총 {records.length}순 기록');
  });

  it("습사 일지는 열린 상태에서 전체 날짜를 표시하고 긴 내용은 터치 스크롤할 수 있다", () => {
    expect(homeSource).toContain('maxHeight: journalOpen ? "min(74dvh, 880px)" : 0');
    expect(homeSource).toContain('overflowY: journalOpen ? "auto" : "hidden"');
    expect(homeSource).toContain('className="touch-pan-y overscroll-contain"');
    expect(homeSource).toContain('WebkitOverflowScrolling: "touch"');
    expect(homeSource).toContain("{dateGroups.map((group) => (");
    expect(homeSource).not.toContain("dateGroups.slice(0, visibleDays)");
    expect(homeSource).not.toContain("이전 기록 5일 더보기");
  });

  it("습사 일지는 메모·활터·날짜 검색과 검색어 초기화를 제공한다", () => {
    expect(homeSource).toContain('useState("")');
    expect(homeSource).toContain('aria-label="습사 일지 검색"');
    expect(homeSource).toContain('placeholder="메모 · 활터 · 날짜 검색"');
    expect(homeSource).toContain('aria-label="일지 검색어 지우기"');
    expect(homeSource).toContain("const journalRecords = filterJournalRecords(records, journalSearch, {");
    expect(homeSource).toContain("선택한 검색·기간 조건의 기록이 없습니다");
  });

  it("습사 일지는 시작일·종료일로 기간을 제한하고 조건을 한 번에 초기화할 수 있다", () => {
    expect(homeSource).toContain('aria-label="습사 일지 시작일"');
    expect(homeSource).toContain('aria-label="습사 일지 종료일"');
    expect(homeSource).toContain('data-testid="journal-period-filter"');
    expect(homeSource).toContain("updateJournalStartDate");
    expect(homeSource).toContain("updateJournalEndDate");
    expect(homeSource).toContain("clearJournalFilters");
    expect(homeSource).toContain("검색·기간 조건 지우기");
    expect(homeSource).toContain("filterJournalRecords(records, journalSearch, {");
  });

  it("CSV 내보내기에서 전문가 과녁 위치를 보존하며 기존 헤더도 계속 읽는다", () => {
    expect(homeSource).toContain('"순번,날짜(KST),관중수,습사내역,메모,활터명,위도,경도,기록유형,첨부수,전문가과녁위치,기온(°C),습도(%),풍속(km/h),강수확률(%),풍향(°),과녁방위각(°)\\n"');
    expect(homeSource).toContain("활터왔소_습사일지_${todayKST()}.csv");
    expect(homeSource).toContain('!/^순번,/.test(l)');
    expect(homeSource).toContain('cols[8]?.trim() === "메모" ? "memo" : "round"');
    expect(homeSource).toContain("serializeExpertTargetPositions(r.positions)");
    expect(homeSource).toContain("parseExpertTargetPositions(cols[10])");
    expect(homeSource).toContain("createCSVRow([");
    expect(homeSource).toContain("parseCSVRow(dataLines[i])");
  });

  it("전문가 기록은 모바일에서 1시부터 5시와 초기화를 한 줄에 배치하고 미입력 안내를 표시하지 않는다", () => {
    const recordStart = homeSource.indexOf('title="습사 기록"');
    const journalStart = homeSource.indexOf('title="습사 일지"', recordStart);
    const recordSection = homeSource.slice(recordStart, journalStart > recordStart ? journalStart : undefined);

    expect(recordSection).toContain("grid w-full grid-cols-6 gap-1.5");
    expect(recordSection).toContain("min-w-0 w-full rounded-lg px-1 text-xs font-bold");
    expect(recordSection).not.toContain("미입력");
    expect(recordSection).not.toContain("현재 입력 현황");
  });

  it("새 습사 기록에서는 미디어 첨부 영역을 숨기고 기존 기록의 미디어 관리는 유지한다", () => {
    const recordStart = homeSource.indexOf('title="습사 기록"');
    const journalStart = homeSource.indexOf('title="습사 일지"', recordStart);
    const recordSection = homeSource.slice(recordStart, journalStart > recordStart ? journalStart : undefined);

    expect(recordSection).not.toContain("사진·동영상·음성 첨부");
    expect(recordSection).not.toContain("aria-label=\"사진, 동영상 또는 음성 첨부\"");
    expect(homeSource).toContain("getPracticeRecordSaveMode({");
    expect(homeSource).toContain("kind: saveMode");
    expect(homeSource).toContain("메모 기록 저장 완료");
    expect(homeSource).toContain("saveRecordMedia(recordId");
    expect(homeSource).toContain("<RecordMediaList media={record.media} onRequestDelete={setPendingMediaDelete} />");
    expect(homeSource).toContain("clearRecordMedia()");
  });

  it("습사일지의 저장 날씨에 기록 당시 과녁 방위각을 연결해 종풍·횡풍을 표시한다", () => {
    expect(homeSource).toContain("record.targetBearingDegrees");
    expect(homeSource).toContain("targetBearingDegrees={record.targetBearingDegrees}");
    expect(homeSource).toContain("windComponents && <span aria-label=\"종풍 횡풍\">");
  });

  it("접힌 전문가용 앱 카드에 현재 표시 중인 안내 메시지 수를 요약으로 표시한다", () => {
    expect(homeSource).toContain('title="전문가용 앱"');
    expect(homeSource).toContain('summary={!supportEventOpen ? `${getVisibleSupportEventCount(displaySupportEvents)}건` : undefined}');
  });

  it("휴대폰 설정 창은 화면 높이에 맞춰 내부 내용을 스크롤할 수 있다", () => {
    expect(homeSource).toContain("fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-4");
    expect(homeSource).toContain("data-settings-overlay");
    expect(homeSource).toContain("max-h-[calc(100dvh-2rem)]");
    expect(homeSource).toContain("my-auto max-h-[calc(100dvh-2rem)]");
    expect(homeSource).toContain("touch-pan-y overflow-y-auto overscroll-contain");
    expect(homeSource).toContain('WebkitOverflowScrolling: "touch"');
  });

  it("처음 사용 안내와 활터 메모 목록은 두 스킨에서 같은 모바일 크기를 사용한다", () => {
    expect(firstUseGuideSource).toContain("data-first-use-guide-modal");
    expect(firstUseGuideSource).toContain("max-h-[calc(100svh-2rem)]");
    expect(firstUseGuideSource).toContain("touch-pan-y overflow-y-auto overscroll-contain");
    expect(homeSource).toContain("data-club-notes-manager-modal");
    expect(homeSource).toContain("max-h-[calc(100svh-2rem)]");
    expect(globalStyles).toContain("[data-first-use-guide-modal],");
    expect(globalStyles).toContain("[data-club-notes-manager-modal]");
    expect(globalStyles).toContain("max-height: calc(100svh - 2rem)");
    expect(globalStyles).toContain("box-sizing: border-box");
  });

  it("가을 숲 장식이 메인 페이지와 고정 모달의 가로 폭을 넓히지 않는다", () => {
    expect(globalStyles).toContain('html[data-app-skin="autumn"] body');
    expect(globalStyles).toContain("overflow-x: clip");
    expect(globalStyles).toContain('html[data-app-skin="autumn"] .app-shell');
    expect(globalStyles).toContain("width: 100%;");
    expect(globalStyles).toContain("max-width: 100%;");
    expect(globalStyles).toContain("max-width: calc(100vw - max(1rem, env(safe-area-inset-left))");
  });

  it("소속정 배지를 누르면 지도 자동 열기 없이 해당 활터 조회를 실행한다", () => {
    const selectionStart = homeSource.indexOf("const selectActiveClub =");
    const selectionEnd = homeSource.indexOf("  };", selectionStart);
    const selectionHandler = homeSource.slice(selectionStart, selectionEnd);

    expect(homeSource).toContain("selectActiveClub");
    expect(homeSource).toContain("setSelectedClubId(club.id)");
    expect(homeSource).toContain('getElementById("section-location")');
    expect(selectionHandler).not.toContain("window.open(");
    expect(homeSource).toContain("활터 조회`}");
  });

  it("현황 통계와 전체 활터 현재원은 10분 간격으로 갱신한다", () => {
    expect(homeSource).toContain("const STATS_REFRESH_INTERVAL_MS = 600_000");
    expect(homeSource).toContain("setInterval(fetchStats, STATS_REFRESH_INTERVAL_MS)");
    expect(homeSource).toContain("현황판 조회 (10분마다)");
  });

  it("현황판 연결이 복구되어도 성공 토스트를 표시하지 않는다", () => {
    expect(homeSource).not.toContain("현황판 연결이 복구되었습니다");
    expect(homeSource).not.toContain("statsHadError");
  });

  it("현황판의 마지막 갱신 시각을 간결하게 표시한다", () => {
    expect(homeSource).toContain("statsUpdatedAt");
    expect(homeSource).toContain("setStatsUpdatedAt(new Date().toISOString())");
    expect(homeSource).toContain("`갱신 ${formatTime(statsUpdatedAt)}`");
    expect(homeSource).not.toContain("실시간 5분 기준 · 누적 전체");
  });

  it("현황판 헤더에서 수동 새로고침을 실행할 수 있다", () => {
    expect(homeSource).toContain('aria-label="왔소 현황 새로고침"');
    expect(homeSource).toContain("<RefreshCw");
    expect(homeSource).toContain("onClick={() => handleRetryStats()}");
    const headerStart = homeSource.indexOf('<div id="section-status"');
    const contentStart = homeSource.indexOf('maxHeight: statusOpen ? 2000', headerStart);
    const refreshButton = homeSource.indexOf('aria-label="왔소 현황 새로고침"');
    expect(refreshButton).toBeGreaterThan(contentStart);
    expect(homeSource).toContain('className="flex h-14 w-full items-center justify-between px-4 transition-all active:scale-[0.99]"');
  });

  it("GPS 위치 변화만으로 현황 새로고침이 반복 시작되지 않는다", () => {
    const fetchStatsStart = homeSource.indexOf("const fetchStats = useCallback");
    const fetchStatsEnd = homeSource.indexOf("// 수동 재시도", fetchStatsStart);
    const fetchStatsSource = homeSource.slice(fetchStatsStart, fetchStatsEnd);
    expect(fetchStatsSource).toContain("}, [selectedClub, radius, clubs]);");
    expect(fetchStatsSource).not.toContain("[selectedClub, radius, clubs, myLat]");
  });

  it("페이지가 숨겨지면 반복 갱신을 멈추고 다시 보일 때 재개한다", () => {
    expect(homeSource).toContain("usePageVisibility");
    expect(homeSource).toContain("const isPageVisible = usePageVisibility()");
    expect(homeSource).toContain("if (!isPageVisible) return;");
    expect(homeSource).toContain("[loadSettings, isPageVisible]");
    expect(homeSource).toContain("[sessionId, selectedClub, isPageVisible]");
    expect(homeSource).toContain("[fetchStats, isPageVisible]");
  });

  it("관리자가 새 공지를 저장하면 이전 공지가 이력으로 보존된다", () => {
    expect(homeSource).toContain("NOTICE_HISTORY_KEY");
    expect(homeSource).toContain("지난 공지 이력");
    expect(homeSource).toContain("noticeHistory");
    expect(homeSource).toContain("updatedHistory");
    expect(homeSource).toContain("이력 전체 삭제");
  });

  it("관리자 공지 입력란이 비어 있으면 기존 공지를 유지한다", () => {
    expect(homeSource).toContain("resolveNoticeSaveValues(notice, noticeExpiry, displayNotice, displayNoticeExpiry)");
    expect(homeSource).toContain("setNotice(displayNotice)");
    expect(homeSource).toContain("비우면 기존 공지 유지");
    expect(homeSource).toContain("기존 공지 유지");
  });

  it("관리자 활터 CSV에 메모를 함께 저장하고 기존 3열 파일도 불러온다", () => {
    expect(homeSource).toContain("name,latitude,longitude,comment");
    expect(homeSource).toContain("escapeCsvField");
    expect(homeSource).toContain("parseCsvLine");
    expect(homeSource).toContain("comment: cols[3] ?? \"\"");
    expect(homeSource).toContain("기존 3열 CSV도 지원");
  });

  it("관리자 활터 전체 삭제는 확인 절차와 진행 상태를 제공한다", () => {
    expect(homeSource).toContain("deleteAllClubs");
    expect(homeSource).toContain("등록된 활터 ${clubs.length}개를 모두 삭제하시겠습니까?");
    expect(homeSource).toContain('.from("clubs").delete().not("id", "is", null)');
    expect(homeSource).toContain("활터 전체 삭제");
    expect(homeSource).toContain("전체 삭제 중...");
  });
});
