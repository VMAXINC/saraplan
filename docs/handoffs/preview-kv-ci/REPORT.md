# Preview KV CI binding

Tier: light
Repo / branch base: VMAXINC/whisk, from main

## Changed
- Updated the preview isolation script's expected production KV namespace to match the current `wrangler.toml` and the production Pages binding observed in PR #1 CI.
- Kept the fail-closed comparison against the live production binding.

## Tested
- Git Bash `bash -n scripts/isolate-preview-storage.sh`: passed.
- `git diff --check`: passed.
- `bun test`: 260 passed, 0 failed across 21 files.
- `bun run build`: passed, including TypeScript.

## Left / blockers
- PR #1 CI rerun pending. Preview storage provisioning and deployment require Cloudflare API access in CI and cannot be reproduced locally without changing remote resources.

## Follow-up
- Check the new CI run before merging PR #1.
