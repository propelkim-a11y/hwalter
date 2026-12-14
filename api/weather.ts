// Vercel Node.js Function. API 키는 공통 서버 모듈에서만 읽는다.
export { handleWeatherRequest as default } from "../server/weatherHttp.js";
