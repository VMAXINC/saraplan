# 탐색 번역 사전조건 오류 진단

## 변경
- Gemini 공급자가 실패했을 때 원문 메시지 대신 고정된 범주 코드만 반환한다. 결제, 지역, 모델 접근 문제를 구분한다.

## 확인
- `bun test --silent`: 274개 통과, 실패 0개.
- `bun run build`: 성공.
- `node_modules/.bin/tsc.exe --noEmit`: 성공.
- `git diff --check`: 문제 없음.

## 남은 작업과 위험
- 운영 `FAILED_PRECONDITION`의 실제 범주를 배포 후 확인해야 한다.
- 저장소에 lint 명령은 없다.
