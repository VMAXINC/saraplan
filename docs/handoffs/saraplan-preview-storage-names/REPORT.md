# Saraplan Preview 저장소 이름 정리

## 바뀐 것
- `wrangler.toml` `[env.preview]`: `WHISK_R2`, `SARAPLAN_R2` 두 별칭 모두 `whisk-photos-preview`에서 `saraplan-photos-preview`로 바꿨다. Preview KV는 ID(`d92074c963d74daba7d6ae56a21f1fe9`)가 그대로라 설정 값은 바뀌지 않았다(제목만 Cloudflare에서 `saraplan-preview-kv`로 변경됨).
- `scripts/isolate-preview-storage.sh`: 기본값 `PREVIEW_KV_TITLE`을 `saraplan-preview-kv`로, `PREVIEW_R2_NAME`을 `saraplan-photos-preview`로 바꿨다.
- `tests/pages-preview-storage.test.ts`: 저장소의 실제 `wrangler.toml`과 격리 스크립트 기본값이 새 이름을 쓰고, 운영 KV/R2는 그대로인지 확인하는 테스트 2개를 추가했다.
- 운영 바인딩(`saraplan-data` KV `7bccbc655fac44cb8e9ae0bd08892b5b`, R2 `saraplan-photos`, Vectorize `saraplan-recipes`)과 바인딩 변수명은 건드리지 않았다.

## 검사
- `bun test`: 301 통과, 0 실패
- `bunx tsc --noEmit`: 통과
- `bun run build`: 통과

## 남은 것
- `.github/workflows/deploy.yml`, `scripts/check-pages-storage.py`에는 미리보기 저장소 이름이 직접 적혀 있지 않아 바꿀 곳이 없었다.
- 배포 전 단계(`preview-base`)는 Pages 프로젝트의 현재 Preview R2 설정이 `wrangler.toml`과 같은지 확인한다. Pages Preview R2 바인딩이 아직 `whisk-photos-preview`이면 이 단계가 실패하므로, Pages 설정을 `saraplan-photos-preview`로 바꾼 뒤 워크플로를 다시 돌려야 한다.
- 폴백 경로에서만 쓰는 임시 Worker 이름 `whisk-preview-provisioner`는 새 Cloudflare 리소스를 만들지 않도록 그대로 두었다.
- 지난 보고서(`docs/handoffs/preview-kv-ci`, `docs/handoffs/saraplan-storage-migration`)의 옛 이름은 기록이라 고치지 않았다.
- Git 연동 자동 배포 비활성화 확인
