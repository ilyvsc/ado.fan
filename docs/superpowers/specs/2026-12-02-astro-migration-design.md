# ado.fan: Astro migration, landing and admin split

**Date:** 2026-12-02
**Status:** Owner decisions recorded 2026-12-02, waiting for final approval

## Summary

Move the public site from Next.js to Astro and split the repo into two
apps that never import each other:

- `apps/landing`: Astro, fully static, no database, no auth, no server
  code.
- `apps/admin`: the current Next.js admin (better-auth, refine,
  tanstack-table, Prisma, GitHub sync), moved over with its logic
  unchanged.

The only link between them is the content repo (`ado-fan-fixtures`).
Admin writes fixture files to it. Landing builds from them. Lint,
format, skills and gates are copied from `cloudflextech`, which already
runs this stack on Astro 7.

## Why

- Simplicity: the public site needs no runtime. Today every page goes
  through Prisma, a cache-tag layer and a rate-limited search route for
  data that is 106 songs and 3 albums.
- Performance: pages with no state ship no framework JavaScript.
- SEO: static HTML for every song, with room for one indexable page per
  lyrics language.
- Size: the public site drops the admin's dependency tree and shadcn.

## Goals

1. Public site on Astro, static output. `/`, `sitemap.xml` and
   `robots.txt` keep their URLs. The lyrics section moves from
   `/lyrics/**` to `/search/**`, and every old URL answers with a 301 to
   its new one.
2. Landing depends on nothing from the admin: no Prisma, no better-auth,
   no Radix, no shadcn, no `pg`.
3. Admin keeps working as it does now, in its own app and its own deploy.
4. Same lint, format, typecheck, test and site-check gates as
   `cloudflextech`, run by one `bun run check`.
5. Repo guidelines carried over and enforced: CSS variables only, no
   arbitrary Tailwind values, no hex, no comments, bun only, Hallmark
   and antislop skills loaded for every task.
6. A measured before and after (bundle size, Lighthouse) so "more out of
   Astro" is a number.

## Non-goals

- No visual redesign. This is a port. Hallmark records the existing
  design in `DESIGN.md` and audits the result; it does not restyle.
- No admin rewrite and no framework change for the admin.
- No Japanese UI in this migration (owner decision). The structure must
  not block it.
- No new features: no accounts, favorites sync, comments or play counts.
- No change to how covers reach R2.
- No shared package between the apps.

## Anti-goals (a failure even if it builds)

- Landing imports anything from `apps/admin`, or admin from landing.
- A page ships React without a reason that is written down.
- Public pages need a runtime server to render.
- A URL that ranks today stops resolving, or redirects without a 301.
- The admin loses an editing capability it has today.

## Current state (verified)

- Next.js 16, React 19, Prisma 7 on Postgres, better-auth, refine,
  tanstack-table, shadcn over 14 `@radix-ui/*` packages, GSAP.
- Public routes: `/`, `/lyrics`, `/lyrics/[song_id]`, `sitemap.xml`,
  `robots.txt`. Admin routes under `/admin`. API routes: auth, cron
  sync, song search.
- Data: 106 songs (44 originals, 12 covers, 50 nico covers) and 3
  albums, as 133 files (984 KB) in the `prisma/fixtures` submodule. The
  content repo is private, and Vercel cannot read a private submodule
  (owner confirmed). Song folder: `meta.json`, `description.md`,
  `lyrics/<lang>.md` with `en`, `ja`, `romaji`.
- The DB is a copy of those files. Admin edits go to Postgres, record a
  `ContentChange`, and `/api/cron/sync` (daily 03:00) commits the
  exported fixtures to the `content` branch and opens a PR into `develop`
  (`server/db/sync.ts`, `shared/lib/github-sync.ts`).
- The public site reads the DB live, with cache tags. An admin edit is
  visible immediately.
