# 탐색 번역 공급자 오류 분류

## 변경
- Gemini API 실패의 HTTP 상태 및 안전한 오류 분류 코드만 반환한다. 원문 오류 메시지와 비밀값은 숨긴다.

## 확인
- `bun test --silent`: 273개 통과, 실패 0개.
- `bun run build`: TypeScript 검사와 Vite 빌드 성공.
- `git diff --check`: 문제 없음.

## 남은 작업과 위험
- 운영 400의 실제 분류 코드를 배포 후 확인하고 설정 또는 요청 문제를 해결해야 한다.
- 독립 `npx tsc --noEmit`은 로컬 npm 경로 접근 제한으로 실행되지 않았고 빌드의 TypeScript 검사는 통과했다.
- 저장소에 lint 명령은 없다.
