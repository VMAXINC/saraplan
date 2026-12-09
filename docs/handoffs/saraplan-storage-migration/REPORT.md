# Saraplan storage and binding migration

## Compatibility release

The active `saraplan.pages.dev` production deployment and `VMAXINC/saraplan` `origin/main` both reported `f335e88ea30738710e2a2f4dd0ac363b61afa1c2` (PR #24). The separate organizational `whisk-9dl.pages.dev` project reported `5b698607b07235533e4ce180cf863894c98bd699` in Production and has automatic production deployment disabled. Saraplan's Cloudflare account and Git source matched the organization and fork. Saraplan's native Git integration permits Production and Preview builds. The GitHub Actions workflow also uploads to `saraplan` and uses a Preview isolation script for PR deploys. Production was deployed using the Wrangler file. These observations came from read-only Pages API requests. [Pages Wrangler configuration](https://developers.cloudflare.com/pages/functions/wrangler-configuration/)

The Pages handler wrapper selects the Saraplan binding where supplied. It passes existing handlers their usual environment names and covers auth middleware, authenticated and public API routes, photo serving and MCP. The PR's Production alias pairs use the same existing shared targets, so app writes, deletes, and code rollback keep using the same storage. Preview KV and R2 use their existing Preview targets, which differ from Production. Current Preview points at the Production Vectorize index. The proposed Preview configuration gives both names the new Preview-only index. That way its new deployments cannot query or mutate Production vectors. Previously deployed preview URLs can retain deployment-time bindings and must be accounted for during cutover. The direct deploy command targets Saraplan, and the PR runner checks the checked-in Preview configuration against the expected isolated destinations.

| Runtime binding | Alias | Production target in this PR | Preview target in this PR |
| --- | --- | --- | --- |
| `WHISK_KV` | `SARAPLAN_KV` | Existing namespace, now titled `saraplan-data` | Existing `whisk-preview-kv` namespace |
| `WHISK_R2` | `SARAPLAN_R2` | Existing `whisk-photos` bucket | Existing `whisk-photos-preview` bucket |
| `VECTORIZE` | `SARAPLAN_VECTORIZE` | Existing `whisk-recipes` index | New `saraplan-recipes-preview` index |
| `AI` | `SARAPLAN_AI` | `AI` | `AI` |

Pages supports one Workers AI binding per project. Runtime accepts either name for a separately coordinated rename. Pages supplies `ASSETS` and its `CF_PAGES` build variables. The GitHub Actions secret names `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` are credentials wired into Wrangler, and the `PREVIEW_APP_SECRET` script input is a CI-only name, currently absent from the repository secret inventory. `ENVIRONMENT` is a deploy marker and the app does not consume it as a setting. [Workers AI binding limit](https://developers.cloudflare.com/pages/functions/wrangler-configuration/#workers-ai) · [Pages build variables](https://developers.cloudflare.com/pages/configuration/build-configuration/#environment-variables)

## Secret names

Pages exposes secret names and types through the API. This task had no approved private source for their original values. Enter each available value for its own environment in the Saraplan Pages console. Previous handoff evidence identified Production provider placeholders at the time. Recheck the approved source values before registering any aliases.

| Environment | Existing name | New name |
| --- | --- | --- |
| Production and Preview, with their respective values | `APP_SECRET` | `SARAPLAN_APP_SECRET` |
| Production | `GEMINI_API_KEY` | `SARAPLAN_GEMINI_API_KEY` |
| Production | `GOOGLE_TRANSLATE_API_KEY` | `SARAPLAN_GOOGLE_TRANSLATE_API_KEY` |
| Production | `GROQ_API_KEY` | `SARAPLAN_GROQ_API_KEY` |
| Production | `OPENAI_API_KEY` | `SARAPLAN_OPENAI_API_KEY` |

The four Production provider keys in the table are absent from Preview. Both environments lack `WHISK_MCP_TOKEN`, `ANTHROPIC_API_KEY`, `XAI_API_KEY`, `CEREBRAS_API_KEY`, `CF_ACCOUNT_ID`, `CF_BR_TOKEN`, `APIFY_API_TOKEN`, `UNSPLASH_ACCESS_KEY`, `DEMO_MODE` and `OWNER_PASSWORD`. The runtime supports `SARAPLAN_MCP_TOKEN` and a `SARAPLAN_` prefix for the other listed app settings only if those settings are configured in the future. MCP remains locked without its dedicated token. [Cloudflare Pages secrets](https://developers.cloudflare.com/pages/functions/bindings/#secrets)

## Staged resources and verification

- Workers KV's rename API changes the title while retaining the ID and data. Account listings established that `saraplan-data` was available and verified the shared namespace after the approved title change. Both Pages projects still resolved to the identical Production namespace ID. The inverse title change to `whisk-data` also retains the ID. [KV rename API](https://developers.cloudflare.com/api/kv/namespaces/methods/update/)
- R2 exposes bucket configuration updates and no bucket rename. The account catalog and exact-name GET confirmed the target name was unused. Created `saraplan-photos` with matching APAC placement, default jurisdiction, Standard storage and default multipart lifecycle. The source had no custom domains, managed public access, locks, configured CORS, or Sippy replication. Streamed GET/PUT in 64 KiB chunks through anonymous local temporary files, then fetched the source and target again. Verified all **11 objects and 2,596,398 bytes**, exact SHA-256, keys, object storage classes and HTTP/user metadata with complete source and destination listings before and after verification. Every observed object had a Content-Type and empty custom metadata. The staging resources have no Pages attachment from this task. [R2 bucket API](https://developers.cloudflare.com/api/r2/buckets/) · [R2 object API](https://developers.cloudflare.com/api/r2/objects/)
- Vectorize exposes index creation and deletion with no index rename. Exact-name GET confirmed both new names were unused. Created `saraplan-recipes` and `saraplan-recipes-preview`, each with 768 dimensions, cosine metric, and no metadata indexes, matching the source. The latest source index info and completed ID enumeration both showed **0 vectors** before and after staging. Both targets also showed **0 vectors** by info and enumeration. With an empty completed ID set there were no namespaces, vector values, or per-vector metadata to fetch via `get_by_ids`. No embeddings, paid model calls or production test vectors were used. [Vectorize API](https://developers.cloudflare.com/api/typescript/resources/vectorize/subresources/indexes/)
- After the independent audit reported completion, the KV title change and a Saraplan-only Pages settings PATCH completed before a subsequent instruction to pause for the pre-deletion snapshot. The PATCH staged `SARAPLAN_KV`, `SARAPLAN_R2` and `SARAPLAN_VECTORIZE` on the existing Production targets and the KV and R2 aliases on their existing isolated Preview targets. It omitted Preview Vectorize because the current Preview still references the shared Production index. Both canonical deployment IDs, existing binding targets and secret names/types were unchanged in read-back. The Pages PATCH cleared the project's Production `wrangler_config_hash`; the next approved Wrangler deployment should re-establish it. No deployment, secret changes, DNS changes, or Whisk project settings changes were made. The coordinator received the measured changes and further Cloudflare writes were held.
- The live HTTP smoke from this worker returned 403 for the Saraplan home, auth check and capabilities routes. The management API still verified the canonical deployment. Signed-in smoke needs an approved network path and an existing legitimate session.

## Review follow-up

The ordinary PR workflow passes `https://saraplan.pages.dev` as `PROD_URL` and passes Wrangler's unique upload URL as `PREVIEW_URL` in post-deploy. The pre-deploy step makes no app auth requests. The post-deploy step sends GET and POST to Preview, and only GET to Production. The standalone defaults and manual workflow belong to PR #26.

Before upload, the Saraplan runner checks both names in Production project settings and the canonical deployment. It validates the checked-in isolation for KV, R2, and Vectorize and checks the existing Preview KV/R2 pairs. The upload establishes the isolated Preview index. Post-deploy checks both bindings for each store in the exact successful Preview deployment and project settings, and compares both copies of the Production snapshot. The existing canonical Production deployment still has legacy names only, so ordinary Preview validation requires the approved compatibility deployment first. The checks-only PR does not publish an app deployment.

The Preview setup sends only `ENVIRONMENT=preview` and the two Preview auth secret names with the same Preview-only value. It copies zero Production variables and uses the same Preview value for the post-deploy auth check. The runtime skips empty or whitespace-only string aliases and passes nonblank strings through verbatim. The Production secret aliases in the table above still need approved inputs.

## Integration with PR #26

Saraplan is the default project and Production URL for direct deployment and the Preview scripts. The manual maintenance workflow still takes a successful Preview deployment ID. In its `all` phase the script verifies that existing deployment's isolated bindings and checks login with the existing `PREVIEW_APP_SECRET`. This avoids rotating project secrets after the deployment that the workflow is about to test. The ordinary PR's pre-deploy phase provisions the two Preview secret names before upload. The Kitchn helper still rejects Saraplan's Production KV or R2 in either demo environment, and Git enforces LF for shell scripts.

## Cutover and rollback gates

1. Obtain independent review and explicit approval of the compatibility PR. Use a `[CF-Pages-Skip]` merge message if selecting GitHub Actions for the approved deployment. PR review uses a `[CF-Pages-Skip]` commit and the `checks-only` PR marker. Verify the Production Wrangler hash and aliases after the approved deployment. Deploy the aliases against the existing shared Production resources exactly as configured in this PR.
2. With an authorized existing Saraplan session on the live site, confirm authenticated reads, photo reachability and baseline counts, and the expected search behavior for an empty semantic index. Verify writes and rollback in isolated Preview with approved test data. Confirm both names resolve to the same intended resource in each environment and verify earlier Preview deployments which might still point to Production Vectorize.
3. The separate PR #26 worker reported deletion of the old Pages project. The deletion removes that app’s writer path. Previously deployed Saraplan Preview URLs, background requests and operator jobs can still reach the old storage targets. Inventory deployment-time bindings for existing Preview URLs. Stop or isolate Preview versions that still have Production access before moving the data. Pause `scripts/backfill-vectorize.ts`, whose fixed `whisk-recipes` reference still targets the old index, and update and verify its destination as part of the physical cutover. Audit any other direct clients before resuming.
4. Keep Production R2 and Vectorize on the shared targets while any such writer can still reach them. A physical cutover needs an owner-approved writer fence, a drain for in-flight writes and pending Vectorize mutations from recipe and MCP paths, and a final R2 and Vectorize delta. Include deletions, require matching keys/IDs and exact bytes, metadata and vector contents, and hold the fence until authenticated read checks pass and the rollback decision is made. No coordinated fence or final delta has been approved.
5. Before any writes to the new targets, restore the prior Pages deployment and point both names at the shared targets if a read check fails. After any writes to the new targets, roll back code with both binding names on the new authoritative resources. Pointing back to the old resources would require a separately authorized reconciliation of writes and deletes and verified parity under a writer fence. Keep legacy bindings and secrets until the agreed verification and rollback period is complete.

## Local checks

- `bun install --frozen-lockfile`
- `bun test` — 298 passed, 0 failed, 783 assertions after review
- `bun run build` and `bun x tsc --noEmit` — passed
- `bash -n scripts/isolate-preview-storage.sh`, TOML alias parity and cross-environment isolation checks, and `git diff --check` — passed
- `wrangler@4.151.0 pages functions build` — compiled the Pages Worker successfully.
- Isolated `wrangler@4.151.0 pages dev` with fresh local persistence — legacy-only and alias-only bindings both passed login, bearer-session validation, a protected KV write and read, and the public R2 missing-object route. No live credentials or bindings were used.
- Mocked `pre-deploy` and `post-deploy` shell phases verified the exact auth URLs, the Preview-only two-secret PATCH, snapshot fields, and rejection of shared Vectorize before any auth request.
- The repository has no lint script.
