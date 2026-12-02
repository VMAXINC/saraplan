# 탐색 번역 Gemini 3.5 Flash-Lite 전환

## 변경
- 신규 프로젝트에서 404가 발생한 Gemini 2.5 Flash-Lite 대신 번역 전용 호출에 Gemini 3.5 Flash-Lite를 사용한다.
- 기존 90일 KV 캐시와 월별 예산 카운터를 유지한다. 표준 요금의 입력 $0.30/100만 토큰, 출력 $2.50/100만 토큰과 요청/출력 크기 상한을 고려해 신규 호출을 월 120회로 제한한다.

## 확인
- `bun test --silent`: 273개 통과, 실패 0개.
- `bun run build`: 성공.
- `node_modules/.bin/tsc.exe --noEmit`: 성공.
- `git diff --check`: 문제 없음.
- Google 공식 문서: https://ai.google.dev/gemini-api/docs/deprecations 및 https://ai.google.dev/gemini-api/docs/pricing

## 남은 작업과 위험
- 운영 배포 후 실제 카드와 상세 번역을 확인해야 한다.
- KV 카운터는 원자적이지 않아 동시 요청 경합 시 월 요청 제한을 초과할 수 있다.
- 저장소에 lint 명령은 없다.
