# Cloud Translation Basic v2 전용 키 인증 복구

## 변경
- 전용 `GOOGLE_TRANSLATE_API_KEY`를 Basic v2 REST API의 `key` 매개변수로 전달한다. 기존 `x-goog-api-key` 헤더 방식은 운영에서 401 CREDENTIALS_MISSING을 반환했다.
- 새 Cloud Translation API 전용 키가 생성된 뒤 운영 배포를 다시 실행했지만 헤더 방식은 여전히 실패했다. 번역 비용 월 25만 문자 제한과 결과 검증은 그대로 유지한다.

## 확인
- `bun test --silent`: 275개 통과, 실패 0개.
- `bun run build`: 성공.
- `.\node_modules\.bin\tsc.exe --noEmit`: 성공.
- `git diff --check`: 문제 없음.
- 저장소에 lint 스크립트는 없다.

## 남은 작업과 위험
- 병합·배포 후 운영에서 한국어·일본어 카드와 상세 재료·조리법을 확인한다.
- API 키가 Google 요청 URL에 포함되므로 요청 URL을 기록하는 외부 로그의 접근을 제한해야 한다. 키는 Google 도메인에만 전달하고 앱 응답에는 포함하지 않는다.
- KV 월간 문자 카운터는 동시 요청 시 원자적이지 않다.
