# Saraplan 자원 지도

2026-12-09 기준입니다. GitHub 저장소와 Actions, Cloudflare Pages 프로젝트 설정, 운영 HTTPS 응답을 읽기 전용으로 확인했습니다.

## 저장소와 호스팅

| 자원 | 위치와 상태 |
| --- | --- |
| GitHub | 공개 `VMAXINC/saraplan`, 저장소 ID `1479166910`, 기본 브랜치 `main`. [저장소](https://github.com/VMAXINC/saraplan) |
| WSL 개발 | `~/workspace/saraplan`, Bun · Vite · React. Pages Functions는 [`functions/`](../../functions)에 있습니다. |
| Cloudflare Pages | 프로젝트 `saraplan`, 프로젝트 ID `428a84fc-f983-437e-912e-b833e36d2572`, 운영 브랜치 `main`, 빌드 산출물 `dist/`. [Wrangler 구성](../../wrangler.toml) |
| 도메인 | 운영 `saraplan.pages.dev`는 HTTPS 200 응답을 확인했습니다. Pages 프로젝트 도메인 목록에는 이 호스트만 있습니다. [운영 앱](https://saraplan.pages.dev/) |
| 데모 | `whisk-demo`는 별도 프로젝트입니다. 데모 배포·데이터 갱신 워크플로 및 전용 PR 프리뷰 워크플로는 비활성입니다. 데모 운영 호스트와 접근 상태는 확인 필요. [데모 Wrangler 구성](../../wrangler-demo.toml) |

[`AGENTS.md`](../../AGENTS.md)의 이전 지침과 [`README.md`](../../README.md)의 릴리스·포크·이슈 링크에는 상위 원본 `rsmedstad/whisk`가 남아 있습니다. 팀의 현재 저장소와 배포 대상은 이 표의 GitHub·Cloudflare Pages 항목을 기준으로 확인합니다.

## 로그인

- 운영 앱의 로그인 화면에서 운영용 공유 암호를 사용합니다. `POST /api/auth`가 암호를 검사하고 발급한 Bearer 세션을 운영 KV에 저장합니다. Preview는 별도의 KV와 별도의 공유 암호를 사용합니다. 봇용 테스트 로그인 경로의 준비 여부는 확인 필요. [인증 구현](../../functions/api/auth.ts)
- 운영 관리는 권한이 있는 Cloudflare 계정으로 Workers & Pages의 `saraplan` 프로젝트에 접속합니다. 배포 이력 및 설정 변경 전후의 바인딩은 해당 프로젝트에서 확인합니다. [Cloudflare 대시보드](https://dash.cloudflare.com/)

## 바인딩과 비밀 이름

| 유형 | 바인딩 이름 | Production | Preview |
| --- | --- | --- | --- |
| KV | `WHISK_KV`, `SARAPLAN_KV` | `saraplan-data` (`7bccbc655fac44cb8e9ae0bd08892b5b`) | `saraplan-preview-kv` (`d92074c963d74daba7d6ae56a21f1fe9`) |
| R2 | `WHISK_R2`, `SARAPLAN_R2` | `saraplan-photos` | `saraplan-photos-preview` |
| Vectorize | `VECTORIZE`, `SARAPLAN_VECTORIZE` | `saraplan-recipes` | `saraplan-recipes-preview` |
| Workers AI | `AI` | Workers AI | Workers AI |

같은 환경의 KV·R2·Vectorize 별칭 쌍은 각각 같은 자원을 가리킵니다. Pages 런타임이 `ASSETS`를 제공합니다. 데모 구성의 `WHISK_KV`와 `WHISK_R2`는 데모 전용입니다.

위 Production 대상은 Wrangler 및 프로젝트 설정과 함께 현재 운영 배포 `510d6b73-82cc-439e-92f5-5450a7a72957`(커밋 `1244866a`)의 배포별 바인딩에서도 확인했습니다. [전환 사전 검증 보고서](../handoffs/saraplan-physical-storage-preflight/REPORT.md)는 이전 운영 배포 `7f454cd2`(커밋 `5f6a18b2`)와 당시 보존 배포의 `whisk-photos`·`whisk-recipes` 사용을 기록합니다. 복구 후보는 커밋별 바인딩을 직접 대조합니다.

| 설정 위치 | 이름과 확인 상태 |
| --- | --- |
| Pages Production | 등록된 비밀 이름은 `APP_SECRET`, `GEMINI_API_KEY`, `GOOGLE_TRANSLATE_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`입니다. AI·번역 키의 운영 유효 상태는 확인 필요. |
| Pages Preview | 등록된 비밀 이름은 `APP_SECRET`입니다. |
| 앱에서 참조하는 선택 비밀 | `ANTHROPIC_API_KEY`, `APIFY_API_TOKEN`, `CEREBRAS_API_KEY`, `CF_BR_TOKEN`, `WHISK_MCP_TOKEN`, `XAI_API_KEY`입니다. 해당 이름은 조회한 Pages 프로젝트의 Production·Preview 비밀 목록에 없습니다. |
| GitHub Actions | 저장소 비밀 목록에서 `APP_SECRET`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`을 확인했습니다. 배포 워크플로가 참조하는 `PREVIEW_APP_SECRET`의 실제 제공 범위는 확인 필요. |
| 비밀이 아닌 환경 설정 | Wrangler의 `ENVIRONMENT`는 `production` 또는 `preview`입니다. GitHub Actions의 `APP_URL`은 Discover 피드가 사용하는 운영 URL입니다. |

## 배포

- `main`에 푸시되면 GitHub Actions가 Bun으로 빌드하고 Wrangler의 Pages Direct Upload로 `saraplan`에 배포합니다. Pages에 GitHub 저장소 연결이 남아 있으며 프로젝트의 Git 연동 자동 배포는 꺼져 있습니다. 확인 시 운영 배포 커밋은 `1244866a`였습니다. [배포 워크플로](../../.github/workflows/deploy.yml), [Actions 실행](https://github.com/VMAXINC/saraplan/actions/runs/48304138348)
- 일반 PR은 Bun 테스트·빌드를 실행하고 Preview를 배포합니다. PR 본문에 `<!-- checks-only -->`가 있으면 테스트·빌드만 실행합니다. 프리뷰 작업을 실행할 때는 격리된 KV·R2·Vectorize 대상과 프리뷰 암호를 사용합니다. [프리뷰 바인딩 설정](../../scripts/isolate-preview-storage.sh)
- `Refresh Discover feed`는 운영 앱의 Discover 피드를 갱신하는 활성 GitHub 워크플로입니다. 스케줄과 수동 실행이 정의돼 있으며, 현재 워크플로의 정기 실행 성공 이력은 확인 필요. [Discover 워크플로](../../.github/workflows/refresh-discover.yml)

## 되돌리기

1. Cloudflare Workers & Pages → `saraplan` → Deployments에서 보존된 직전 정상 Production 배포의 커밋과 바인딩을 확인합니다. 승인 후 해당 배포의 메뉴에서 **Rollback to this deployment**를 선택합니다. 이후 `main`의 다음 배포에도 복구 내용을 유지하려면 원인 커밋을 되돌리는 PR을 준비합니다. [Cloudflare Pages 롤백](https://developers.cloudflare.com/pages/configuration/rollbacks/)
2. Pages 배포 롤백과 KV·R2·Vectorize 데이터 복구는 별도 작업입니다. 현재 운영은 `saraplan-photos`·`saraplan-recipes`에 연결됩니다. 원래 `whisk-photos`·`whisk-recipes`에 연결된 버전으로 복구해야 할 경우, 전환 이후 쓰기 범위를 확인하고 현행 운영 대상에 연결하는 코드 복구 버전을 준비합니다. 배포와 함께 데이터를 이전 대상으로 되돌려야 할 경우에는 전환 당시의 차이와 쓰기 경로를 대조합니다. [저장소 전환 사전 검증](../handoffs/saraplan-physical-storage-preflight/REPORT.md)
3. 복구 후 운영 홈과 기존 세션의 레시피 조회, 사진 로딩, 검색을 확인합니다. 관리 대상인 경우 AI와 Discover 번역도 확인합니다.
