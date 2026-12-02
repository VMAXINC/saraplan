# 탐색 레시피 Google Cloud 번역

## 변경
- Gemini의 지역 제한, Groq의 모델 접근 거절, OpenAI의 인증 오류를 확인해 Google Cloud Translation Basic v2로 번역 경로를 변경했다.
- 기존 Google 키를 `x-goog-api-key` 헤더로 전송한다. 카드의 제목·설명과 상세의 재료·조리법·태그를 번역한다.
- 월 25만 입력 문자로 호출을 제한한다. 정가 100만 자당 $20을 기준으로 월 $5 이내이며, 응답 구조와 숫자도 검증한다.

## 확인
- `bun test --silent`: 275개 통과, 실패 0개.
- `bun run build`: 성공.
- `node_modules/.bin/tsc.exe --noEmit`: 성공.
- `git diff --check`: 문제 없음.
- 저장소에 lint 스크립트는 없다.

## 남은 작업과 위험
- 기존 Google 키가 Cloud Translation API를 허용하는지 운영에서 확인해야 한다. API가 꺼져 있거나 키가 제한됐다면 설정 변경이 필요하다.
- KV 월간 문자 카운터는 동시 요청 시 원자적이지 않다. 트래픽이 늘면 원자적 카운터로 바꿔야 한다.
