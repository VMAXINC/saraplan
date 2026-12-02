# Cloud Translation 전용 키 분리

## 변경
- 운영의 기존 Gemini 키가 Cloud Translation Basic에서 헤더와 쿼리 방식 모두 `401 CREDENTIALS_MISSING`을 반환했다.
- 번역 API에 `GOOGLE_TRANSLATE_API_KEY`라는 별도 Cloudflare Pages 비밀 변수를 사용하도록 변경했다. 공식 권장 방식인 `x-goog-api-key` 헤더로만 Google에 전달하고 응답 헤더·URL에 키가 노출되지 않는 테스트를 추가했다.
- 기존 Gemini 키는 Gemini 기능용으로 유지한다.

## 확인
- `bun test --silent`: 275개 통과, 실패 0개.
- `bun run build`: 성공.
- `node_modules/.bin/tsc.exe --noEmit`: 성공.
- `git diff --check`: 문제 없음.
- 저장소에 lint 스크립트는 없다.

## 남은 작업과 위험
- Google Cloud 프로젝트에서 Cloud Translation API와 결제가 활성화되어야 한다. 해당 API에 사용할 수 있는 표준 API 키를 생성하고 Cloudflare Pages 운영 비밀 변수 `GOOGLE_TRANSLATE_API_KEY`에 설정해야 한다. 키는 채팅이나 저장소에 넣지 않는다.
- 비밀 변수가 설정된 뒤 한국어·일본어 카드와 상세 번역을 운영 화면에서 재검증해야 한다.
- 기존 KV 월간 문자 카운터는 동시 요청 시 원자적이지 않다.
