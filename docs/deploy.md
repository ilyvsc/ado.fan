# Deploy and cutover

The repo deploys as two Vercel projects: the landing (static Astro, owns `ado.fan`) and the admin (Next.js, reached through rewrites on `ado.fan`).

## Pre-cutover blockers

Clear these before the cutover steps.

1. The content repo may have uncommitted edits (normalised cover paths). Confirm with `git status` in your own content repo checkout, then commit and push them. The `content/` clone made by `content:pull` for CI and this repo is clean at `0d3642a`, so edits that exist only in your checkout are not published.
2. The admin exporter does not match the content repo, so sync must stay off until this is fixed.
   - The exporter writes flat paths under a prefix: `prisma/fixtures/songs/<id>/` and `prisma/fixtures/albums/<id>.json` (`SONG_DIR` and `ALBUM_DIR` in `apps/admin/server/db/export/serialize-fixtures.ts`).
   - The content repo is `songs/<group>/<id>/` and `albums/<name>.json`. `albums/onepiece.json` holds the id `uta-songs-one-piece-film-red`.
   - The landing reads `songs/**` and `albums/*.json`. Files committed under `prisma/fixtures/` in the content repo are never read, so admin edits would not reach the site. With only the prefix removed, the first sync of an existing song or of that album creates a duplicate id, and the landing build fails.
   - Fix: flatten the content repo (`songs/<id>/`, and rename `albums/onepiece.json` to `albums/uta-songs-one-piece-film-red.json`) or teach the exporter the grouped layout. In both cases drop the `prisma/fixtures/` prefix.
   - The landing build now fails on purpose when `content/prisma/` exists, and when it finds no songs at all, so a wrong layout cannot publish an empty site. Delete `prisma/` from the content repo once the files are moved.
   - Confirm the value of `GITHUB_SYNC_REPO` on the deployed project. It is not in the repo.
3. Upload two files to `r2.ado.fan`. Both answer 404 today:
   - `ado-angry.webp`
   - `others/dokidoki-secret-club/ado-dokidoki-background-mobile-text.webp`
4. Owner decision on Japanese web fonts, see [`migration/jp-fonts.md`](./migration/jp-fonts.md).

## Landing project

| Setting                                                    | Value           |
| ---------------------------------------------------------- | --------------- |
| Root Directory                                             | `apps/landing`  |
| Production Branch                                          | `develop`       |
| Include files outside the root directory in the Build Step | On              |
| Framework Preset                                           | Astro           |
| Install Command                                            | `bun install`   |
| Build Command                                              | `bun run build` |
| Output Directory                                           | `dist`          |
| Node.js Version                                            | 24.x            |

- Set both commands as overrides. `bun install` run from `apps/landing` installs the whole workspace from the repo root. `bun.lock` is not committed, so Vercel cannot pick bun from a lockfile and installs are not pinned.
- `bun run build` runs `prebuild`, which pulls the content, then `astro build --force`. The preset default (`astro build`) does neither. `--force` deletes the content data store in `node_modules/.astro`, which the Vercel build cache would otherwise restore along with old rendered descriptions.
- Production Branch is `develop` on both projects: PRs target it (`CONTRIBUTING.md`) and CI runs on `develop` and `main`. Which branch the old project ships is not in the repo. If it is `main`, set `main` on both projects instead.
- Turn on Web Analytics for the project.

Environment variables, for Production and Preview:

| Name             | Value                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `CONTENT_REPO`   | `owner/name` of the content repo. The script defaults to `ilyvsc/ado-fan-fixtures`                                                          |
| `CONTENT_BRANCH` | The published content branch. Must equal `GITHUB_SYNC_BASE`. Always set it: the script defaults to `main`, the admin sync base to `develop` |
| `CONTENT_TOKEN`  | Token for reading the content repo, see below                                                                                               |
| `PUBLIC_CDN_URL` | `https://r2.ado.fan`                                                                                                                        |

### Content token

- A GitHub fine-grained personal access token. Repository access: the content repo only. Permissions: Contents, read-only.
- Give it an expiry and fill in this record:
  - Created:
  - Rotate before:
- To rotate: create a new token, replace `CONTENT_TOKEN` on the landing project and in this repo's Actions secrets (CI uses it), redeploy, then revoke the old one. An expired token fails the next build at the content clone. The last deployment stays online.
- CI sets `CONTENT_TOKEN` but no `CONTENT_BRANCH`, so it builds `main`.

## Admin project

| Setting                                                    | Value                               |
| ---------------------------------------------------------- | ----------------------------------- |
| Root Directory                                             | `apps/admin`                        |
| Production Branch                                          | `develop`                           |
| Include files outside the root directory in the Build Step | On                                  |
| Framework Preset                                           | Next.js                             |
| Install Command                                            | `bun install`                       |
| Build Command                                              | `CIRCLE_NODE_TOTAL=3 bun run build` |
| Node.js Version                                            | 24.x                                |

The admin build command needs `CIRCLE_NODE_TOTAL=3` (the same as the CI step). Next 16 spawns 15 build workers when it does not see that variable, each worker opens its own Prisma pool, and the database's connection limit rejects them (`Too many database connections opened`). With it set, Next starts 2 workers.

Environment variables: copy the ones on the current project and check them against this list.

| Name                                       | Notes                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------- |
| `DATABASE_URL`                             | Postgres                                                              |
| `NEXT_PUBLIC_CDN_URL`                      | `https://r2.ado.fan`. The build fails without it                      |
| `BETTER_AUTH_URL`                          | `https://ado.fan`                                                     |
| `BETTER_AUTH_SECRET`                       | Keep the current value                                                |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | OAuth app with callback `https://ado.fan/api/auth/callback/github`    |
| `GITHUB_SYNC_TOKEN`                        | Contents and Pull requests, read and write, on the content repo       |
| `GITHUB_SYNC_REPO`                         | Must equal `CONTENT_REPO`                                             |
| `GITHUB_SYNC_BASE`                         | Must equal `CONTENT_BRANCH`. The code default is `develop`, so set it |
| `GITHUB_SYNC_BRANCH`                       | Branch the sync commits to. Default `content`                         |
| `CRON_SECRET`                              | The daily sync cron in `apps/admin/vercel.json` needs it              |

Never set `ADMIN_DEV_BYPASS` on Vercel. Every admin response carries `X-Robots-Tag: noindex`.

CI builds the admin (`.github/workflows/ci.yml`) with a throwaway `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL=http://localhost:3000`. These are build-time placeholders, not the production secret. Without a secret, `next build` in production mode makes better-auth log `BetterAuthError` (default secret) while collecting page data. Never copy the CI values to Vercel.

## Admin origin

`apps/landing/vercel.json` rewrites `/admin/:path*`, `/api/auth/:path*` and `/_next/:path*` to the placeholder `https://admin-origin.invalid`. Once the admin project exists, replace that origin in all three `destination` values with the project's production domain (listed under the project's Domains). Do not use a single deployment's URL: it changes with every deploy and sits behind deployment protection. `bun scripts/check-urls.ts`, part of `bun run check`, prints a warning while the placeholder is there.

The admin production domain must not sit behind Vercel Authentication set to "All Deployments": it would answer the rewrites with 401. Leave protection on "Standard Protection" or off, and check `curl -sI https://<admin origin>/admin/sign-in` answers `200`.

## Routing

- `trailingSlash` is `false`: a path ending in `/` gets a 308 to the path without it, which is the canonical form. This also covers `/lyrics/` from the old sitemap, which gets that 308 to `/lyrics` and then the 301 to `/search`. The 308 first hop is fine: it is permanent too.
- `cleanUrls` is unset. The landing builds directory index pages, so there are no `.html` URLs to clean.
- The `/lyrics/:path*` redirect uses `"statusCode": 301` without `permanent`, because `"permanent": true` is a 308 on Vercel and the old URLs must answer 301. `bun scripts/check-urls.ts` requires this form. The `www` redirect stays `"permanent": true`.
- Redirects keep the query string.
- The security headers also apply to the rewritten admin responses. `Strict-Transport-Security` includes subdomains, so every `ado.fan` subdomain must serve HTTPS.

## Content deploy hook

