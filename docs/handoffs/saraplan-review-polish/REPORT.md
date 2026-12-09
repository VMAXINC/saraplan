# Saraplan 한국어 조사와 PR 검사

- `VMAXINC/whisk`의 `origin/main`과 GitHub의 `main`이 모두 PR #22 병합 커밋 `e156a85ad8e2aef2e3f2445f094050045e4b9c30`을 가리키는 것을 확인하고, 같은 커밋에 있는 전용 브랜치에서 작업했다.
- 한국어 메시지 13곳에서 `Saraplan을`, `Saraplan으로`, `Saraplan은`으로 조사를 고쳤다. 번역 키와 일본어 메시지는 그대로 유지했다.
- `main` 대상 PR 모두에서 Bun 검사와 빌드를 실행한다. PR 본문에 `<!-- checks-only -->`를 넣으면 검사만 실행한다. 그 외 PR의 격리된 Cloudflare 프리뷰, Kitchn 전용 데모 경로, `main` 배포와 수동 실행 조건은 유지했다.
- 이번 PR에는 본문 표시와 `[CF-Pages-Skip]` 커밋 접두사를 함께 적용했다. 전자는 Actions의 프리뷰 배포 작업을 건너뛰고, 후자는 [Cloudflare Pages Git 연동](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/#skipping-a-build-via-a-commit-message)의 자동 빌드를 건너뛴다.

## 검증

- Bun 1.4.5에서 `bun install --frozen-lockfile`, `bun test`(24개 파일, 278개 통과, 0개 실패), `bun run build`, `bun x --no-install tsc --noEmit`을 통과했다.
- `actionlint` 1.7.12로 `deploy.yml`을 검사했다. PyYAML로 전체 워크플로를 읽어 `main` push, 수동 실행, 일반 PR, Kitchn PR, 검사 전용 PR의 다섯 경로와 기존 배포 단계가 유지되는지 검증했다. 프리뷰 스크립트는 `bash -n` 검사를 통과했다.
- 전체 메시지 파일을 기준 커밋과 비교해 의도한 조사 13건만 바뀌었음을 확인했다. `git diff --check`를 통과했다. 저장소에는 별도의 앱 린트 명령이 없다.

## 남은 일

- 원격 검사 결과는 PR의 Checks에 기록된다. 병합과 운영 배포는 별도 승인을 기다린다.
