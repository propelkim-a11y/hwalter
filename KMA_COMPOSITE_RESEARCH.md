# KMA 동네예보 3종 조합 구현 근거

공식 API허브 명세를 기준으로 구현한다.

- 초단기실황: https://apihub.kma.go.kr/specs/09-forecast-warning/01-short-term-forecast/04-village-forecast-query/01-very-short-nowcast.yml
  - endpoint: `/api/typ02/openApi/VilageFcstInfoService_2.0/getUltraSrtNcst`
  - `authKey`, `base_date`, `base_time` 10분 단위, `nx`, `ny`, `dataType=JSON`
  - 관측 카테고리: T1H, REH, RN1, PTY, VEC, WSD
- 초단기예보: https://apihub.kma.go.kr/specs/09-forecast-warning/01-short-term-forecast/04-village-forecast-query/02-very-short-forecast.yml
  - endpoint: `/api/typ02/openApi/VilageFcstInfoService_2.0/getUltraSrtFcst`
  - 발표 기준시각은 30분 단위 `base_time`, 예보 대상은 `fcstDate`, `fcstTime`, 값은 `fcstValue`
  - 예보 카테고리: T1H, SKY, PTY, RN1, WSD, VEC 등
- 단기예보: https://apihub.kma.go.kr/specs/09-forecast-warning/01-short-term-forecast/04-village-forecast-query/03-short-term-forecast.yml
  - endpoint: `/api/typ02/openApi/VilageFcstInfoService_2.0/getVilageFcst`
  - 발표시각: 02, 05, 08, 11, 14, 17, 20, 23시
  - 예보 카테고리: TMP, TMN, TMX, POP, SKY, PTY, PCP, SNO, WSD, VEC 등

병합 규칙: 단기예보를 넓은 시간대 기본값으로 채우고, 초단기예보가 제공하는 가까운 시간대는 초단기예보 값으로 덮어쓰며, 현재 슬롯은 초단기실황 관측값을 최우선으로 덮어쓴다. 각 API 실패 시 가능한 자료만 유지하고, 현재 실황 자체가 실패하면 기존 KMA→Open-Meteo→OpenWeatherMap 폴백으로 전환한다. 인증키·전체 요청 URL·비밀값은 로그와 응답에 노출하지 않는다.
