# 활터왔소 기상청 초단기실황 · Vercel 설정

## 1. 기상청 API허브에서 키 준비

[기상청 API허브](https://apihub.kma.go.kr/)에 로그인하여 **예특보 → 단기예보 → 동네예보(초단기실황·초단기예보·단기예보) → 4.1 초단기실황조회** 활용신청을 승인받고 API허브 인증키를 준비합니다. 이 앱은 API허브의 `getUltraSrtNcst`를 사용합니다.

인증키는 API허브 화면에서 발급된 **authKey 값만** 입력합니다. 키 앞뒤 공백·따옴표·`authKey=` 문구나 전체 요청 URL을 함께 넣지 마세요.

## 2. Vercel에 환경변수 등록

Vercel 대시보드에서 `hwalter` 프로젝트를 열고 **Settings → Environment Variables → Add Environment Variable**로 이동합니다.

1. Key에 **`KMA_API_KEY`**를 입력합니다. 기존에 **`KMA_SERVICE_KEY`**로 등록했다면 삭제하지 않아도 이 버전에서 호환됩니다.
2. Value에 API허브 authKey만 붙여넣습니다. Secret 유형을 선택할 수 있다면 Secret으로 저장합니다.
3. 실제 서비스는 **Production**, 미리보기에서도 테스트하려면 **Preview**를 함께 선택합니다. 로컬 Vercel 개발용이면 Development도 선택합니다.
4. 저장한 뒤 **Deployments → 최신 배포 → Redeploy**를 실행합니다. 환경변수 변경은 기존 배포에 자동 반영되지 않습니다.

선택 사항으로 **`OPENWEATHERMAP_API_KEY`**를 등록하면 기상청과 Open-Meteo가 모두 실패할 때 사용할 수 있습니다. Open-Meteo는 키 없이 동작합니다. 기존 프런트용 OpenWeatherMap 키를 새로 추가할 필요는 없습니다.

**`VITE_KMA_API_KEY`로 만들지 마세요.** 기상청 키는 서버 함수에서만 읽으며 앱 설정, LocalStorage, 클라이언트 요청 URL과 배포된 JS 파일에 넣지 않습니다. 문의할 때도 키가 포함된 주소나 로그를 공유하지 마세요.

## 3. 소스와 빌드 설정

프로젝트의 최상위 폴더를 Vercel Root Directory로 지정합니다. `client` 폴더만 올리거나 `dist/public`의 정적 파일만 올리면 서버 함수가 배포되지 않습니다. 최상위의 `api`, `server`, `client`, `shared`, `package.json`, `pnpm-lock.yaml`, `vite.config.ts`, `tsconfig.json`, `vercel.json`을 함께 배포해야 합니다. 기존 Supabase·공유 기능의 설정은 그대로 유지합니다.

이 버전의 `vercel.json`은 Framework Preset을 Vite로, Build Command를 `pnpm build`로, Output Directory를 **`dist/public`**로 지정합니다. `api/weather.ts`는 Node 서버 함수로 배포되며 실행시간 상한은 30초입니다. SPA 페이지 경로는 `index.html`로 연결하되 `/api` 경로는 제외합니다. Vercel의 Node.js 버전은 22.x 또는 24.x를 사용하세요.

브라우저는 키 없는 동일 출처 `/api/weather?lat=…&lng=…&_t=…`만 호출합니다. 서버는 위경도를 기상청 격자로 바꾸어 해당 위치 한 곳의 실황을 요청합니다. 초단기실황은 2024년 3월부터 10분 간격으로 발표되므로, 서버는 현재 시각을 10분 단위로 내림한 `baseDate`·`baseTime`을 요청합니다. 실제 데이터 기준시각은 응답의 `baseDate`·`baseTime`이며 앱에는 한국시간으로 표시됩니다.

## 4. 화면에서 확인

배포된 앱에서 **습사 기록 카드**를 열거나 카드 안의 날씨 새로고침을 누릅니다. 성공하면 **`출처 기상청 초단기실황`**이 표시됩니다. 기온·습도·풍속·풍향과 비/눈 및 1시간 관측 강수량을 보여줍니다. 종풍·횡풍은 기존처럼 해당 활터에 과녁 방위각이 있을 때만 표시됩니다.

초단기실황에는 **체감온도·강수확률·하늘상태가 없습니다.** 없는 값을 0이나 맑음으로 만들어 표시하지 않습니다. 기존 예비 API 데이터에는 해당 제공자가 준 체감온도·강수확률이 있을 때 계속 표시합니다. 기상청 값은 격자 구역의 대표 관측값으로, GPS 지점에서 직접 측정한 값과 다를 수 있습니다.

인증키 미설정·미승인, 호출한도 초과, 기상청 지연 또는 해당 격자 결측이면 **기상청 → Open-Meteo → OpenWeatherMap(키 설정 시)** 순서로 전환됩니다. 기상청이 최신 10분 자료를 아직 제공하지 않으면 직전 10분 슬롯을 한 번 확인합니다. 출처가 Open-Meteo라고 나오는 것은 기상청 인증 성공을 뜻하지 않습니다.

모두 실패하면 기존 캐시와 화면을 유지하고 `날씨 업데이트 지연 (이전 정보 표시 중)`을 보여줍니다. 예를 들어 16:49에는 16:40 실황을 요청하고, 해당 10분 자료가 아직 없을 때만 16:30 자료를 한 번 확인합니다. 새로고침했다고 실제 관측시각이 매번 바뀌는 것은 아니며 같은 10분 실황이 계속 나올 수 있습니다.

문제가 있으면 Vercel의 해당 배포에 `api/weather` 함수가 존재하는지, 환경변수 이름과 Production/Preview 선택, 최신 Redeploy 여부, 공공데이터포털 활용승인·키 만료·호출한도를 확인하세요. `/api/weather?lat=37.5665&lng=126.9780`가 JSON을 반환해야 하며 HTML이나 404면 함수/Root Directory/이전 rewrite 설정부터 점검합니다. `source: "kma"`가 기상청 성공 표시입니다. 오류 원문이나 키는 응답에 공개하지 않습니다.

## 5. 로컬 실행

```bash
pnpm install
# 아래 예제로 프로젝트 루트에 .env.local을 직접 만든 뒤 실행합니다.
pnpm dev
```

`.env.local`의 예제 내용입니다. 실제 인증키는 본인 컴퓨터에서만 입력하세요.

```dotenv
KMA_API_KEY=기상청_API허브에서_받은_본인_authKey
# 선택 사항: 예비 API를 사용할 때만 입력
OPENWEATHERMAP_API_KEY=
```

환경변수를 바꾸면 개발 서버를 재시작합니다. `pnpm dev`와 `pnpm preview`도 공통 서버 모듈을 사용합니다. Express 운영 서버(`pnpm build && pnpm start`)는 운영 환경변수로 키를 전달해야 합니다. `.env.local`을 자동으로 읽는 것은 Vite 개발·미리보기 모드이며, Express는 배포 환경의 `process.env` 값을 사용합니다.

## 검증 범위

모의 기상청 응답을 이용해 좌표·시각 변환, 실황 파싱, 오류와 예비 API 전환, HTTP 입력 검증 및 화면 표시를 테스트합니다. 실제 인증키는 제공되지 않았으므로 실제 키의 승인·인증 성공과 사용자 Vercel 계정의 환경변수 등록·재배포는 별도로 확인해야 합니다. 이 안내는 해당 계정의 설정을 대신 완료했다는 의미가 아닙니다.

## 공식 참고자료

- [기상청 API허브 초단기실황 공식 명세](https://apihub.kma.go.kr/specs/09-forecast-warning/01-short-term-forecast/04-village-forecast-query/01-very-short-nowcast.yml)
- [기상청 API허브 호출·인증 안내](https://apihub.kma.go.kr/llms.txt)
- [Vercel Node.js 함수](https://vercel.com/docs/functions/runtimes/node-js)
- [Vercel Vite 배포](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel 환경변수](https://vercel.com/docs/environment-variables)
- [Vercel 프로젝트 설정](https://vercel.com/docs/project-configuration/vercel-json)
