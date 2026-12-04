# ado.fan Astro Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split ado.fan into a static Astro landing app and the existing Next.js admin app, joined only by the content repo.

**Architecture:** bun workspaces monorepo. `apps/landing` is Astro 7 static output built from a gitignored `content/` checkout fetched by `scripts/pull-content.ts`. `apps/admin` is the current Next 16 app moved over unchanged. One root lint, format, test and `check` pipeline copied from `cloudflextech`.

**Tech Stack:** Astro 7, `@astrojs/react` (two islands), Tailwind v4, GSAP + ScrollTrigger, bun test, oxlint with `@cloudflare/oxlint-config`, oxfmt, Next 16 + Prisma 7 + better-auth + refine (admin).

**Spec:** `docs/superpowers/specs/2026-12-02-astro-migration-design.md`

## Global Constraints

- Landing is `output: "static"`, no adapter, no server routes, no Prisma, no better-auth, no Radix, no shadcn, no `pg`. Apps never import each other; each `tsconfig` includes only its own tree and defines no alias pointing outside it.
- `bun` only, never `npm`. For any library API (Astro content layer, Astro fonts, `@astrojs/react`, Vercel rewrites) fetch current docs with `npx ctx7@latest` before writing it (user rule).
- No code comments. A `ponytail:` note only where the repo already uses one.
- Colour only from CSS variables in `globals.css` (`--color-ado-primary`, `-primary-foreground`, `-secondary`, `-secondary-foreground`, `--color-background`, `--color-foreground`, `--color-muted-foreground`). No hex, rgb or hsl in components. No arbitrary Tailwind values. Song themes use `getContrastColor` and `getThemeSurface` together.
- Hallmark floor on every new surface: tokens at `:root` only, no `transition: all`, never animate width, height, top or left, `overflow-x: clip` on `html` and `body`, visible `:focus-visible`, reduced-motion fallback, content readable with scripting off.
- Astro components by default. React only on `/search` and `/search/<song>`. GSAP timelines and ScrollTrigger only, in plain `<script>` modules, no `@gsap/react`. Icons: `lucide-react` and `@icons-pack/react-simple-icons`, no inline SVG icons.
- UI copy only through the typed dictionary `src/i18n/ui/en.ts` and `t(key)`. No Lingui.
- Landing dependencies: `astro`, `@astrojs/react`, `react`, `react-dom`, `gsap`, `tailwindcss`, `@tailwindcss/vite`, `clsx`, `tailwind-merge`, `lucide-react`, `@icons-pack/react-simple-icons`, `@vercel/analytics`. Never: `next`, `next-themes`, `@gsap/react`, `radix-ui`, any `@radix-ui/*`, `class-variance-authority`, `sonner`, `react-day-picker`, `react-colorful`, `react-hook-form`, `@hookform/resolvers`, `react-markdown`, `gray-matter`, `tw-animate-css`, `@prisma/*`, `better-auth`, `@refinedev/*`, `@tanstack/react-table`, `dotenv`, `tsx`. `z` comes from `astro/zod`.
- Titles `%s - ado.fan`, at most 65 characters. Descriptions 70 to 160 characters. One `h1` per page. `html lang="en"`; lyrics blocks carry `lang` (`ja`, `en`, `ja-Latn` for romaji).
- Covers stay on `r2.ado.fan`, plain `<img>` with width, height and `loading="lazy"`.
- Commit by explicit path. Every commit message ends with the attribution trailer lines given for this session.

## Findings made while planning

Facts checked in the repo that the spec did not have. Each one is handled in the task named.

1. `/tools` (the anti-slop plugin) was never committed and the owner's uncommitted `.gitignore` edit ignores it, so CI and Vercel cannot load it. Task 4 tracks the trimmed five-rule plugin and drops that ignore line.
2. The `prisma/fixtures` submodule has 130 uncommitted entries (110 modified, 20 untracked). Removing it would lose them. Task 1 stops until the owner resolves them in the content repo.
3. Empty directories `content/blog`, `content/concerts`, `app/blog/[slug]`, `app/concerts/[slug]`, `features/content` exist. `content/` collides with the new checkout. Task 1 removes them.
4. The footer fetches GitHub repo stats at render (`shared/lib/github.ts`, revalidate 3600). The spec said there was no other fetch. In static output it becomes a build-time fetch with a null fallback, frozen until the next deploy (Task 12).
5. The exporter writes `prisma/fixtures/songs/<id>/...` (flat, repo-prefixed). The committed content is `songs/<group>/<id>/...`. The app has no category field, so the group folder is unused. Landing globs `songs/**/meta.json` and keys on `meta.id`; duplicate ids fail the build (Task 10). Where `GITHUB_SYNC_REPO` points decides Task 3.
6. Data shape: only 1 of 106 songs has lyrics (`usseewa`: `en`, `ja`, `romaji`); 20 have `description.md`. Empty strings are normal for `nicoId`, `themeColor` and `title.japanese`. `getThemeSurface("")` returns invalid CSS.
7. Today's description fallback ("Read X lyrics by Ado in Japanese, English, and romaji.") is under 70 characters for short titles, which the spec's description gate rejects (Task 8).
8. `scripts/check-site.ts` from `cloudflextech` reads `.vercel/output/static` and rejects inline `style` attributes because of its CSP. Landing outputs to `dist/` and sets song themes through custom properties (Task 19).
9. The timeline selects songs by the current year at render. At build it freezes until the next deploy (Task 17).
10. 105 song pages titled "Lyrics" have no lyrics text. Parity is kept; marking them `noindex` is an owner decision not made here.

## Review Focus

Inputs the spec implies but no feature task would exercise by default. Each has a test in the task named.

1. A song with no lyrics, description, `nicoId`, `youtubeId`, `coverArt` or `themeColor` (most of the 106) renders, with no empty sections, no broken image and no invalid CSS (Tasks 9, 13).
2. Duplicate song ids across folders, lyrics whose `songId` has no song, and album tracks naming an unknown song (Task 10).
3. Empty `title.japanese`: no empty parentheses in titles, and description length stays in 70 to 160 for the shortest and longest titles (Task 8).
4. GitHub API unreachable at build: the build still passes and the footer renders without stats (Task 12).
5. Old deep links with query strings (`?lang=ja`, `?left=en&right=romaji`, `?mode=lined`) and corrupt or stale `localStorage` ids (Task 14).

## File Structure

```
ado.fan/
  apps/admin/                       current app, moved whole in Task 1
  apps/landing/
    package.json astro.config.mjs tsconfig.json vercel.json CLAUDE.md .env.example
    public/favicon/
    src/
      content.config.ts             4 collections, imports schemas
      pages/                        index.astro 404.astro robots.txt.ts sitemap.xml.ts
                                    search/{index.astro,index.json.ts,[song]/{index.astro,[lang].astro}}
      layouts/Base.astro
      shared/{components,lib,schemas,i18n}/    PageHead, Footer, seo.ts, color.ts, catalog.ts
      features/{home,timeline,lyrics}/         Astro sections, scripts, the two islands
      styles/globals.css
    tests/                          bun tests for pure logic only
  content/                          gitignored checkout of ado-fan-fixtures
  scripts/{pull-content.ts,check-site.ts,check-urls.ts}
  tools/anti-slop/                  five local lint rules, tracked
  docs/migration/                   baseline, url list, lint waivers, deploy notes
  .claude/skills/ oxlint.config.ts oxfmt.config.ts tsconfig.base.json
  CLAUDE.md DESIGN.md skills-lock.json package.json
```

---

### Task 0: Branch, baseline and old URL list

**Files:**

- Create: `docs/migration/baseline.md`, `docs/migration/baseline-sitemap.xml`
- Commit also: the spec and this plan (untracked today)

**Interfaces:**

- Produces: `baseline.md` (per-route bundle size, Lighthouse mobile scores for `/`, `/lyrics`, `/lyrics/usseewa`) read by Task 20; `baseline-sitemap.xml` read by Task 19.

- [ ] **Step 1: Rename the branch.** `git branch -m feat/keystatic feat/astro-migration`. Verify: `git branch --show-current` prints `feat/astro-migration`.
- [ ] **Step 2: Save the live sitemap.** `curl -sf https://ado.fan/sitemap.xml -o docs/migration/baseline-sitemap.xml`. Verify: `grep -c "<loc>" docs/migration/baseline-sitemap.xml` prints 108 (home, `/lyrics/`, 106 songs). Record the real number if it differs.
- [ ] **Step 3: Record bundle size.** Run `bun run build` in the repo root (current app, env from `.env`). Copy the route table (size and First Load JS per route) into `baseline.md`.
- [ ] **Step 4: Record Lighthouse.** For each of `https://ado.fan/`, `/lyrics`, `/lyrics/usseewa`: `bunx lighthouse <url> --form-factor=mobile --only-categories=performance,accessibility,seo --output=json --quiet`. Put scores, LCP, TBT and CLS in `baseline.md`, with the date.
- [ ] **Step 5: Commit.**

```bash
git add docs/migration docs/superpowers
git commit -m "docs: add Astro migration spec, plan and baseline"
```

---

### Task 1: Workspace split (pure move)

**Files:**

