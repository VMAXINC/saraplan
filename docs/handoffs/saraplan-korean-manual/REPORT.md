# Saraplan 한국어 사용 설명서

- 기준은 `main`의 `50796ead48e41ce7332887df2248c60c2fac5bf0`이다. 같은 커밋을 가리키던 두 매뉴얼 브랜치의 초안을 가져와 Saraplan 이름과 현재 한국어 메뉴에 맞춰 한 문서로 정리했다.
- README에 사용 설명서 링크와 브라우저에서 여는 방법을 넣었다. 레시피 목록·상세, 탐색, 질문, 식단 캡처를 교체하고 장보기 목록 캡처를 추가했다.
- Chrome DevTools에서 최신 앱 빌드에 로컬 예제 응답을 연결해 414×880 화면을 캡처했다. 화면 속 레시피와 접시 그림은 예제다. 운영 데이터와 외부 AI 호출은 사용하지 않았다.
- `bun install --frozen-lockfile`, `bun run build` 및 `bun test`가 통과했다(26개 파일, 301개 테스트). Chrome의 414px·1280px 화면에서 9개 장, 내부 링크 11개, JPEG 6장 표시 및 가로 넘침 여부를 확인했다. `git diff --check`를 통과했다.
- GitHub 독립 문서 리뷰를 요청한다. PR 검사는 `checks-only`로 실행한다.
