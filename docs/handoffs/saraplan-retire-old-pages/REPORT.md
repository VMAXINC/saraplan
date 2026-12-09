# Saraplan Pages deployment handoff

The production Pages project is `saraplan` at `https://saraplan.pages.dev`. PR #24 already routes uploads from GitHub Actions to this project. This change aligns `bun run deploy`, the Wrangler project name, and the Preview storage script and maintenance workflow with that target. The demo helper reads Saraplan for its production comparison and still deploys only to `whisk-demo` Preview. Existing storage binding names, IDs, and Preview targets remain in place. [PR #24](https://github.com/VMAXINC/saraplan/pull/24)

## Live verification

Cloudflare accepted the approved deletion of the old `whisk` Pages project. Its project API returned HTTP 404 and its former host returned HTTP 522. Saraplan retained canonical deployment `2c7e61a9-6ef9-4f23-acfc-1cdd225f601f` at `f335e88ea30738710e2a2f4dd0ac363b61afa1c2`. The home page, auth status, and a read-only request using the existing signed-in session returned HTTP 200. The protected route returned HTTP 401 anonymously. Recipe search opened in the existing browser tab. A public photo returned HTTP 200, matched its R2 metadata, and decoded in the browser. The open tab had no recipe-card photo element to check in place. Read-only Cloudflare checks confirmed the shared production KV, R2, and Vectorize targets and the existing Preview KV and R2.

On December 9, 2026 at 11:37 UTC, read-only Cloudflare requests showed that both the current canonical Production deployment and the Production project settings bind `WHISK_KV` to `7bccbc655fac44cb8e9ae0bd08892b5b`. The namespace metadata returned that same ID under the title `saraplan-data`. The demo helper uses this ID to guard against accidental use of production KV.

## Checks

- `bun install --frozen-lockfile`
- `bun test` passed 278 tests across 24 files.
- `bun run build` and `bun x tsc --noEmit` passed.
- `bash -n` on both changed deployment scripts and `git diff --check` passed. The repository has no separate lint script.
- Offline demo checks verified that the guard rejects the production KV ID under either demo environment and accepts isolated bindings.
- `git check-attr text eol` confirmed LF for both tracked shell scripts. Their Git blobs contained zero carriage returns before and after the change.
- Ran the workflow Bash blocks locally with mocked HTTP responses. All 22 cases passed, including rejection of the old Discover origin and invalid, production, and non-isolated Preview deployments before invoking maintenance.
- The PR uses the checks-only GitHub Actions path.

## Disabled workflows

**Isolate preview storage** always targets `saraplan`. It no longer reads `CLOUDFLARE_PROJECT_NAME`, whose stored value is still `whisk`. An authorized manual dispatch requires the full ID of a successful Saraplan Preview deployment. The workflow reads the URL and binding metadata from Cloudflare before running `PHASE=all`. The deployment must use the project's configured Preview KV and R2, distinct from the production KV and R2. This maintenance workflow does not deploy a Preview build. The existing PR workflow still provisions, deploys, and verifies previews through its separate phases.

**Refresh Discover feed** remains disabled. If the owner approves enabling it later, set `APP_URL` to `https://saraplan.pages.dev` under **Settings → Secrets and variables → Actions → Variables** and confirm the `APP_SECRET` secret is configured. The workflow checks both conditions before making an authentication request. [Actions variables](https://github.com/VMAXINC/saraplan/settings/variables/actions)

## Review and merge

Merge awaits separate approval. The planned order is PR #26 followed by aligning PR #25 with the resulting base. An isolated three-way combination checks that `package.json`, `wrangler.toml`, and `scripts/isolate-preview-storage.sh` retain the `saraplan` deploy defaults and the production and Preview storage changes from PR #25. [PR #25](https://github.com/VMAXINC/saraplan/pull/25)
