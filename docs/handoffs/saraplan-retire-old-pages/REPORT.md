# Saraplan Pages deployment handoff

The production Pages project is `saraplan` at `https://saraplan.pages.dev`. PR #24 already routes uploads from GitHub Actions to this project. This change aligns `bun run deploy`, the Wrangler project name, and the Preview storage script and maintenance workflow defaults with that target. Existing storage binding names, IDs, and Preview targets remain in place. [PR #24](https://github.com/VMAXINC/saraplan/pull/24)

## Live verification

Cloudflare accepted the approved deletion of the old `whisk` Pages project. Its project API returned HTTP 404 and its former host returned HTTP 522. Saraplan retained canonical deployment `2c7e61a9-6ef9-4f23-acfc-1cdd225f601f` at `f335e88ea30738710e2a2f4dd0ac363b61afa1c2`. The home page, auth status, and a read-only request using the existing signed-in session returned HTTP 200. The protected route returned HTTP 401 anonymously. Recipe search opened in the existing browser tab. A public photo returned HTTP 200, matched its R2 metadata, and decoded in the browser. The open tab had no recipe-card photo element to check in place. Read-only Cloudflare checks confirmed the shared production KV, R2, and Vectorize targets and the existing Preview KV and R2.

## Checks

- `bun install --frozen-lockfile`
- `bun test` passed 278 tests across 24 files.
- `bun run build` and `bun x tsc --noEmit` passed.
- `bash -n scripts/isolate-preview-storage.sh` and `git diff --check` passed. The repository has no separate lint script.
- The PR uses the checks-only GitHub Actions path.

## Repository settings

The repository owner can update these values under **Settings → Secrets and variables → Actions → Variables**. Existing values override the repository fallback when a workflow uses them. [Actions variables](https://github.com/VMAXINC/saraplan/settings/variables/actions)

| Variable | Set to | Consumer |
|---|---|---|
| `CLOUDFLARE_PROJECT_NAME` | `saraplan` | Dispatch-only Isolate preview storage workflow. Update before any authorized dispatch because the current value is `whisk`. |
| `APP_URL` | `https://saraplan.pages.dev` | Discover refresh workflow. Update the stale origin and leave the workflow disabled. |

The production deploy workflow gets its target directly from `.github/workflows/deploy.yml`. Both settings changes are pending owner action. Preview maintenance remains disabled, and Discover refresh remains disabled.

## Review and merge

Merge awaits separate approval. PR #25 also touches `package.json`, `wrangler.toml`, and `scripts/isolate-preview-storage.sh`. If these PRs are combined or merged in sequence, review those files together to retain the `saraplan` deploy target and the intended storage binding values from PR #25. [PR #25](https://github.com/VMAXINC/saraplan/pull/25)
