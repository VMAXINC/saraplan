# 탐색 번역 운영 오류 진단

## 변경
- 번역 공급자가 오류를 반환하면 HTTP 상태 코드만 API 응답에 담아 원인을 구분한다. 공급자 본문과 비밀값은 응답에 포함하지 않는다.

## 확인
- `bun test --silent`: 272개 통과, 실패 0개.
- `bun run build`: TypeScript 검사와 Vite 빌드 성공.
- `git diff --check`: 문제 없음.

## 남은 작업과 위험
- 운영 502의 실제 공급자 상태는 배포 후 확인해야 한다.
- `npx tsc --noEmit`은 로컬 npm 경로 접근 제한으로 실행되지 않았다. 같은 TypeScript 검사는 빌드에서 통과했다.
- 저장소에 lint 명령은 없다.