1. On the landing project, under Settings, Git, Deploy Hooks, create a hook for the production branch of this repo. Its URL is a secret.
2. Copy [`migration/content-repo-deploy-hook.yml`](./migration/content-repo-deploy-hook.yml) to `.github/workflows/deploy-landing.yml` on the content branch of the content repo. The template triggers on `main`, the content repo's branch. Change it if `CONTENT_BRANCH` is different.
3. Add the hook URL as the Actions secret `VERCEL_DEPLOY_HOOK_LANDING` in the content repo.

If the URL leaks, revoke the hook, create a new one and update the secret.

## Cutover steps

The owner runs these, in order, after the blockers.

1. Create the admin Vercel project (root `apps/admin`). Leave `GITHUB_SYNC_TOKEN` unset until blocker 2 is fixed, so that neither the cron nor the sync button can commit. Put its production domain into the three rewrites, commit and push.
2. Create the landing Vercel project with the settings and variables above.
3. Confirm that `GITHUB_SYNC_REPO` and `GITHUB_SYNC_BASE` match `CONTENT_REPO` and `CONTENT_BRANCH`.
4. Add the deploy hook, the workflow and the secret in the content repo.
5. Prove sign-in and editing through the rewrites on a landing preview deployment. `ado.fan` still serves the old site at this point, so `BETTER_AUTH_URL=https://ado.fan` would send the GitHub sign-in back to it.
   1. Take the branch URL of the preview deployment.
   2. On the admin project, temporarily set `BETTER_AUTH_URL` to that origin, and `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` to a test OAuth app with callback `<preview origin>/api/auth/callback/github`. Redeploy the admin.
   3. Open `<preview origin>/admin` signed out. `apps/admin/proxy.ts` builds the sign-in redirect from `request.url`, which behind the rewrite may carry the admin origin host. Symptom: the `location` header or the address bar moves to the admin origin instead of `<preview origin>/admin/sign-in`, and the sign-in then starts on a host the OAuth app and cookie do not cover. If it does, switch to `admin.ado.fan` (sub-step 6).
   4. Sign in through GitHub, edit one song and save. The address bar must stay on the preview host. The edit goes into the database the admin project uses, so revert it afterwards.
   5. If saving fails and the admin log says `x-forwarded-host` does not match `origin` for a Server Actions request, add `experimental: { serverActions: { allowedOrigins: [...] } }` with `ado.fan` and the preview host to `apps/admin/next.config.ts`, as the Next.js multi-zones guide describes.
   6. If the session cookie does not survive the rewrites, switch to `admin.ado.fan`: DNS, OAuth callback and `BETTER_AUTH_URL`.
   7. Restore `BETTER_AUTH_URL` and the production OAuth app, then redeploy the admin.
6. Turn the cron off on the old project first (Settings, Cron Jobs). If it stays on, the old and the new admin both run the sync against one database and one content branch. Then, with blocker 2 fixed, set `GITHUB_SYNC_TOKEN` on the new admin, sync one edit, merge the content PR and watch the deploy hook rebuild the landing. Target: under 2 minutes.
7. Move the `ado.fan` domain to the landing project and add `www.ado.fan` to it. Run the checks below. Keep the old project until you no longer need it for rollback.

## After cutover

| Command                                             | Expected                                                                                           |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `curl -sI https://ado.fan/lyrics/usseewa`           | `301`, `location: /search/usseewa`                                                                 |
| `curl -sI "https://ado.fan/lyrics/usseewa?lang=ja"` | `301`, `location` keeps `?lang=ja`                                                                 |
| `curl -sI https://ado.fan/lyrics/`                  | `308` to `/lyrics`, which answers `301` to `/search` (expected, confirm on the preview deployment) |
| `curl -sI https://ado.fan/`                         | `200`                                                                                              |
| `curl -sI https://ado.fan/search/usseewa`           | `200`                                                                                              |
| `curl -sI https://www.ado.fan/search`               | `308`, `location: https://ado.fan/search`                                                          |
| `curl -sI https://ado.fan/admin/sign-in`            | `200`, `x-robots-tag: noindex`                                                                     |

Resubmit `https://ado.fan/sitemap.xml` in Search Console and watch it for 4 to 6 weeks.