- Public pages make two kinds of runtime call: `/api/songs/search`, and
  the footer's GitHub repo stats and contributors
  (`shared/lib/github.ts`, revalidated hourly). The newsletter section
  is an external link. In static output the GitHub data is fetched at
  build, falls back to nothing when the API fails, and stays until the
  next deploy.
- shadcn: public routes import 7 modules (`image`, `button`,
  `typography`, `skeleton`, `markdown`, `lightbox`, `dropdown-menu`).
  Admin imports 25.
- 31 client files under `features/`. GSAP is used in 10 files there.
  `@gsap/react` is a dependency.
- `shared/i18n/types.ts` mixes two things in one `Locale` map: lyrics
  languages (`en`, `ja`, `romaji`) and UI locales (the `locale: true`
  flag). They are different concepts and get separated.
- Lingui: `feat/i18n-lingui` is scaffolding with zero translated
  messages and no merge base with `develop`. This branch has no Lingui
  packages. The Lingui section in `CLAUDE.md` is stale.
- Lint: `tools/anti-slop` holds 15 custom rules. The Cloudflare config
  (`@cloudflare/oxlint-config`, via `@nkzw/oxlint-config`) ships 12
  rules, of which 10 match ours by name. Ours not covered:
  `no-module-mocking`, `no-runtime-typeof`, `no-shape-in-symbol-names`,
  `no-unknown-parameters`, `require-safety-comment-for-type-assertion`.
- `cloudflextech` reference: Astro 7, `oxlint.config.ts` extending the
  Cloudflare config, `oxfmt.config.ts`, `scripts/check-site.ts`,
  `DESIGN.md`, `.claude/skills/{antislop*,hallmark}`, `skills-lock.json`,
  and a `check` script that gates everything.

## Constraints and boundaries

These bind every task in this work. They come from the project
`CLAUDE.md` and the `cloudflextech` setup.

**Process**

- Never assume contents, paths or structure. Verify first.
- `bun` only. Never `npm`.
- No code comments unless asked. A deliberate shortcut gets a short
  `ponytail:` note only where the repo already uses that convention.
- Load the skills every task: caveman, ponytail, antislop (core, code,
  ui, copywriting, human, layoutmobile) and, for any new or changed
  surface, hallmark.

**CSS (landing and admin)**

- Colour comes from CSS variables in `styles/globals.css`:
  `--color-ado-primary`, `-primary-foreground`, `-secondary`,
  `-secondary-foreground`, `--color-background`, `--color-foreground`,
  `--color-muted-foreground`. Tailwind colour utilities only as a
  fallback. Never hex, rgb or hsl in components.
- No arbitrary Tailwind values (`w-[250px]`, `bg-[#fff]`). Use the
  scale.
- Song themes: `getContrastColor` and `getThemeSurface` from
  `lib/color.ts`, used together. Per-song values reach CSS as custom
  properties only.
- Tailwind v4, `cn()` for conditional classes.
- Hallmark floor on anything new: tokens at `:root` only, no
  `transition: all`, never animate width, height, top or left,
  `overflow-x: clip` on `html` and `body`, visible `:focus-visible`,
  reduced-motion fallback, content readable with scripting off.

**Components**

- Astro components by default. A hydration directive needs a stated
  reason (real state). Prefer existing abstractions and composition.
  Early returns.
- Icons: `lucide-react` for UI, `@icons-pack/react-simple-icons` for
  brands. No inline SVG icons, no custom icon components.
- GSAP: timelines and ScrollTrigger only. No `@gsap/react`.

**UI copy**

- No hardcoded user-facing strings outside the typed dictionary (see
  i18n). No Lingui.

**Dependencies**

- Nothing is added for what a few lines or a platform feature does.
- Each app's `tsconfig` includes only its own tree and defines no alias
  that points outside it. A cross-app import fails typecheck.

## Approaches considered

**Repo layout**

