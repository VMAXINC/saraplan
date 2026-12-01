# Preview KV CI binding

Tier: standard
Repo / branch base: VMAXINC/whisk, from main

## Changed
- Updated the script's expected production KV ID to the current `wrangler.toml` and live Pages binding.
- Created `whisk-preview-kv` and `whisk-photos-preview` in the same Cloudflare account with explicit user approval, then changed only Pages preview KV/R2 bindings to these resources.
- The script now reuses verified preview bindings and fails before deployment if isolated KV/R2 is unavailable. It no longer reports success while preview shares production storage.
- The workflow supplies Wrangler's actual deployment URL for preview authentication verification. The verification retries only Cloudflare's temporary `Deployment Not Found` response immediately after deploy. Preview APP_SECRET is now set before deployment so the deployed function receives the same password used for the auth check.

## Tested
- Git Bash `bash -n scripts/isolate-preview-storage.sh`: passed.
- `git diff --check`: passed.
- `bun test`: 260 passed, 0 failed across 21 files.
- `bun run build`: passed, including TypeScript.
- Cloudflare Pages project response: production KV/R2 stayed at the original bindings; preview KV/R2 point to distinct new resources; preview AI and Vectorize bindings remained.
- Initial PR #1 rerun passed after updating the stale production KV ID, but logs showed preview still shared production storage because the CI token could not create KV. The next run confirmed distinct preview bindings and unchanged production bindings; the immediate HTTP auth probe saw Cloudflare's temporary `Deployment Not Found` page. The bounded retry then reached auth GET, but the POST used a secret set after deployment and failed; the ordering fix is awaiting a new CI run.

## Left / blockers
- Confirm PR #1's new CI run performs isolated preview deployment and authentication verification before merge.

## Follow-up
- Keep the preview resource bindings distinct when changing Cloudflare accounts or project configuration.