- Move whole current app into `apps/admin/`: `admin app features prisma server shared styles types public components.json next.config.ts postcss.config.mjs prisma.config.ts proxy.ts sample.env tsconfig.json vercel.json package.json`
- Create: `package.json` (root, workspaces only)
- Delete: `.gitmodules`, the `prisma/fixtures` gitlink, the empty scaffold directories (Finding 3)

**Interfaces:**

- Produces: `apps/admin` builds and typechecks exactly as before; root has `workspaces: ["apps/*"]`. Nothing else is edited in this task so history stays traceable.

- [ ] **Step 1: Precondition, content repo clean.** `git -C prisma/fixtures status --short | wc -l` must print `0`. Today it prints 130. If not 0, stop and tell the owner to commit and push (or discard) those edits in the content repo. Never discard them yourself.
- [ ] **Step 2: Precondition, nothing unpushed.** `git -C prisma/fixtures branch -r --contains HEAD` must list `origin/main`. If not, stop.
- [ ] **Step 3: Park the owner's edits.** `git stash push -m owner-wip-lint .gitignore oxlint.config.ts`. Task 4 supersedes both files.
- [ ] **Step 4: Remove empty scaffolding.** `rmdir content/blog content/concerts content "app/blog/[slug]" app/blog "app/concerts/[slug]" app/concerts features/content`. `rmdir` fails on a non-empty directory, which is the safety.
- [ ] **Step 5: Remove the submodule.** `git submodule deinit -f prisma/fixtures && git rm -f prisma/fixtures && rm -rf .git/modules/prisma/fixtures`. Verify `.gitmodules` no longer exists (`git rm -f .gitmodules` if an empty file remains).
- [ ] **Step 6: Move the app.** `mkdir apps` then `mkdir apps/admin` and `git mv` every path listed under Files into it. `mv .env apps/admin/.env`. `rm -rf .next next-env.d.ts tsconfig.tsbuildinfo`.
- [ ] **Step 7: Root manifest.** Create `package.json` with `name: "ado-fan"`, `private: true`, `type: "module"`, `workspaces: ["apps/*"]`. Run `bun install`.
- [ ] **Step 8: Verify.** `bun run --cwd apps/admin build` exits 0. `bunx tsc --noEmit -p apps/admin` exits 0. `git add -A apps package.json` (the submodule and `.gitmodules` removals are already staged), then `git diff --cached -M --stat | tail -1` shows renames, and `git diff --cached -M --diff-filter=M --name-only` lists nothing under `apps/`.
- [ ] **Step 9: Commit.** `git commit -m "refactor: move current app into apps/admin and drop the fixtures submodule"`

---

### Task 2: `scripts/pull-content.ts`

**Files:**

- Create: `scripts/pull-content.ts`, `scripts/pull-content.test.ts`, `sample.env` (root)
- Modify: `package.json` (root) add script `"content:pull": "bun scripts/pull-content.ts"`

**Interfaces:**

- Produces: `contentGit(env: { CONTENT_REPO?: string; CONTENT_BRANCH?: string; CONTENT_TOKEN?: string }): { url: string; branch: string; args: string[] }`. `args` are leading git arguments (empty without a token). Default repo `ilyvsc/ado-fan-fixtures`, default branch `main`. The script clones into `content/` (shallow, `--branch`) or runs `git -C content pull --ff-only`, then exits non-zero on any git failure. `apps/landing` `prebuild` and the admin seed call `bun scripts/pull-content.ts`.

- [ ] **Step 1: Write the failing tests** in `scripts/pull-content.test.ts`:

```ts
import { expect, test } from "bun:test";

import { contentGit } from "./pull-content";

test("token adds an auth header and keeps the remote url clean", () => {
  const g = contentGit({ CONTENT_TOKEN: "t0k" });
  expect(g.url).toBe("https://github.com/ilyvsc/ado-fan-fixtures.git");
  expect(g.url).not.toContain("t0k");
  expect(g.args.join(" ")).toContain(
    `AUTHORIZATION: basic ${btoa("x-access-token:t0k")}`,
  );
});
test("no token uses ssh and no extra args", () => {
  const g = contentGit({});
  expect(g.url).toBe("git@github.com:ilyvsc/ado-fan-fixtures.git");
  expect(g.args).toEqual([]);
});
test("repo and branch come from the environment", () => {
  const g = contentGit({ CONTENT_REPO: "a/b", CONTENT_BRANCH: "develop" });
  expect(g.url).toBe("git@github.com:a/b.git");
  expect(g.branch).toBe("develop");
});
test("branch defaults to main", () => {
  expect(contentGit({}).branch).toBe("main");
});
```

- [ ] **Step 2: Run, expect FAIL.** `bun test scripts/pull-content.test.ts` fails with a module-not-found error.
- [ ] **Step 3: Implement `contentGit` and the runner** in `scripts/pull-content.ts` (about 15 lines, `git` only). The token goes in `-c http.extraheader=AUTHORIZATION: basic <base64>` so it never lands in `content/.git/config` or the build cache. Run the git part only when the file is the entry point (`import.meta.main`).
- [ ] **Step 4: Run, expect PASS.** `bun test scripts/pull-content.test.ts`.
- [ ] **Step 5: Smoke test locally.** `bun run content:pull`. Verify `ls content/songs | wc -l` prints 3 and `ls content/albums` lists 3 files. Run it again to cover the `pull --ff-only` path.
- [ ] **Step 6: Document env.** `sample.env` lists `CONTENT_REPO`, `CONTENT_BRANCH`, `CONTENT_TOKEN` (comment-free, empty values).
- [ ] **Step 7: Commit.** `git add scripts package.json sample.env && git commit -m "feat: add pull-content script for the private content repo"`

---

### Task 3: Admin writes into the content repo layout (gated)

**Gate, do not start until the owner answers:** what is `GITHUB_SYNC_REPO` in the deployed admin env?

- It is the content repo: continue below.
- It is this app repo: stop. The sync commits `prisma/fixtures/...` into a repo where that path is now empty; escalate to the owner, the publishing model needs a decision.

**Files:**

- Modify: `apps/admin/server/db/export/serialize-fixtures.ts:45-46`
- Create: `apps/admin/server/db/export/serialize-fixtures.test.ts`
- Modify: `apps/admin/prisma/seed.ts:206`

**Interfaces:**

- Consumes: `songFixtureFiles(song, lyrics, opts)` and `FixtureFile = { path: string; content: string }` as they exist.
- Produces: file paths relative to the content repo root (`songs/<id>/meta.json`, `albums/<id>.json`). Task 10 reads both flat and grouped layouts.

- [ ] **Step 1: Write the failing test.** `songFixtureFiles` for a song `x` yields `meta.json` at exactly `songs/x/meta.json`, and `description.md` at `songs/x/description.md` when the description is non-blank; a lyric yields `songs/x/lyrics/en.md`.
- [ ] **Step 2: Run, expect FAIL** (paths still start with `prisma/fixtures/`). `bun test apps/admin/server/db/export`.
- [ ] **Step 3: Change `SONG_DIR` to `"songs"` and `ALBUM_DIR` to `"albums"`.** Point the seed at `join(import.meta.dirname, "../../../content")` after running `bun scripts/pull-content.ts` (replace the `prisma/fixtures` join).
- [ ] **Step 4: Run, expect PASS.** Then `bun run --cwd apps/admin build`.
- [ ] **Step 5: Layout decision to the owner.** The committed content is `songs/<group>/<id>/`; the exporter writes flat `songs/<id>/`. State both in the PR so the owner chooses: flatten the content repo, or leave both (landing accepts both, duplicates fail the build).
- [ ] **Step 6: Commit.** `git add apps/admin && git commit -m "fix(admin): export fixtures relative to the content repo root"`

---

### Task 4: Lint and format (trimmed plugin, Cloudflare config)

**Files:**

- Modify: `oxlint.config.ts`, `oxfmt.config.ts`, `tools/anti-slop/index.ts`, `.gitignore`
- Delete: the 10 rule files that `@cloudflare/oxlint-config` already covers and their tests; unused helpers under `tools/anti-slop/shared` and `tools/anti-slop/effect`
- Keep: `no-module-mocking`, `no-runtime-typeof`, `no-shape-in-symbol-names`, `no-unknown-parameters`, `require-safety-comment-for-type-assertion` (rule files plus tests)
- Create: `docs/migration/lint-waivers.md`

**Interfaces:**

- Produces: root `bun run lint` (`oxlint --deny-warnings .`) and `bun run format`; `jsPlugins` entry `{ name: "anti-slop", specifier: "./tools/anti-slop/index.ts" }`.