- A. Monorepo, two apps, bun workspaces, one lint and format config.
  Separate `package.json` per app is what strips landing's dependencies.
  One `check`. Content checked out at the root by a script.
- B. Two repos joined by the content repo. Cleanest isolation, but two
  copies of the tooling and no single gate.
- C. One Astro project with the admin mounted at `/admin`. Fewest
  deploys, but Prisma and better-auth stay in landing's dependency graph.
  Defeats the split.

**Chosen: A.**

**Admin framework**

- Keep Next.js, move as is. No rewrite, no risk to better-auth, refine
  and the data tables. Admin has no SEO or load-time goals.
- Rebuild on Astro plus React. Needs a different refine router adapter
  and a rewrite of routing, for no user-visible gain.

**Chosen: keep Next.js. My call.**

**Admin mount**

- Path `ado.fan/admin`, by rewrites in landing's `vercel.json` to the
  admin project. No admin code change, no OAuth change, no DNS change.
- Subdomain `admin.ado.fan`. Cleaner isolation, but needs DNS, a new
  OAuth callback and a new `BETTER_AUTH_URL`.

**Chosen: path rewrites (owner preference). The subdomain is the
fallback if the rewrites misbehave.**

**Content access at build**

- Keep the submodule and give Vercel access. Not possible: Vercel does
  not read private submodules.
- Fetch the content repo during the build with a read-only token.
  The admin sync, the repo split and the PR flow stay untouched.
- Merge the content into this repo. No token and no deploy hook, but it
  retires the content repo and changes the sync target.

**Chosen: second. My call, because it changes the least. Merging the
repos stays open as a later simplification.**

**Landing interactivity**

- Vanilla scripts everywhere. Smallest JS, but search (filters, URL
  state, favorites, recently viewed) and the lyrics modes are about
  2,300 lines of working React.
- React islands only for those two pages; Astro components and plain
  `<script>` for everything else. Reuses working code; only two routes
  load React.
- React islands for all current client components. No gain over today.

**Chosen: second. My call, and it replaces my earlier "no React on
landing" default. A swap to Preact with the compat layer is the upgrade
if the JS budget is missed.**

**UI strings**

- Native Astro i18n plus typed dictionaries. No dependency.
- Lingui via `.ts` and `.tsx` only, or via the community `lingui-for`
  package. A `.po` workflow for outside translators, at the cost of a
  macro build step and, for `lingui-for`, a third-party dependency.

**Chosen: native dictionaries (agreed). Lingui can be added later if
outside translators appear.**

## Design

### Repo layout

```
ado.fan/
  apps/
    landing/        Astro 7, static
    admin/          Next 16, current admin
  content/          ado-fan-fixtures checkout, gitignored, not a submodule
  scripts/          pull-content.ts, check-site.ts
  .claude/skills/   shared agent skills
  oxlint.config.ts  oxfmt.config.ts  tsconfig.base.json
  CLAUDE.md  DESIGN.md  skills-lock.json
  package.json      workspaces, check script
```

- `apps/admin` takes `admin/`, `app/(admin)`, `app/api/auth`,
  `app/api/cron`, `proxy.ts`, `prisma/`, `server/`, and the shadcn
  modules it uses, copied in. Its seed path points at `../../content`.
- The `prisma/fixtures` submodule and `.gitmodules` are removed.
  `bun content:pull` replaces `git submodule update`.
- Anything both apps need and that is tiny (for example `lib/color.ts`)
  is copied. A shared package is allowed only if three or more modules
  turn out to be shared; that is a new decision, not a default.
- The branch is named `feat/keystatic`; Keystatic is out. Rename to
  `feat/astro-migration` before the first migration commit.

### Content contract

The fixtures layout is the interface. Admin's exporter
(`server/db/export`) writes it, landing reads it.

```
songs/{originals,covers,nico-covers}/<id>/meta.json
songs/.../<id>/description.md
songs/.../<id>/lyrics/<lang>.md      frontmatter: language, songId
albums/<id>.json
```

