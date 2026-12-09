# Saraplan Pages deployment target

The workflow in this PR routes future GitHub Actions deployments and their preview storage steps to `saraplan`. The job uses an explicit project name, so the repository variable `CLOUDFLARE_PROJECT_NAME=whisk` can stay in place until an approved change. The preview verification step checks the new production URL. The repository variable and Discover schedule are outside this change.

## Parallel deployment

The clean `main` build at `5b698607b07235533e4ce180cf863894c98bd699` was [uploaded manually to Saraplan](https://2047a314.saraplan.pages.dev). The existing [Whisk production deployment](https://41e00ed4.whisk-9dl.pages.dev) serves the same SHA. Each root returned HTTP 200, `GET /api/auth` returned 200 with an existing book, and signed-out requests to `/api/capabilities` and `/api/tags` returned 401. The shared production R2 bucket contained 11 photo objects and all 11 returned HTTP 200 on both apps' public photo routes. Normal login and authenticated reads require an authorized account and were not exercised.

Pages reports separate Production and Preview `APP_SECRET` entries on Saraplan. The Production entries for `GEMINI_API_KEY`, `GOOGLE_TRANSLATE_API_KEY`, `GROQ_API_KEY`, and `OPENAI_API_KEY` are placeholders. Real values are required for external provider calls used by Ask, suggestions, auto-tagging, assisted import and meal planning, and photo and list OCR. Uncached Discover translation requires the Google Translation key. Capabilities may treat a nonempty placeholder as configured. Workers AI embeddings and their Vectorize binding use their own Cloudflare service. No external AI, translation, or embedding calls were made for verification.

The app checks `APP_SECRET` for new logins and validates issued bearer sessions against KV. Adding a project-local secret leaves existing sessions in the shared production KV. Browser storage remains origin-scoped. Preview keeps its separate KV and R2 bindings and uses its own app secret. The two environments share the existing Vectorize index.

## Before merging

1. Register the approved real Production secrets in Saraplan and confirm approved login and authenticated reads. Keep the independent Preview app secret or replace it with an approved Preview-only value.
2. Obtain explicit owner approval before merging. Git integration also has automatic production builds enabled. If the owner approves using GitHub Actions for the merge deployment, prefix the actual merge commit with `[CF-Pages-Skip]` to skip the Cloudflare-native build while allowing Actions to run.
3. Confirm the resulting Actions deployment names `saraplan` and both production hosts remain healthy. Keep Whisk available independently and leave Discover disabled in the fork.

To revert a future approved cutover, restore the previous workflow at the main tip through a revert PR. With the repository variable still set to `whisk`, that workflow will send later Actions deployments back to Whisk. The existing host remains available at its current deployment. If a later Saraplan release needs rollback, select its last successful Pages production deployment. This change has no data or DNS migration.

Wrangler 4.171.1 accepts `wrangler pages secret put <KEY> --project-name saraplan --env production` and the same command with `--env preview`. It reads masked interactive input or stdin. Cloudflare Pages also supports selecting the environment under **Settings → Variables and Secrets**. [Cloudflare Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/#secrets)

## Verification

The parallel build passed `bun install --frozen-lockfile`, `bun test` (278 passed), `bun run build`, and `bun run tsc --noEmit`. PR CI uses the existing checks-only marker for GitHub Actions and the Cloudflare-only skip prefix for the candidate commit. The candidate branch is separate from the production branch `main`.