- [ ] **Step 1: Delete the overlap.** Remove rules `no-chained-type-assertions`, `no-conditional-empty-object-spread`, `no-known-value-widening`, `no-object-parameters`, `no-reflect-apply`, `no-reflect-get`, `no-unknown-returns`, `no-unknown-type-aliases`, `no-unsafe-dictionary-type`, `no-widen-then-assert` with their `.test.ts`. Delete `tools/anti-slop/effect` and any `shared` helper no remaining rule imports. Reduce `index.ts` to export the five.
- [ ] **Step 2: Verify the plugin still works.** `bun test tools` passes.
- [ ] **Step 3: Rewrite `oxlint.config.ts`.** `extends: [cloudflare]`, `env: cloudflare.env`, `ignorePatterns` of `cloudflare.ignorePatterns` plus `.astro/**`, `.claude/**`, `.vercel/**`, `dist/**`, `.next/**`, `content/**`, `apps/admin/prisma/generated/**`; keep `options: { typeAware: true, typeCheck: true }`, `typescript/no-floating-promises` and `typescript/no-misused-promises` as `error`; `jsPlugins` with the five rules at the owner's severities (`no-runtime-typeof` warn, `require-safety-comment-for-type-assertion` off, the rest error); an `*.astro` override with global `Astro: "readonly"`.
- [ ] **Step 4: Rewrite `oxfmt.config.ts`.** Keep every current setting; point `sortTailwindcss.stylesheet` at `./apps/landing/src/styles/globals.css` and add ignore patterns `.astro/**`, `.claude/**`, `.vercel/**`, `dist/**`, `content/**`, `docs/migration/baseline-sitemap.xml`.
- [ ] **Step 5: Un-ignore the plugin.** In `.gitignore` remove `/tools` (the owner's stashed line), add `.astro/`, `dist/`, `content/`, `.vercel`. Run `git stash show -p stash@{0}` to confirm the stash holds only those two superseded edits, then `git stash drop`.
- [ ] **Step 6: Run the linter and triage.** `bunx oxlint --deny-warnings .`. Fix findings in `tools/`, `scripts/`, `apps/landing`. Findings in `apps/admin` from newly enabled Cloudflare rules go into an `overrides` entry for `files: ["apps/admin/**"]` that turns off exactly those rule ids, each listed with its count in `docs/migration/lint-waivers.md`. No admin source edits in this task.
- [ ] **Step 7: Format.** `bunx oxfmt .` then `bunx oxfmt --check .` exits 0.
- [ ] **Step 8: Commit.** `git add oxlint.config.ts oxfmt.config.ts tools .gitignore docs/migration && git commit -m "chore(lint): extend the Cloudflare config and trim the local plugin to five rules"`

---

### Task 5: Root scripts, base tsconfig, editorconfig, CI

**Files:**

- Modify: `package.json` (root), `.github/workflows/ci.yml`, `.github/workflows/deploy-migrations.yml`, `apps/admin/package.json`, `apps/admin/tsconfig.json`
- Create: `tsconfig.base.json`

**Interfaces:**

- Produces: root scripts `typecheck`, `test`, `lint`, `format`, `check`, `content:pull`, `dev:landing`, `dev:admin`; admin script `typecheck: tsc --noEmit` and `db:deploy: prisma migrate deploy`. `check` is:
  `bun run content:pull && bun run --cwd apps/landing sync && oxfmt --check . && oxlint --deny-warnings . && bun run typecheck && bun run test && bun run --cwd apps/landing build && bun scripts/check-site.ts`
- `test` is `bun test apps/landing/tests scripts tools`.

- [ ] **Step 1: `tsconfig.base.json`** with the strict options the repo has today: `strict`, `noImplicitAny`, `strictFunctionTypes`, `noUncheckedIndexedAccess`, `useUnknownInCatchVariables`, `target ES2023`, `moduleResolution bundler`, `resolveJsonModule`, `isolatedModules`, `skipLibCheck`, `noEmit`. `apps/admin/tsconfig.json` extends it and keeps its own `paths`, `plugins` and `include`.
- [ ] **Step 2: Root manifest.** Add the scripts above and devDependencies `@cloudflare/oxlint-config ^0.2.0`, `@oxlint/plugins ^1.95.0`, `oxlint ^1.95.0`, `oxlint-tsgolint`, `oxfmt ^0.80.0`, `typescript ^6.0.3`, `@types/bun`, `@types/node`; remove the same names from `apps/admin/package.json` devDependencies. `bun install`.
- [ ] **Step 3: Rewrite `ci.yml`.** Steps: checkout, setup-node 24, setup-bun, `bun install`, `bun run check`. Env `CONTENT_TOKEN` from the repo secret, `DATABASE_URL` and `NEXT_PUBLIC_CDN_URL` for the admin typecheck and build. Remove the `eslint` and `prettier` steps.
- [ ] **Step 4: Update `deploy-migrations.yml`.** Trigger path `apps/admin/prisma/migrations/**`, add `working-directory: apps/admin` to the migration and generate steps.
- [ ] **Step 5: Verify what exists so far.** `bun run lint` and `bun run test` exit 0. `bun run typecheck` is expected to fail until Task 7 adds the landing script; run `bun run --cwd apps/admin typecheck` to confirm admin passes.
- [ ] **Step 6: Commit.** `git add package.json tsconfig.base.json .github apps/admin && git commit -m "chore: add root check pipeline, base tsconfig and CI"`

---

### Task 6: Skills, DESIGN.md and CLAUDE.md files

**Files:**

- Create: `.claude/skills/{antislop,antislop-code,antislop-copywriting,antislop-human,antislop-layoutmobile,antislop-ui,hallmark}/` (copied from `/home/fx/Projects/cloudflextech/.claude/skills/`), `skills-lock.json`, `DESIGN.md`, `apps/landing/CLAUDE.md`, `apps/admin/CLAUDE.md`
- Modify: `CLAUDE.md` (root)
- Delete: `.claude/skills/gsap-react`

**Interfaces:**

- Produces: `DESIGN.md` consumed by Task 20 (`sloplint`); the three `CLAUDE.md` files consumed by every later task.

- [ ] **Step 1: Copy skills.** `cp -r` the seven skill directories and `cp skills-lock.json` from `cloudflextech`. Verify `grep -c '"source"' skills-lock.json` prints 7. `git rm -r .claude/skills/gsap-react`.
- [ ] **Step 2: Write `DESIGN.md`** by running the hallmark pre-flight in record-only mode: capture today's tokens from `apps/admin/styles/globals.css` (colour variables, the default theme plus the four song themes `shoka`, `himawari`, `uta` and `sakura-biyori-time-machine`, dark mode, the font stack, breakpoints `xs 420px` to `4xl 2560px`). No redesign.
- [ ] **Step 3: Root `CLAUDE.md`.** Keep the hard rules, CSS rules, theme-colour rules and skill list. Remove the whole Lingui section. Replace the stack list with the two apps, and scope the Next, React and better-auth skills to `apps/admin`. State: process rules, CSS rules, skills loaded per task (caveman, ponytail, antislop set, hallmark for new surfaces), the `bun run check` gate, never cross-import.
- [ ] **Step 4: `apps/landing/CLAUDE.md`.** Astro rules, island policy (two islands, each new hydration directive needs a written reason), SEO checklist from the spec, dictionary rule, folder conventions (`src/features/<domain>`, `src/shared`, `src/pages` routing only).
- [ ] **Step 5: `apps/admin/CLAUDE.md`.** Move today's Next, React 19, Prisma and better-auth guidance here, including the existing `@/` alias table.
- [ ] **Step 6: Verify.** `grep -ril lingui CLAUDE.md apps/*/CLAUDE.md package.json apps/*/package.json` prints nothing. `bunx oxfmt --check CLAUDE.md DESIGN.md apps/*/CLAUDE.md` exits 0.
- [ ] **Step 7: Commit.** `git add .claude skills-lock.json DESIGN.md CLAUDE.md apps/*/CLAUDE.md && git commit -m "docs: add antislop and hallmark skills, DESIGN.md and per-app guidance"`

---

### Task 7: Landing shell

**Files:**

- Create: `apps/landing/{package.json,astro.config.mjs,tsconfig.json,.env.example}`, `apps/landing/src/styles/globals.css`, `apps/landing/src/layouts/Base.astro`, `apps/landing/public/favicon/` (copy of `apps/admin/public/favicon`), `scripts/landing-deps.test.ts`
- Create fonts: `apps/landing/src/styles/fonts/gambarino/` (copy of the two `Gambarino-Regular` files)

**Interfaces:**

- Produces: `Base.astro` props `{ bodyClass?: string }` with a default slot and a named `head` slot (Task 8 changes the props to `{ head: HeadMeta; bodyClass?: string }`). Scripts: `dev`, `prebuild` (`bun ../../scripts/pull-content.ts`), `build` (`astro build`), `preview`, `sync` (`astro sync`), `typecheck` (`astro check`). Env `PUBLIC_CDN_URL=https://r2.ado.fan`. Aliases `@/*` to `src/*`. `scripts/landing-deps.test.ts` fails if `apps/landing/package.json` lists any dependency from the "Never" list in Global Constraints.

- [ ] **Step 1: `package.json`** with only the allowed dependencies, plus devDependencies `@astrojs/check`, `@tailwindcss/vite`, `@types/react`, `@types/react-dom`, `typescript`. Add `bun install` at the root.
- [ ] **Step 2: `astro.config.mjs`.** `site: "https://ado.fan"`, `output: "static"`, `trailingSlash: "ignore"`, `integrations: [react()]`, the Tailwind vite plugin, and `fonts` for Inter, Noto Sans JP and Noto Serif JP with `fontProviders.google()` (`cssVariable` names `--font-inter`, `--font-jp-sans`, `--font-jp-serif`, matching `globals.css`). Gambarino as `--font-gambarino` through the local provider: confirm the syntax with ctx7 first; if it does not work, use a plain `@font-face` in `globals.css` (spec fallback).
- [ ] **Step 3: `globals.css`.** Copy `apps/admin/styles/globals.css`. Remove any `tw-animate-css` import (landing must not depend on it; replace used `animate-in` utilities in Tasks 12 to 17). Keep `@custom-variant dark`, the theme blocks, `:lang(ja)` and `html { overflow-anchor: none }`. Ensure `html, body { overflow-x: clip }`, `:focus-visible` outline and a `prefers-reduced-motion` block exist.
- [ ] **Step 4: `Base.astro`.** `<html lang="en">`, head from `HeadMeta`, an `is:inline` script that reads `localStorage` and sets the `dark` class and `data-theme` on `<html>` before paint (default light, no flash), the `inject()` call from `@vercel/analytics` in a module script, `<slot />`. The footer is added in Task 12.
- [ ] **Step 5: Dependency gate.** Write `scripts/landing-deps.test.ts` listing the "Never" names from Global Constraints and asserting none appear in `dependencies` or `devDependencies` of `apps/landing/package.json`. `bun test scripts/landing-deps.test.ts` passes.
- [ ] **Step 6: Verify.** `bun run --cwd apps/landing sync` and `bun run --cwd apps/landing typecheck` exit 0. (There is no page yet, so no build until Task 9.)
- [ ] **Step 7: Commit.** `git add apps/landing scripts package.json && git commit -m "feat(landing): add Astro shell with Tailwind, fonts and base layout"`

---

### Task 8: SEO head builder

**Files:**

- Create: `apps/landing/src/shared/lib/seo.ts`, `apps/landing/src/shared/components/PageHead.astro`, `apps/landing/tests/seo.test.ts`
- Modify: `apps/landing/src/layouts/Base.astro` (render `PageHead`)

**Interfaces:**

- Produces:
  - `songTitle(song: { title: { english: string; japanese: string } }): string` returns `"English (Japanese)"`, or just English when Japanese is empty.
  - `songDescription(song: { title: { english: string; japanese: string }; releaseDate: string; description?: string }): string` always 70 to 160 characters.
  - `interface HeadMeta { title: string; description: string; path: string; image?: string; type?: "website" | "article"; jsonLd?: object; alternates?: { hreflang: string; href: string }[] }`
  - `pageTitle(title: string): string` returns `"<title> - ado.fan"`, and the site default `"ado.fan - A Fan Tribute to Ado"` when the title is empty.
- Consumes: `SEO_BASE_URL = "https://ado.fan"` (define here).

- [ ] **Step 1: Write failing tests** in `apps/landing/tests/seo.test.ts`:

```ts
test("japanese title in parentheses", () => {
  expect(
    songTitle({ title: { english: "Usseewa", japanese: "うっせぇわ" } }),
  ).toBe("Usseewa (うっせぇわ)");
});
test("empty japanese title has no parentheses", () => {
  expect(
    songTitle({ title: { english: "Aishite Aishite Aishite", japanese: "" } }),
  ).toBe("Aishite Aishite Aishite");
});
test("fallback description is 70 to 160 for the shortest and longest titles", () => {
  for (const english of [
    "Zero",
    "Sakura Biyori and Time Machine and a very long extra subtitle here",
  ]) {
    const d = songDescription({
      title: { english, japanese: "" },
      releaseDate: "2021-08-13",
    });
    expect(d.length).toBeGreaterThanOrEqual(70);
    expect(d.length).toBeLessThanOrEqual(160);
  }
});
test("a long description.md is cut to 160 on a word boundary", () => {
  const d = songDescription({
    title: { english: "A", japanese: "" },
    releaseDate: "2021-08-13",
    description: "word ".repeat(100).trim(),
  });
  expect(d.length).toBeLessThanOrEqual(160);
  expect(d.endsWith("wor")).toBe(false);
});
test("page title uses the template", () => {
  expect(pageTitle("Ado Song Lyrics - Browse All Songs")).toBe(
    "Ado Song Lyrics - Browse All Songs - ado.fan",
  );
});
```

- [ ] **Step 2: Run, expect FAIL.** `bun test apps/landing/tests/seo.test.ts`.
- [ ] **Step 3: Implement `seo.ts`.** Fallback description reads `Read <english> lyrics by Ado in Japanese, English, and romaji. Released <Month YYYY>.` and is padded or truncated to the bounds; a `description.md` value takes its first paragraph, cut at a word boundary. Titles for song pages are `${songTitle} Lyrics`, then `pageTitle`; if the result exceeds 65 characters drop the Japanese part.
- [ ] **Step 4: `PageHead.astro`** renders title, description, canonical (`SEO_BASE_URL + path`), Open Graph, Twitter, `alternates` as `rel="alternate" hreflang`, and `jsonLd` as `application/ld+json`. Same OG and Twitter fields as the current Next metadata.
- [ ] **Step 5: Run, expect PASS.** `bun test apps/landing/tests/seo.test.ts` and `bun run --cwd apps/landing typecheck`.
- [ ] **Step 6: Commit.** `git add apps/landing && git commit -m "feat(landing): add SEO head builder and PageHead"`

---

### Task 9: i18n dictionary, colour helper and asset helper

**Files:**

- Create: `apps/landing/src/i18n/ui/en.ts`, `apps/landing/src/i18n/index.ts`, `apps/landing/src/i18n/types.ts`, `apps/landing/src/shared/lib/color.ts`, `apps/landing/src/shared/lib/assets.ts`, `apps/landing/tests/{i18n,color,assets}.test.ts`

**Interfaces:**

- Produces:
  - `type UiLocale = "en"`; `type LyricsLanguage = string` (free key from the lyrics file name); `lyricsLanguageLabel(code: string): string` (`en` English, `ja` 日本語, `romaji` Romaji, otherwise the code).
  - `en` (a `const` object) and `t(key: keyof typeof en): string`; `plural(count: number, forms: { one: string; other: string }): string` using `Intl.PluralRules`. Task 9's `404.astro` is the first consumer.
  - `getContrastColor(hex: string): "white" | "black"` and `getThemeSurface(hex: string): string` copied from `apps/admin/shared/lib/color.ts` without the JSDoc; new `themeStyle(color: string | undefined): Record<string, string> | undefined` returning `undefined` for empty or non-six-digit input, otherwise `{ "--theme-surface": getThemeSurface(c), "--theme-contrast": getContrastColor(c) }`.
  - `assetUrl(path: string): string`: prefixes `PUBLIC_CDN_URL`, adds a leading slash when missing, appends `.webp` exactly as the seed's `resolveCoverArt` does; empty input returns `""`.

- [ ] **Step 1: Write failing tests.**

```ts
test("t returns the dictionary value", () => {
  expect(t("notFoundTitle")).toBe(en.notFoundTitle);
});
test("plural picks one and other", () => {
  expect(plural(1, { one: "1 song", other: "songs" })).toBe("1 song");
  expect(plural(5, { one: "1 song", other: "songs" })).toBe("songs");
});
test("lyricsLanguageLabel", () => {
  expect(lyricsLanguageLabel("romaji")).toBe("Romaji");
  expect(lyricsLanguageLabel("fr")).toBe("fr");
});
test("themeStyle ignores empty and invalid colours", () => {
  expect(themeStyle("")).toBeUndefined();
  expect(themeStyle("nope")).toBeUndefined();
  expect(themeStyle("#EE948F")?.["--theme-contrast"]).toBe("black");
});
test("getContrastColor extremes", () => {
  expect(getContrastColor("#FFFFFF")).toBe("black");
  expect(getContrastColor("#000000")).toBe("white");
});
test("assetUrl", () => {
  expect(assetUrl("songs/zero")).toBe("https://r2.ado.fan/songs/zero.webp");
  expect(assetUrl("/songs/zero")).toBe("https://r2.ado.fan/songs/zero.webp");
  expect(assetUrl("")).toBe("");
});
```

- [ ] **Step 2: Run, expect FAIL.** `bun test apps/landing/tests`.
- [ ] **Step 3: Implement.** `en.ts` starts with `notFoundTitle`, `notFoundBody` and `backHome`, and every later task adds the keys its components use; a missing key is a type error because `t` takes `keyof typeof en`. Copy `color.ts` and add `themeStyle`. `assets.ts` reads `import.meta.env.PUBLIC_CDN_URL` with a fallback to `https://r2.ado.fan` when run under bun (`process.env` is not defined for Vite, so read both).
- [ ] **Step 4: Create `apps/landing/src/pages/404.astro`** with one `h1`, a link home, the `notFoundTitle`, `notFoundBody` and `backHome` copy through `t`, rendered with `Base.astro` and a `HeadMeta`.
- [ ] **Step 5: Run, expect PASS.** `bun test apps/landing/tests`, `bun run --cwd apps/landing typecheck`, then `bun run --cwd apps/landing build` exits 0 and `apps/landing/dist/404.html` exists.
- [ ] **Step 6: Commit.** `git add apps/landing && git commit -m "feat(landing): add typed UI dictionary, colour and asset helpers"`

---

### Task 10: Content schemas, collections and catalog

**Files:**

- Create: `apps/landing/src/shared/schemas/{content,credits,externalLinks}.ts`, `apps/landing/src/content.config.ts`, `apps/landing/src/shared/lib/catalog.ts`, `apps/landing/src/shared/lib/content.ts`, `apps/landing/src/types/{song,album,lyrics,timeline}.ts` (copies of `apps/admin/types/*`; `song.ts` drops the Prisma `SongSeedInput`, `lyrics.ts` uses `lyricsLanguageLabel` from Task 9 instead of `Locale`), `apps/landing/tests/{content-schema,catalog}.test.ts`

**Interfaces:**

- Produces (schemas, `z` from `astro/zod`, no `astro:content` import so bun can load them):
  - `songMetaSchema` (`id` non-empty; `title.english` non-empty; `title.japanese` default `""`; `length`, `releaseDate`; `youtubeId`, `nicoId`, `coverArt`, `themeColor` each optional and empty string treated as absent; optional `credits`, `externalLinks` using the copied schemas)
  - `lyricsFrontmatterSchema` (`language`, `songId` required, `translator` optional)
  - `albumSchema` (`id`, `titleEnglish`, `titleJapanese` default `""`, `releaseDate`, `type` string, `coverArt`, `tracks: { songId; trackNumber; isBonusTrack? }[]`, optional `externalLinks`, `credits`)
- Produces (catalog, pure, in `catalog.ts`):
  - `assertUniqueSongIds(entries: { id: string; source: string }[]): void` throws `Duplicate song id "<id>": <source>, <source>`
  - `assertLyricsOwners(songIds: ReadonlySet<string>, lyrics: { songId: string; source: string }[]): void` throws `Lyrics file <source> names unknown song "<id>"`
  - `resolveAlbumTracks(album: AlbumInput, songsById: ReadonlyMap<string, SongListItem>): { album: Album; dropped: string[] }` drops tracks naming unknown songs and reports their ids
  - `toLyricLines(body: string): string[]` trims, splits on `\n`, keeps section markers like `[Intro]` as their own lines
  - `relatedAlbumSongs(songId: string, albums: Album[]): SongListItem[]`, `recommendedSongs(songs: SongListItem[], limit: number): SongListItem[]` ported from `apps/admin/server/db/queries/songs/recommendations.ts` and `RelatedAlbumSongs.tsx`
  - `timelineSongs(songs: Song[], config: readonly string[], year: number): TimelineGroups[]` ported from `getTimelineSongs` with `year` passed in
- Produces (`content.ts`): `getSongs(): Promise<Song[]>`, `getSong(id: string): Promise<Song | undefined>`, `getAlbums(): Promise<Album[]>`, `getLyrics(songId: string): Promise<LyricsEntry[]>` over `getCollection`, running the two asserts.
- Collections in `content.config.ts` (verify the `glob` loader options with ctx7): `songs` (`songs/**/meta.json`, id from `data.id`), `descriptions` (`songs/**/description.md`, id from the parent folder), `lyrics` (`songs/**/lyrics/*.md`, id `<songId>/<language>`), `albums` (`albums/*.json`), all with `base: "../../content"`.

- [ ] **Step 1: Write failing tests.**

```ts
test("meta accepts empty strings as absent", () => {
  const m = songMetaSchema.parse({
    id: "aishite",
    title: { english: "A", japanese: "" },
    length: "4:18",
    releaseDate: "2023-12-12",
    youtubeId: "U8B",
    nicoId: "",
    coverArt: "albums/utattemita",
    themeColor: "",
  });
  expect(m.nicoId).toBeUndefined();
  expect(m.themeColor).toBeUndefined();
});
test("meta without id is rejected", () => {
  expect(songMetaSchema.safeParse({ title: { english: "A" } }).success).toBe(
    false,
  );
});
test("lyrics frontmatter needs language and songId", () => {
  expect(lyricsFrontmatterSchema.safeParse({ language: "en" }).success).toBe(
    false,
  );
});
test("duplicate ids fail with both paths", () => {
  expect(() =>
    assertUniqueSongIds([
      { id: "x", source: "songs/originals/x/meta.json" },
      { id: "x", source: "songs/x/meta.json" },
    ]),
  ).toThrow(
    'Duplicate song id "x": songs/originals/x/meta.json, songs/x/meta.json',
  );
});
test("orphan lyrics fail with the file path", () => {
  expect(() =>
    assertLyricsOwners(new Set(["a"]), [
      { songId: "b", source: "songs/b/lyrics/en.md" },
    ]),
  ).toThrow('Lyrics file songs/b/lyrics/en.md names unknown song "b"');
});
test("album tracks naming unknown songs are dropped and reported", () => {
  const r = resolveAlbumTracks(
    albumWith(["a", "ghost"]),
    new Map([["a", listItem("a")]]),
  );
  expect(r.album.tracks.map((t) => t.song.id)).toEqual(["a"]);
  expect(r.dropped).toEqual(["ghost"]);
});
test("toLyricLines keeps section markers", () => {
  expect(toLyricLines("\n[Intro]\nline\n")).toEqual(["[Intro]", "line"]);
});
test("a song with nothing optional builds", () => {
  const s = assembleSong({
    meta: minimalMeta("zero"),
    description: undefined,
    lyrics: [],
  });
  expect(s.id).toBe("zero");
});
```

Define `albumWith`, `listItem`, `minimalMeta` as small helpers at the top of the test file. `assembleSong(input: { meta: SongMeta; description?: string; lyrics: LyricsEntry[] }): Song` is part of the catalog interface.

- [ ] **Step 2: Run, expect FAIL.** `bun test apps/landing/tests`.
- [ ] **Step 3: Implement** schemas (copy `credits.ts` and `externalLinks.ts` from `apps/admin/shared/schemas`, swapping the zod import), catalog functions and `content.ts`. Run `bun run content:pull` first so the real files exist.
- [ ] **Step 4: Prove the schema on the real content.** `bun run --cwd apps/landing sync` exits 0 (this runs the loaders and validates all 106 songs and 3 albums). Break one `meta.json` locally (remove `id`), confirm the error names the file path, then restore it.
- [ ] **Step 5: Run, expect PASS.** `bun test apps/landing/tests` and `bun run --cwd apps/landing typecheck`.
- [ ] **Step 6: Commit.** `git add apps/landing && git commit -m "feat(landing): validate content with collections and add the catalog"`

---

### Task 11: Search index and matching

**Files:**

- Create: `apps/landing/src/features/lyrics/search/search.ts`, `apps/landing/src/pages/search/index.json.ts`, `apps/landing/tests/search.test.ts`

**Interfaces:**

- Consumes: `SongListItem` (Task 10), `getSongs` (Task 10).
- Produces:
  - `buildSearchIndex(songs: SongListItem[]): SongListItem[]` sorted by title (matches today's default).
  - `searchSongs(index: SongListItem[], query: string): SongListItem[]`: case-insensitive substring match on `title.english` or `title.japanese`; a blank or whitespace query returns `[]` (parity with `searchSongsByTitle`).
  - `GET /search/index.json` emits `buildSearchIndex(await getSongs())` (the island uses props today; the endpoint is the spec's index and stays for later use).

- [ ] **Step 1: Write failing tests.** `searchSongs(index, "usseewa")` finds the song by English title; `searchSongs(index, "うっせぇわ")` finds it by Japanese title; `"  "` and `""` return `[]`; `"USSEEWA"` matches; a query with no match returns `[]`; songs with empty `japanese` never match on the empty string.
- [ ] **Step 2: Run, expect FAIL.** `bun test apps/landing/tests/search.test.ts`.
- [ ] **Step 3: Implement** the two functions and the endpoint file (`export const GET`, static JSON response).
- [ ] **Step 4: Run, expect PASS,** then `bun run --cwd apps/landing build` and verify `dist/search/index.json` parses with 106 entries (`bun -e 'console.log(JSON.parse(await Bun.file("apps/landing/dist/search/index.json").text()).length)'` prints 106).
- [ ] **Step 5: Commit.** `git add apps/landing && git commit -m "feat(landing): build the search index and matching"`

---

### Task 12: Site chrome (footer and theme controls)

**Files:**

- Create: `apps/landing/src/shared/components/{Footer,ThemeButton,ThemeSelector}.astro`, `apps/landing/src/shared/lib/github.ts`, `apps/landing/src/shared/lib/social-links.ts`, `apps/landing/src/scripts/theme.ts`, `apps/landing/tests/github.test.ts`
- Modify: `apps/landing/src/layouts/Base.astro` (render `Footer`), `apps/landing/src/i18n/ui/en.ts`

**Interfaces:**

- Produces: `getGitHubFooterData(fetchImpl: typeof fetch = fetch): Promise<GitHubData>` with `GitHubData = { stats: GitHubRepoStats | null; contributors: GitHubContributor[] }`, ported from `apps/admin/shared/lib/github.ts` without `next: { revalidate }`; it never throws. `src/scripts/theme.ts` exports `applyTheme(id: string, dark: boolean): void` and wires the `ThemeButton` and `ThemeSelector` click handlers. The theme ids are the ones in `apps/admin/shared/constants/themes.ts`.

- [ ] **Step 1: Write failing tests** in `github.test.ts` with an injected fetch: (a) a rejecting fetch returns `{ stats: null, contributors: [] }`; (b) a 403 response returns the same; (c) a valid repo and contributors payload maps to `stats.stars`, `forks`, `openIssuesAndPullRequests`, and drops contributors missing `login`, `avatar_url` or `html_url`.
- [ ] **Step 2: Run, expect FAIL.** `bun test apps/landing/tests/github.test.ts`.
- [ ] **Step 3: Implement `github.ts`**, then port `Footer` (421 lines) to Astro, reading `getGitHubFooterData()` at build, and the theme controls to Astro plus `theme.ts` (no `next-themes`, no `SongThemeProvider`). Move the social-link helpers (`shared/lib/socialLinks.tsx`, `shared/hooks/useSocialLinks.tsx`) into `social-links.ts`, rendering brand icons from `@icons-pack/react-simple-icons` as Astro-rendered static React components (no hydration directive). Replace any `animate-in` utility with plain CSS. Copy strings into the dictionary.
- [ ] **Step 4: Run, expect PASS.** `bun test apps/landing/tests/github.test.ts` covers Review Focus 4 (the page builder never sees an exception from `getGitHubFooterData`). Then `bun run --cwd apps/landing build` exits 0.
- [ ] **Step 5: Verify no React ships on a plain page.** `grep -c "astro-island" apps/landing/dist/404.html` prints 0.
- [ ] **Step 6: Commit.** `git add apps/landing && git commit -m "feat(landing): add footer with build-time GitHub data and theme controls"`

---

### Task 13: Song pages (static)

**Files:**

- Create: `apps/landing/src/pages/search/[song]/index.astro`, `apps/landing/src/pages/search/[song]/[lang].astro`, `apps/landing/src/features/lyrics/reader/{SongHeader,SongCredits,RelatedAlbumSongs,SongDescription,LyricsBlock}.astro`, `apps/landing/src/shared/components/{VideoPlayer,ExternalLinks}.astro`

**Interfaces:**

- Consumes: `getSongs`, `getSong`, `getLyrics`, `relatedAlbumSongs` (Task 10), `songTitle`, `songDescription`, `HeadMeta` (Task 8), `themeStyle` (Task 9), `assetUrl`, `lyricsLanguageLabel`.
- Produces: `/search/<song>` renders the header, cover, credits, external links, video, description (Markdown rendered at build), all lyric languages as `<section lang=...>` blocks and related album songs. `/search/<song>/<lang>` is one static page per existing lyrics file, self-canonical, with `rel="alternate" hreflang` to its siblings; the song page links to each. The lyrics-modes island slot is an empty `<div data-lyrics-modes>` until Task 14.
- JSON-LD `MusicRecording` as in `apps/admin/app/(public)/(lyrics)/lyrics/[song_id]/page.tsx` (name, alternateName, by `Person` Ado, description, image).

- [ ] **Step 1: `getStaticPaths`** in both pages from `getSongs()` and `getLyrics()`. `[lang].astro` only emits paths for songs that have that language file (3 pages today).
- [ ] **Step 2: Render guard for sparse songs (Review Focus 1).** Each optional block renders only when its data exists: no empty `h2`, no `<img>` without `coverArt`, no video without ids, no `style` attribute when `themeStyle` is `undefined`. Port `SongLyricsHeader`, `SongCreditsDetails`, `RelatedAlbumSongs`, `VideoPlayer` and `ExternalLinks` as Astro components; `VideoPlayer` keeps the lazy YouTube/Nico embed behavior with a small `<script>`.
- [ ] **Step 3: Verify.** `bun run --cwd apps/landing build` exits 0. `ls apps/landing/dist/search | wc -l` prints 108 (106 song folders, `index.html`, `index.json`; `index.html` exists only once Task 15 lands, so expect 107 until then). `grep -c "<h1" apps/landing/dist/search/zero/index.html` prints 1 (a song with no lyrics, description or theme colour). `test -f apps/landing/dist/search/usseewa/ja/index.html`.
- [ ] **Step 4: Verify the sparse page has no broken parts.** `grep -c 'style=""' apps/landing/dist/search/aishite/index.html` prints 0 and `grep -c "<h2></h2>" ...` prints 0 (`aishite` has an empty `themeColor`, empty `nicoId` and empty `japanese`).
- [ ] **Step 5: Verify static HTML has no React yet.** `grep -c "astro-island" apps/landing/dist/search/zero/index.html` prints 0.
- [ ] **Step 6: Commit.** `git add apps/landing && git commit -m "feat(landing): add static song and per-language pages"`

---

### Task 14: Lyrics modes island, URL state and stored ids

**Files:**

- Create: `apps/landing/src/features/lyrics/reader/{LyricsModes.tsx,url-state.ts}`, `apps/landing/src/features/lyrics/hooks/{stored-ids.ts,useFavorites.ts,useRecentlyViewed.ts}`, `apps/landing/tests/{url-state,stored-ids}.test.ts`
- Modify: `apps/landing/src/pages/search/[song]/index.astro` (mount the island)

**Interfaces:**

- Produces:
  - `parseLyricsUrlState(params: { get(key: string): string | null }, languages: string[]): LyricsUrlState` and `serializeLyricsUrlState(state: LyricsUrlState, base: URLSearchParams): URLSearchParams`, extracted unchanged from `normalize` and the setter in `apps/admin/features/lyrics/reader/hooks/useLyricsUrlState.ts` (params `lang`, `left`, `right`, `mode=lined`).
  - `readIds(raw: string | null, known: ReadonlySet<string>): string[]`: `[]` for `null`, invalid JSON or a non-array; drops non-strings and ids not in `known`.
  - `LyricsModes` React island (`client:visible`): tabs, compare and lined modes ported from `SongLyricsModes.tsx` (502 lines), props `{ languages: { code: string; label: string; lines: string[] }[] }`. React is the reason (real state plus URL sync).
- Consumes: `LyricsEntry`, `toLyricLines` (Task 10).

- [ ] **Step 1: Characterization tests first** in `url-state.test.ts`. Read `normalize` in the current hook and assert the same outputs for: `?lang=ja`, `?left=en&right=romaji`, `?mode=lined`, `?lang=xx` (unknown language falls back), no params, and `left` without `right`. Add the round trip `serialize(parse(p))` equals the normalized params.
- [ ] **Step 2: Write `stored-ids.test.ts`** (Review Focus 5):

```ts
test("null and corrupt JSON give an empty list", () => {
  expect(readIds(null, new Set(["a"]))).toEqual([]);
  expect(readIds("{not json", new Set(["a"]))).toEqual([]);
  expect(readIds('{"a":1}', new Set(["a"]))).toEqual([]);
});
test("unknown and non-string ids are dropped", () => {
  expect(readIds('["a","gone",7,null]', new Set(["a"]))).toEqual(["a"]);
});
```

- [ ] **Step 3: Run, expect FAIL.** `bun test apps/landing/tests`.
- [ ] **Step 4: Implement** `url-state.ts` and `stored-ids.ts`, route `useFavorites` and `useRecentlyViewed` through `readIds`, port `LyricsModes.tsx`, and replace `next/navigation` (`useSearchParams`, `useRouter`, `usePathname`) with `window.location` and `history.replaceState`. The static HTML already contains all languages (Task 13), so the page is readable before and without hydration. Mount it in `[song]/index.astro` with `client:visible` only when the song has at least one lyrics file. Record the hydration reason (real state plus URL sync) in the island list in `apps/landing/CLAUDE.md`.
- [ ] **Step 5: Run, expect PASS.** `bun test apps/landing/tests`, then build.
- [ ] **Step 6: Verify only song pages hydrate.** `grep -c "astro-island" apps/landing/dist/search/usseewa/index.html` is at least 1; `grep -c "astro-island" apps/landing/dist/search/zero/index.html` is 0 (`zero` has no lyrics files, so the island is not mounted).
- [ ] **Step 7: Commit.** `git add apps/landing && git commit -m "feat(landing): add the lyrics modes island with URL state and safe stored ids"`

---

### Task 15: `/search` island

**Files:**

- Create: `apps/landing/src/pages/search/index.astro`, `apps/landing/src/features/lyrics/search/{SearchApp.tsx,components/*.tsx,hooks/*.ts,utils/sort.ts}`, `apps/landing/src/features/lyrics/search/RecommendedSongs.astro`
- Modify: `apps/landing/src/i18n/ui/en.ts`

**Interfaces:**

- Consumes: `buildSearchIndex`, `searchSongs` (Task 11), `readIds` (Task 14), `recommendedSongs` (Task 10), `SongSortOption` (`"az" | "za" | "newest" | "oldest"`).
- Produces: `SearchApp` island (`client:idle`) with props `{ songs: SongListItem[] }`, porting `LyricsSearchPage.tsx` (203 lines), `LyricsNavigation.tsx` (438), `LyricsSongDisplay`, `BrowsePanel`, `AlphabetStrip`, `GridCard`, `ListRow`, `SearchResultsPanel`, `HorizontalSongScroller`, `ScrollToTopButton` and the filter and pagination hooks. `useSongSearch` calls `searchSongs` on the props instead of `/api/songs/search`; `actions.ts` is dropped.

- [ ] **Step 1: Page.** `search/index.astro` passes `buildSearchIndex(await getSongs())` as props and also renders a plain `<ul>` of every song as links inside a `<noscript>` block so crawlers and no-script users get all 106 links, (the hallmark floor: content readable with scripting off), plus the server-rendered island markup. Title `Ado Song Lyrics - Browse All Songs`, same description as today.
- [ ] **Step 2: Port components.** Replace `next/link` with `<a>`, `next/image` with `<img width height loading="lazy">`, `useRouter` and `useSearchParams` with `window.location` and `history`, and shadcn pieces (`Button`, `Skeleton`, `DropdownMenu`) with plain elements or Astro-free React markup styled from the scale. Port the localStorage-backed favorites and recently viewed through `readIds`. Remove the debounce-to-API code. Strings go through `t`.
- [ ] **Step 3: Verify.** `bun run --cwd apps/landing build` exits 0; `grep -c "astro-island" apps/landing/dist/search/index.html` is 1; `grep -o 'href="/search/[a-z0-9-]*"' apps/landing/dist/search/index.html | sort -u | wc -l` prints at least 106.
- [ ] **Step 4: Verify the island's JS budget.** Record gzip size of the `/search` island chunks in `docs/migration/baseline.md` under "after". If it exceeds the baseline First Load JS for `/lyrics`, note it for Task 20 (Preact compat is the spec's upgrade).
- [ ] **Step 5: Commit.** `git add apps/landing && git commit -m "feat(landing): add the search island over the build-time index"`

---

### Task 16: Home page, static sections

**Files:**

- Create: `apps/landing/src/pages/index.astro`, `apps/landing/src/features/home/{HeroSection,AppreciationNote,CoverMarquee,ConnectSection,Newsletter}.astro`

**Interfaces:**

- Consumes: `Base.astro`, `HeadMeta`, `t`, `assetUrl`, `ThemeButton` (Task 12).
- Produces: the home page composed in the current order: Hero, WhoIsAdo (Task 17), Timeline (Task 17), AppreciationNote, CoverMarquee, Connect, Newsletter, floating theme button. Title `ado.fan - Ado Fan Tribute Site`, description as in `apps/admin/app/(public)/(home)/page.tsx`.

- [ ] **Step 1: Port the five sections** to Astro components with static markup. Where a section animates (Hero, marquee), move the GSAP code to `<script>` modules in the same folder that import only `gsap` (and `gsap/ScrollTrigger` where used), register plugins once, create timelines, and kill triggers on `astro:before-swap` and `pagehide`. Respect `prefers-reduced-motion` by skipping the timelines.
- [ ] **Step 2: Content without scripting.** Every section's text and links are in the HTML; scripts only add motion. Verify by `grep -c "<h1" apps/landing/dist/index.html` prints 1 and the hero text is present in the built HTML.
- [ ] **Step 3: Page chrome.** `index.astro` renders the sections it has so far inside `<main class="min-h-screen bg-background">` in the current order; Task 17 inserts the two animated sections.
- [ ] **Step 4: Verify no React.** `bun run --cwd apps/landing build` then `grep -c "astro-island" apps/landing/dist/index.html` prints 0.
- [ ] **Step 5: Commit.** `git add apps/landing && git commit -m "feat(landing): add the home page with static sections"`

---

### Task 17: Home animated sections (Who is Ado, concerts, timeline)

**Files:**

- Create: `apps/landing/src/features/home/who-is-ado/{WhoIsAdo,ConcertShowcase,ConcertVideoSection,DesktopHorizontalStory}.astro` with matching `*.ts` script modules, `apps/landing/src/features/timeline/{Timeline,TimelineCard,TimelineHeader}.astro`, `apps/landing/src/features/timeline/timeline.ts`, `apps/landing/src/features/timeline/config.ts` (copy)
- Modify: `apps/landing/src/pages/index.astro`

**Interfaces:**

- Consumes: `timelineSongs(songs, config, year)` (Task 10) called with `new Date().getFullYear()` at build; `timelineConfig` from `config.ts`.
- Produces: the three sections on `/`. GSAP in script modules only, loaded only on this page, with ScrollTrigger kill on cleanup. `html { overflow-anchor: none }` stays in `globals.css`.

- [ ] **Step 1: Port `WhoIsAdo` (451 lines), `DesktopHorizontalStory` (320), `ConcertShowcase` (361) and `ConcertVideoSection` (296)** keeping their timelines and pins. Remove `useGSAP`, `useRef` and `"use client"`; query elements with `data-*` hooks and build timelines in the script module. Use `gsap.matchMedia()` for the desktop and mobile branches the React code already splits.
- [ ] **Step 2: Port `Timeline`** (`TimelineClient` 381 lines, `TimelineCard` 283, `TimelineHeader` 97). The year-grouped data is computed at build; interactivity (card focus, scrolling) moves to `timeline.ts`. The build-year freeze is accepted (Finding 9); note it in `apps/landing/CLAUDE.md`.
- [ ] **Step 3: Check animation safety.** No `transition: all`, nothing animates `width`, `height`, `top` or `left` (grep the new `*.ts` and `*.astro` for those properties), each script has a reduced-motion branch.
- [ ] **Step 4: Verify.** Build exits 0; `grep -c "astro-island" apps/landing/dist/index.html` prints 0; home HTML contains every timeline song title (`grep -c "usseewa" apps/landing/dist/index.html` at least 1).
- [ ] **Step 5: Commit.** `git add apps/landing && git commit -m "feat(landing): add the animated home sections and timeline"`

---

### Task 18: Sitemap and robots

**Files:**

- Create: `apps/landing/src/shared/lib/sitemap.ts`, `apps/landing/src/pages/sitemap.xml.ts`, `apps/landing/src/pages/robots.txt.ts`, `apps/landing/tests/sitemap.test.ts`

**Interfaces:**

- Produces: `buildSitemapXml(input: { songs: Song[]; lyricsPages: { songId: string; language: string }[]; now: Date }): string` and `durationToSeconds(duration: string): number` (port from `apps/admin/shared/lib/metadata.ts`). Entries: `/`, `/search`, `/search/<id>` with `image:image` and one `video:video` per `youtubeId` and per `nicoId`, plus `/search/<id>/<lang>`. `robots.txt` is `User-agent: *`, `Allow: /`, `Disallow: /admin/`, `Disallow: /api/`, `Sitemap: https://ado.fan/sitemap.xml`.

- [ ] **Step 1: Write failing tests.**

```ts
const songs = [
  song("usseewa", { youtubeId: "yt1", nicoId: "sm1" }),
  song("zero", {}),
  song("a-and-b", { english: "A & B" }),
];
const xml = buildSitemapXml({
  songs,
  lyricsPages: [{ songId: "usseewa", language: "ja" }],
  now: new Date("2026-12-02"),
});
const block = (id: string) =>
  xml.split("<url>").find((b) => b.includes(`/search/${id}<`)) ?? "";

test("durationToSeconds", () => {
  expect(durationToSeconds("4:54")).toBe(294);
  expect(durationToSeconds("1:02:03")).toBe(3723);
});
test("song with both ids gets two video entries", () => {
  expect(block("usseewa").match(/<video:video>/g)?.length).toBe(2);
});
test("song with neither id has no video entries", () => {
  expect(block("zero")).not.toContain("<video:video>");
});
test("urls use /search and never /lyrics", () => {
  expect(xml).toContain("<loc>https://ado.fan/search/usseewa</loc>");
  expect(xml).not.toContain("/lyrics/");
});
test("special characters in titles are escaped", () => {
  expect(block("a-and-b")).toContain("A &amp; B");
});
test("per-language pages are listed", () => {
  expect(xml).toContain("<loc>https://ado.fan/search/usseewa/ja</loc>");
});
```

`song(id, over)` is a small helper at the top of the test file that builds a minimal `Song`.

- [ ] **Step 2: Run, expect FAIL.** `bun test apps/landing/tests/sitemap.test.ts`.
- [ ] **Step 3: Implement** `sitemap.ts` (XML with the `xmlns:video` and `xmlns:image` namespaces, escaped text, `lastmod` from `releaseDate` for songs, `now` for `/` and `/search`) and the two endpoint files.
- [ ] **Step 4: Run, expect PASS,** then build and verify `grep -c "<loc>" apps/landing/dist/sitemap.xml` prints 111 (home, search, 106 songs, 3 language pages).
- [ ] **Step 5: Commit.** `git add apps/landing && git commit -m "feat(landing): add sitemap with video entries and robots.txt"`

---

### Task 19: `check-site` and URL parity

**Files:**

- Create: `scripts/check-site.ts` (adapted from `cloudflextech`), `scripts/check-urls.ts`, `scripts/check-site.test.ts`

**Interfaces:**

- Consumes: `apps/landing/dist`, `docs/migration/baseline-sitemap.xml`, and `apps/landing/vercel.json` when it exists (Task 21 creates it).
- Produces: `bun scripts/check-site.ts` fails (non-zero exit, one line per failure) on: missing or duplicate title or description; title over 65 characters; description outside 70 to 160; not exactly one `h1`; no canonical; missing Open Graph or Twitter tags; invalid JSON-LD; `html lang` not `en`; an em dash in UI pages (everything except `search/**`); a sitemap URL that does not resolve to a built file; and `astro-island` anywhere except `/search` and song pages. `check-urls.ts` maps every `<loc>` in `baseline-sitemap.xml` through `mapLegacyUrl`, asserts the target exists in `dist`, and, when `apps/landing/vercel.json` exists, fails unless it holds a permanent `/lyrics/:path*` to `/search/:path*` redirect.
- Pure helper: `mapLegacyUrl(url: string): string` replaces the path prefix `/lyrics` with `/search`, keeping any trailing path and dropping the trailing slash; exported for test.

- [ ] **Step 1: Write failing tests** (`check-site.test.ts`): `mapLegacyUrl("https://ado.fan/lyrics/")` is `https://ado.fan/search`; `mapLegacyUrl("https://ado.fan/lyrics/usseewa")` is `https://ado.fan/search/usseewa`; `mapLegacyUrl("https://ado.fan/")` is unchanged.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Adapt `check-site.ts`.** Set `root = "apps/landing/dist"`; drop the CSP inline-style rule (Finding 8); apply the em-dash rule only outside `search/`; add the island rule; keep the rest. Write `check-urls.ts` and `mapLegacyUrl`.
- [ ] **Step 4: Run, expect PASS** for the tests, then `bun scripts/check-site.ts` against the real build. Fix real failures in the pages (titles over 65, short descriptions, second `h1`). Where a rule wrongly flags lyrics or descriptions, narrow the rule and record why in `docs/migration/lint-waivers.md`.
- [ ] **Step 5: URL parity.** `bun scripts/check-urls.ts` prints `108 of 108 legacy URLs map to a built page` (or the real count from Task 0).
- [ ] **Step 6: Commit.** `git add scripts docs/migration && git commit -m "feat: add site checks and legacy URL parity"`

---

### Task 20: Hallmark audit and measured comparison

**Files:**

- Modify: `docs/migration/baseline.md`, landing components as needed

**Interfaces:**

- Consumes: `DESIGN.md` (Task 6), the built landing.

- [ ] **Step 1: Sloplint.** Start `bun run --cwd apps/landing preview`, then run `node .claude/skills/hallmark/scripts/sloplint.mjs --url http://localhost:4321/ --render` and the same for `/search` and `/search/usseewa` (confirm the flags in `.claude/skills/hallmark/SKILL.md`). Fix every `FAIL`. Fix or waive each `REFLEX` with a one-line reason in `docs/migration/lint-waivers.md`.
- [ ] **Step 2: Hallmark audit.** Run the `hallmark audit` flow from `.claude/skills/hallmark/SKILL.md` against the built pages; record the findings and what changed.
- [ ] **Step 3: Measure after.** `bun run --cwd apps/landing preview`, then Lighthouse mobile on `/`, `/search`, `/search/usseewa` with the Task 0 settings. Record bundle size per route (gzip JS) in `baseline.md` under "after".
- [ ] **Step 4: Compare.** Every "after" number is equal to or better than its Task 0 baseline. If `/search` or the song page JS is over, switch the two islands to Preact with `@astrojs/preact` compat (spec upgrade path), re-measure, and note it. If still over, stop and report to the owner.
- [ ] **Step 5: Commit.** `git add apps/landing docs/migration && git commit -m "perf: hallmark audit and baseline comparison"`

---

### Task 21: Cutover configuration

**Files:**

- Create: `apps/landing/vercel.json`, `docs/deploy.md`, `docs/migration/content-repo-deploy-hook.yml`
- Modify: `apps/admin/next.config.ts` (`apps/admin/vercel.json` keeps the cron and is not edited)

**Interfaces:**

- Produces:
  - `apps/landing/vercel.json`: the seven security headers and cache headers from `cloudflextech` (`/favicon/(.*)`), a `www.ado.fan` to `ado.fan` permanent redirect, `{ "source": "/lyrics/:path*", "destination": "/search/:path*", "permanent": true }`, and three rewrites to the admin origin: `/admin/:path*`, `/api/auth/:path*`, `/_next/:path*` (destination `https://<admin-origin>/<same path>`). `<admin-origin>` is the admin Vercel project's stable production hostname, supplied by the owner at this step.
  - `apps/admin/next.config.ts`: `headers()` adds `X-Robots-Tag: noindex` to every path.
  - `docs/deploy.md`: the Vercel project settings for both apps, the env vars and the rotation note.
  - `content-repo-deploy-hook.yml`: a GitHub Actions workflow for the content repo that POSTs to the landing deploy hook URL (secret `VERCEL_DEPLOY_HOOK_LANDING`) on `push` to the content branch.

- [ ] **Step 1: Write the files above.** `docs/deploy.md` lists: landing project root `apps/landing`, install `bun install` at the repo root with "include files outside root" on, build `bun run build`, env `CONTENT_REPO`, `CONTENT_BRANCH`, `CONTENT_TOKEN` (fine-grained, Contents read-only on the content repo only, with an expiry and a rotation date), `PUBLIC_CDN_URL`; admin project root `apps/admin` with its current env and `BETTER_AUTH_URL=https://ado.fan`; and `CONTENT_BRANCH` must equal `GITHUB_SYNC_BASE`.
- [ ] **Step 2: Local check.** `bun scripts/check-urls.ts` now also verifies the `/lyrics/:path*` redirect exists in `apps/landing/vercel.json`. The preview deploy in Step 3 is the real test of the rewrites.
- [ ] **Step 3: Owner-run steps, in order.** The executor lists these and does not perform them. (a) Create the admin Vercel project (root `apps/admin`). (b) Create the landing Vercel project with the env above. (c) Confirm `GITHUB_SYNC_REPO` and `GITHUB_SYNC_BASE` match `CONTENT_REPO` and `CONTENT_BRANCH` (Task 3 gate). (d) Add `content-repo-deploy-hook.yml` to the content repo and the secret. (e) On a preview deployment, sign in at `/admin` through GitHub and edit one song to prove the better-auth cookie survives the rewrites; if it does not, switch to `admin.ado.fan` (DNS, OAuth callback, `BETTER_AUTH_URL`). (f) Merge a content PR and watch the deploy hook rebuild the landing (target under 2 minutes). (g) Switch the `ado.fan` domain to the landing project.
- [ ] **Step 4: After cutover.** `curl -sI https://ado.fan/lyrics/usseewa` returns `301` with `location: /search/usseewa`; `curl -sI "https://ado.fan/lyrics/usseewa?lang=ja"` keeps the query in `location`. Resubmit `sitemap.xml` in Search Console and watch it for 4 to 6 weeks.
- [ ] **Step 5: Commit.** `git add apps docs && git commit -m "chore: add Vercel config, deploy notes and the content deploy hook"`

---

### Task 22: Admin cleanup

**Files:**

- Delete from `apps/admin`: `app/(public)`, `app/robots.ts`, `app/sitemap.ts`, `app/api/songs`, `features/` (all of it), public-only `shared/` modules, `shared/providers/SongThemeProvider.tsx`, public-only parts of `styles/globals.css`, `public/favicon` if unused, unused dependencies
- Modify: `apps/admin/app/layout.tsx`, `apps/admin/package.json`

**Interfaces:**

- Consumes: the landing build is live and URL parity passed (Task 19, Task 21 step 3).

- [ ] **Step 1: Prove what is unused.** `grep -rln "features/\|(public)" apps/admin --include='*.ts' --include='*.tsx' | grep -v "^apps/admin/features\|^apps/admin/app/(public)"` lists nothing that still depends on them. Then delete the paths above.
- [ ] **Step 2: Drop dependencies the admin no longer imports.** For each of `@gsap/react`, `gsap`, `next-themes`, `react-markdown`, `gray-matter`, `@vercel/analytics`, `@icons-pack/react-simple-icons`: `grep -rl "<name>" apps/admin --include='*.ts' --include='*.tsx'` prints nothing, then `bun remove --cwd apps/admin <name>`.
- [ ] **Step 3: Admin root.** `apps/admin/app/layout.tsx` keeps only what the admin needs (no `ThemeProvider` or `SongThemeProvider` unless the admin uses them). `/` of the admin project redirects to `/admin`.
- [ ] **Step 4: Verify.** `bun run --cwd apps/admin build` exits 0, `bun run --cwd apps/admin typecheck` exits 0, `bun run check` exits 0 at the root, and `grep -E "next|prisma|better-auth|radix|refinedev|tanstack" apps/landing/package.json` prints nothing.
- [ ] **Step 5: Final gates against the spec's definition of done.** `bun run check` passes; typecheck proves neither app imports the other (add a deliberate cross-import, confirm typecheck fails, remove it); every URL in `docs/migration/baseline-sitemap.xml` returns 200 or a 301 to its successor on production; `/admin` signs in and edits a song through the rewrites; an admin edit reaches the live site through sync, merge and the deploy hook with no manual step; `grep -ril lingui .` outside `node_modules`, `docs` and `.claude` prints nothing.
- [ ] **Step 6: Commit.** `git add -A apps && git commit -m "refactor(admin): remove the public site now served by landing"`