- Landing validates every file with `z` from `astro/zod` through Astro
  content collections (`glob` loaders). Invalid content fails the build,
  with the file path in the error.
- The schema lives in landing only. Admin is never imported to share it;
  the build is the contract test.
- Lyrics language is a free string key from the file name. Adding a
  language is adding a file.

### Landing

**Rendering.** `output: "static"`. No adapter, no server routes.

**Routes**

| URL                     | Notes                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------- |
| `/`                     | Hero, who-is-Ado, timeline, appreciation, marquee, connect                            |
| `/search`               | Search and browse, one React island                                                   |
| `/search/<song>`        | All languages in the HTML, modes (tabs, compare, lined) as one React island           |
| `/search/<song>/<lang>` | One static page per language, self-canonical, linked from the song page (owner: keep) |
| `/search/index.json`    | Search index, built from the content                                                  |
| `sitemap.xml`           | Own endpoint, keeps the video entries from `app/sitemap.ts`                           |
| `robots.txt`            | Own endpoint                                                                          |
| `404`                   | Replaces `not-found.tsx`                                                              |

The section name `search` and the sub-paths are my reading of the
owner's "ado.fan/search/(whatever here)". Route names are folder names
under `src/pages/search/`, so a rename is cheap. `/lyrics/:path*` is a
permanent redirect to `/search/:path*` in `vercel.json`, a real 301
(Astro's own `redirects` write HTML meta-refresh pages for static
output).

**Search.** `/api/songs/search` and its in-memory rate limiter are
deleted. The island filters the build-time JSON index in the browser.
106 entries is a few KB. Recommendations and "related album songs" are
computed at build.

**Data helpers.** `server/db/queries/*` are replaced by small functions
over `getCollection`. Nothing is cached; the build is the cache.

**Theme and dark mode.** `next-themes` and `ThemeProvider` are replaced
by a short inline script in the layout head (localStorage, class on
`<html>`, no flash) and a plain click handler. The song theme is a
`data-theme` attribute and CSS custom properties set at build, so
`SongThemeProvider` goes away.

**Fonts.** Inter, Noto Sans JP and Noto Serif JP through the Astro fonts
API with the Google provider. Gambarino from the local files in
`styles/fonts`. The builder checks the local-provider syntax against the
current Astro docs before writing it.

**Animation.** GSAP and ScrollTrigger in plain `<script>` modules,
loaded only on pages that use them. Kill triggers on cleanup. The
existing rule `html { overflow-anchor: none }` stays.

**Islands.** Exactly two pages load React: `/search` and
`/search/<song>`. Favorites and recently viewed (localStorage) live
inside those islands. Hydration: `client:idle` for search,
`client:visible` for the lyrics modes unless measurement says otherwise.

**Markdown.** `react-markdown` is dropped from landing. Lyrics are
rendered at build.

**Images.** Covers stay on R2 behind `r2.ado.fan`, plain `<img>` with
width, height and lazy loading. No Astro image pipeline; the files are
remote and already unoptimized today.

**SEO**

- One `PageHead` component builds title, description, canonical, Open
  Graph, Twitter and JSON-LD, replacing `lib/metadata.ts` and the
  Next metadata objects.
- Same title patterns as today: `%s - ado.fan`, song titles with the
  Japanese title in parentheses.
- `html lang` is `en`. Lyrics blocks carry their own `lang`
  (`ja`, `en`, `ja-Latn` for romaji). The existing `:lang(ja)` rule
  keeps working.
- Per-language pages link to their siblings with `rel="alternate"` and
  hreflang for the lyrics language.
- `@vercel/analytics` stays, through its plain `inject` call.

**Headers and deploy.** Static host on Vercel. `vercel.json` carries the
security headers and cache headers used in `cloudflextech`, the `www`
redirect, the `/lyrics/:path*` 301, and the three admin rewrites below.

