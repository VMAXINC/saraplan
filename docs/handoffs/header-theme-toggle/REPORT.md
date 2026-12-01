# Recipe header theme toggle

Tier: light
Repo / branch base: VMAXINC/whisk, from main

## Changed
- Added a sun/moon button immediately to the right of Add recipe in the recipe list header.
- Reused the app's resolved theme and existing persisted theme setter, including system-theme users.
- Added an accessible action label and keyboard focus outline.

## Tested
- `bun test`: 260 passed, 0 failed across 21 files.
- `bun run build`: passed (TypeScript and Vite).
- `git diff --check`: passed.
- Live browser on `https://whisk-9dl.pages.dev/`: button appeared in the requested position; dark to light switching worked and remained after reload; switched back to dark.
- `HEAD` request to the deployment URL and the production alias returned HTTP 200.

## Deployment
- `bun run deploy` succeeded, returning `https://247073e4.whisk-9dl.pages.dev`.

## Left / blockers
- GitHub push completed and PR opened: https://github.com/VMAXINC/whisk/pull/1. PR CI failed in preview storage provisioning because `scripts/isolate-preview-storage.sh` expects an outdated production KV binding; the actual binding matches `wrangler.toml`. Merge is pending a separate CI configuration fix. Direct Cloudflare Pages deployment and live browser verification succeeded.
- Repository documentation names `whisk-15t.pages.dev` as production, while the existing user browser tab and current Wrangler deployment use `whisk-9dl.pages.dev`; the documented URL should be reviewed separately.
- Separate `npx tsc --noEmit` was blocked by local npx path permissions; build's `tsc` step passed.

## Follow-up
- Update the production URL in AGENTS.md if `whisk-9dl.pages.dev` is the canonical deployment.
