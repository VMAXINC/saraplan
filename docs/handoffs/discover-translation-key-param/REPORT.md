# Cloud Translation API 인증 수정

## 변경
- 운영에서 헤더 방식이 `401 CREDENTIALS_MISSING`을 반환하는 것을 확인했다.
- Google Cloud Translation Basic 공식 REST 예시대로 API 키를 `key` 쿼리 매개변수로 전달한다. 키는 발급자인 Google API에만 전송하며 로그에 출력하지 않는다.

## 확인
- `bun test --silent`: 275개 통과, 실패 0개.
- `bun run build`: 성공.
- `node_modules/.bin/tsc.exe --noEmit`: 성공.
- `git diff --check`: 문제 없음.
- 저장소에 lint 스크립트는 없다.

## 남은 작업과 위험
- 운영에서 키의 Cloud Translation API 사용 권한과 한국어·일본어 번역 결과를 확인해야 한다.
- API 키가 요청 URL에 포함되므로 접근 로그에 URL이 기록되는 환경에서는 로그 접근 제어가 필요하다.