### Admin

- Moves to `apps/admin` as a Next 16 app. Keeps Prisma, better-auth,
  refine, tanstack-table, shadcn and Radix, `react-hook-form`, sonner,
  `react-day-picker`, `react-colorful`.
- Deployed as a second Vercel project with root `apps/admin`. The cron
  in `vercel.json` moves with it and runs against that project's own
  production deployment, so the rewrites do not touch it.
- Mounted at `ado.fan/admin` (owner preference). Landing's `vercel.json`
  rewrites three prefixes to the admin project's stable production URL:
  `/admin/:path*`, `/api/auth/:path*` and `/_next/:path*`. Landing is
  Astro and has no `/_next`, so the last rule cannot collide. The admin
  keeps its routes, its OAuth callback and `BETTER_AUTH_URL=https://ado.fan`.
  Cookies stay host-only on `ado.fan`.
- The builder confirms against the current Vercel docs that external
  rewrites forward cookies, `Set-Cookie` and the original host header
  the way better-auth needs. If not, use `admin.ado.fan` (needs DNS, a
  new OAuth callback and a new `BETTER_AUTH_URL`).
- `noindex` headers on every admin response, so the admin project's own
  `*.vercel.app` URL is not indexed either.
- Its dependencies stop affecting landing builds and landing installs.
- The admin's own UI cleanup (replacing shadcn pieces with custom
  components over time) is allowed but is not part of this migration.

### Publishing content

This changes, and it is the largest behaviour difference.

| Today                                      | After                                               |
| ------------------------------------------ | --------------------------------------------------- |
| Admin save is live at once (DB read, tags) | Admin save is live after sync, PR merge and rebuild |

The 1 to 2 minute delay after a PR merge is accepted (owner decision).

- The sync and the promotion PR stay as they are; the PR is a review
  gate you built on purpose.
- `scripts/pull-content.ts` (about 15 lines, `git` only) puts the
  content repo at `content/`: a shallow clone of `CONTENT_REPO` at
  `CONTENT_BRANCH`, or a fast-forward pull when `content/.git` exists.
  With `CONTENT_TOKEN` set it clones over https as `x-access-token`;
  without it, over SSH, which is the local case.
- Landing's `prebuild` runs the script. The admin seed runs it too.
- `CONTENT_TOKEN` is a fine-grained token with Contents read access to
  the content repo only, stored as a Vercel env var on the landing
  project. It never lands in the repo or in the build output.
- `CONTENT_BRANCH` must equal the branch the sync's promotion PR targets
  (`GITHUB_SYNC_BASE`, default `develop`). That branch is the published
  content.
- A GitHub Action in the content repo calls a Vercel deploy hook for the
  landing project when that branch changes.
- Expected latency after a merge: the build time, 1 to 2 minutes.
- Not in scope: a "publish now" button in the admin that runs the sync
  and merges. It is a small follow-up if the delay hurts.

### i18n

- UI strings live in one typed dictionary: `src/i18n/ui/en.ts`.
  Components read it through a small `t(key)` helper. A missing key is a
  type error. Plurals use `Intl.PluralRules`.
- `Locale` is split in two: `LyricsLanguage` (`en`, `ja`, `romaji`, and
  any language file found in content) and `UiLocale` (`en`).
- Adding Japanese later: `ui/ja.ts` typed `satisfies typeof en`, Astro
  `i18n` with `defaultLocale: "en"`, `prefixDefaultLocale: false`,
  routes under `/ja/`. Lyrics URLs `/search/<song>/<lang>` do not clash,
  because `<lang>` is the lyrics language.
- Not built now: the Astro `i18n` config, `ja.ts`, hreflang between UI
  locales.
- The stale Lingui section in `CLAUDE.md` is removed. `feat/i18n-lingui`
  stays unmerged and is not used.

### Dependencies

Landing keeps: `astro`, `@astrojs/react`, `react`, `react-dom`, `gsap`,
`tailwindcss`, `@tailwindcss/vite`, `clsx`, `tailwind-merge`,
`lucide-react`, `@icons-pack/react-simple-icons`, `@vercel/analytics`.
`zod` comes from `astro/zod`.

Landing never gets: `next`, `next-themes`, `@gsap/react`, every
`@radix-ui/*` and `radix-ui`, `class-variance-authority`, `sonner`,
`react-day-picker`, `react-colorful`, `react-hook-form`,
`@hookform/resolvers`, `react-markdown`, `gray-matter`, `tw-animate-css`,
`@prisma/*`, `better-auth`, `@refinedev/*`, `@tanstack/react-table`,
`dotenv`, `tsx`.

Admin keeps its current set. `@gsap/react` is dropped from it only if
unused after the move.

### Tooling and gates

Copied from `cloudflextech` and adapted:

- `oxlint.config.ts` extends `@cloudflare/oxlint-config`. The five rules
  that package lacks stay as a small local plugin (`tools/anti-slop`
  trimmed to those five). The 10 overlapping rule files and their tests
  are deleted. `--deny-warnings`.
- `oxfmt.config.ts`: current settings, Tailwind sort pointed at
  `apps/*/styles/globals.css`.
- `.editorconfig`, `.gitignore` entries for `.astro/`, `dist/` and
  `content/`.
- Root `check`: `astro sync`, `oxfmt --check .`, `oxlint
  --deny-warnings .`, typecheck for both apps, `bun test`, landing
  build, `scripts/check-site.ts`.
- `check-site.ts` adapted: title at most 65 characters, description 70 to
  160, one `h1`, canonical, Open Graph and Twitter tags, unique
  title and description, valid JSON-LD, every sitemap URL resolves. The
  em dash rule applies to UI pages only, not to `/search/**`, because
  lyrics and descriptions are content.
- Hallmark: `DESIGN.md` records the existing tokens and rules (written
  in the pre-flight, no redesign). `sloplint --render` runs on the built
  landing. Fix every FAIL; REFLEX items are fixed or waived with a
  reason.
- Tests: `bun test` for the content loaders, the search index builder,
  `lib/color.ts`, and the dictionary helper. No component tests.
- CI: replace `eslint` and `prettier` steps (already stale, since the
  repo uses oxlint and oxfmt) with `bun run check`. The Prisma
  migration workflow moves under the admin.

### Agent guidance

- Root `CLAUDE.md`: process rules, CSS rules, skill list, gates.
- `apps/landing/CLAUDE.md`: Astro rules, island policy, SEO checklist,
  dictionary rule.
- `apps/admin/CLAUDE.md`: the current Next, React 19, Prisma and
  better-auth guidance.
- Skills: add `antislop*` and `hallmark` from `cloudflextech`
  (`skills-lock.json` pins them). Drop `gsap-react`. Keep the Next and
  React skills, scoped to the admin in `CLAUDE.md`.

## Migration phases

Outline for the plan, not the plan.

0. Baseline: record bundle size per route and Lighthouse mobile scores
   for `/`, `/lyrics` and one song page. Record the current URL list,
   with the new URL each one maps to.
1. Workspace split: move the current app into `apps/admin`, add the
   root config, rename the branch, replace the submodule with
   `content:pull`. Admin builds and passes `check` unchanged.
2. Tooling: Cloudflare lint config, trimmed local rules, formats, skills,
   `DESIGN.md`, `CLAUDE.md` files, CI.
3. Landing shell: Astro app, Tailwind, globals, fonts, layout, theme
   script, `PageHead`, 404.
4. Content layer: collections, loaders, schemas, search index, helpers,
   tests.
5. Pages: song page and per-language pages, then `/search`, then home
   with its GSAP scripts, then sitemap and robots.
6. Gates and parity: `check-site`, URL parity against the phase 0 list,
   bundle and Lighthouse comparison, `hallmark audit`.
7. Cutover: second Vercel project for the admin, `CONTENT_*` env vars
   and deploy hook for landing, admin rewrites, the `/lyrics` 301s,
   Search Console sitemap resubmit.
8. Cleanup: delete the old public code from `apps/admin`, `next` public
   routes and unused dependencies.

## Definition of done

- `bun run check` passes at the root.
- Landing `package.json` contains none of the "never gets" list.
- Typecheck proves neither app imports the other.
- Every URL in the phase 0 list returns 200 or a 301 to its successor.
- `/admin` loads, signs in through GitHub and edits a song through the
  rewrites.
- Pages other than `/search` and `/search/<song>` ship no React.
- Bundle size and Lighthouse numbers are equal to or better than the
  baseline.
- An admin edit reaches the live site through sync, merge and the deploy
  hook without a manual step.
- No Lingui text remains in `CLAUDE.md` or `package.json`.

## Risks and open questions

Decided by the owner on 2026-12-02:

1. Publish delay of 1 to 2 minutes after a PR merge: accepted.
2. Admin at `ado.fan/admin` through rewrites; `admin.ado.fan` is an
   acceptable fallback.
3. Per-language pages: kept. The lyrics section moves under `/search`.
4. Japanese UI: not now.

Risks:

- Renaming `/lyrics` to `/search` drops "lyrics" from the URL, a small
  ranking signal for queries like "ado usseewa lyrics". The 301s carry
  most of the equity. Titles and `h1` keep the word "Lyrics". Resubmit
  the sitemap and watch Search Console for 4 to 6 weeks after cutover.
- `CONTENT_TOKEN` is a long-lived secret on Vercel. Scope it to one repo,
  read-only, with an expiry, and note the rotation date.
- `GITHUB_SYNC_REPO` and `GITHUB_SYNC_BASE` must match `CONTENT_REPO`
  and `CONTENT_BRANCH`. Confirm the deployed values; they are not in the
  repo.
- Vercel external rewrites for `/admin`, `/api/auth` and `/_next` must
  keep the better-auth session cookie working. Test sign-in on a preview
  before cutover.
- Astro fonts local provider syntax is unverified here. Fallback is a
  plain `@font-face` in `globals.css`.
- The video sitemap needs a custom endpoint; `@astrojs/sitemap` does not
  produce it.
- `check-site.ts` rules written for a marketing site may flag lyrics
  pages. The adaptation above covers the em dash rule; others are found
  at phase 6.
- Moving files makes a large diff. Phase 1 is a pure move with no edits
  so history stays traceable.
- The `prisma/fixtures` submodule has uncommitted edits (130 entries on
  2026-12-02). They must be committed or discarded in the content repo
  before the submodule is removed.
- The admin exporter writes `prisma/fixtures/songs/<id>/...` (flat,
  repo-prefixed) while the committed content is
  `songs/<group>/<id>/...`. Where `GITHUB_SYNC_REPO` points decides
  whether the exporter paths change to the content repo root. Landing
  reads both layouts and fails the build on a duplicate id.
- `tools/anti-slop` was never committed and is gitignored, so CI and
  Vercel cannot load it. The trimmed five-rule plugin is tracked.
- Only 1 of 106 songs has lyrics today, so 105 song pages titled
  "Lyrics" have no lyrics text. Parity is kept; `noindex` for those
  pages is an owner decision.

## Left to the builder

- Exact loader globs and the zod schemas, from the real files.
- Component by component port order within a phase.
- Whether the lyrics modes island uses `client:visible` or
  `client:idle`, by measurement.
- Naming inside `apps/landing/src`, following the folder conventions in
  `CLAUDE.md` (features by domain, shared for cross-feature reuse).
- Whether `lib/color.ts` is needed by the admin; copy it if so.
