# Astro migration baseline

Recorded on 2026-12-02 from branch `feat/astro-migration` (cut from `e12dc1a`), before any migration code.

## Old URL list

`baseline-sitemap.xml` is the live `https://ado.fan/sitemap.xml`, saved with `curl -sf`.

- `<loc>` entries: 108 (matches the plan). Home `https://ado.fan` (no trailing slash), `https://ado.fan/lyrics/` (trailing slash), and 106 song URLs `https://ado.fan/lyrics/<slug>`.
- Every entry also carries `xhtml:link` alternates for `en` and `ja` (108 each). The `ja` alternates point at `https://ado.fan/ja/...`.

## Bundle size (current Next.js app)

Command: `bun run build` (`prisma generate && next build`, Next.js 16.2.9, Turbopack). Build succeeded and prerendered 114 static pages.

Next 16 with Turbopack no longer prints Size or First Load JS in the route table. First Load JS below is read from `.next/diagnostics/route-bundle-stats.json` (the chunks each route loads on first visit): raw is the file bytes, gzip is each chunk compressed with gzip level 6 and summed.

Public routes (the ones that matter for Task 20):

| Route                                        | Rendering      | Revalidate | Chunks | First Load JS raw (KB) | First Load JS gzip (KB) |
| -------------------------------------------- | -------------- | ---------- | -----: | ---------------------: | ----------------------: |
| `/`                                          | static         | 1h         |     17 |                  897.0 |                   282.9 |
| `/lyrics`                                    | static         | 5m         |     19 |                  889.8 |                   280.9 |
| `/lyrics/[song_id]` (e.g. `/lyrics/usseewa`) | SSG, 106 paths | 1h         |     17 |                  891.9 |                   277.1 |
| `/_not-found`                                | static         | -          |     11 |                  568.2 |                   166.4 |

Admin routes (out of scope for the landing, kept for reference):

| Route                     | Chunks | First Load JS raw (KB) | First Load JS gzip (KB) |
| ------------------------- | -----: | ---------------------: | ----------------------: |
| `/admin`                  |     18 |                 1063.0 |                   324.6 |
| `/admin/accounts`         |     21 |                 1242.4 |                   378.6 |
| `/admin/albums`           |     21 |                 1242.5 |                   377.8 |
| `/admin/albums/[id]/edit` |     22 |                 1828.6 |                   524.3 |
| `/admin/albums/create`    |     22 |                 1828.6 |                   524.3 |
| `/admin/changes`          |     21 |                 1252.3 |                   381.2 |
| `/admin/invites`          |     21 |                 1247.5 |                   380.2 |
| `/admin/join/[token]`     |     13 |                  609.8 |                   182.0 |
| `/admin/roles`            |     21 |                 1242.8 |                   378.9 |
| `/admin/sessions`         |     21 |                 1241.8 |                   378.4 |
| `/admin/sign-in`          |     13 |                  611.5 |                   182.6 |
| `/admin/songs`            |     21 |                 1243.6 |                   378.0 |
| `/admin/songs/[id]/edit`  |     22 |                 1828.6 |                   524.3 |
| `/admin/songs/create`     |     22 |                 1828.6 |                   524.3 |

Other routes in the build output: `/admin/*` and `/api/*` are dynamic, `/robots.txt` and `/sitemap.xml` are static, `Proxy (Middleware)` is present.

Prerendered HTML and CSS for the same three public routes (from `.next/server/app`):

| Route             | HTML (KB) | CSS files | CSS raw (KB) | CSS gzip (KB) |
| ----------------- | --------: | --------: | -----------: | ------------: |
| `/`               |     444.4 |         4 |        439.1 |         121.4 |
| `/lyrics`         |     125.0 |         4 |        439.1 |         121.4 |
| `/lyrics/usseewa` |     159.4 |         4 |        439.1 |         121.4 |

Build note: a plain `bun run build` failed twice on this machine. 15 Next workers each open a Prisma pool against the shared database and it rejected them (`Too many database connections opened`, once `too many connections for role`). Limiting `taskset` to 4 CPUs did not change the worker count. Running with `CIRCLE_NODE_TOTAL=3 bun run build` (Next derives its worker count from it, giving 2 workers) built cleanly. This is an environment-only workaround, no tracked file was changed.

## Lighthouse (production, mobile)

Method: local Lighthouse 13.7.0 (`bunx lighthouse`) driving the Playwright-installed Chromium (Google Chrome for Testing 159) in headless mode with `--no-sandbox`, `CHROME_PATH` pointing at that binary. Form factor mobile, simulated throttling (Lighthouse defaults), categories performance, accessibility and SEO, no run warnings. Run on 2026-12-02 (local date; the fetch timestamps are 2026-12-03 UTC), single run per URL, against the public production URLs, after the build had finished so the CPU was idle. The PageSpeed Insights API was not needed.

Command per URL: `bunx lighthouse <url> --form-factor=mobile --only-categories=performance,accessibility,seo --output=json --chrome-flags="--headless=new --no-sandbox --disable-gpu" --quiet`

| URL                              | Performance | Accessibility | SEO |    LCP |    TBT | CLS |   FCP | Speed Index |
| -------------------------------- | ----------: | ------------: | --: | -----: | -----: | --: | ----: | ----------: |
| `https://ado.fan/`               |          53 |            94 | 100 | 11.5 s | 680 ms |   0 | 1.5 s |       5.6 s |
| `https://ado.fan/lyrics`         |          97 |            92 | 100 |  1.4 s | 100 ms |   0 | 1.4 s |       3.9 s |
| `https://ado.fan/lyrics/usseewa` |          95 |            95 | 100 |  2.8 s |  50 ms |   0 | 1.4 s |       3.1 s |

Variance check: a second run of `https://ado.fan/` gave Performance 51, Accessibility 94, SEO 100, LCP 11.1 s, TBT 830 ms, CLS 0. The home page is consistently the weak page (about 51 to 53). Scores come from a local machine and differ from PageSpeed Insights lab data, so compare the migration against these numbers measured the same way.

## After (Astro landing)

Measured on 2026-12-04 from branch `feat/astro-migration`: commit `b9491fb` plus the performance pass of the Hallmark audit task. KB is 1024 bytes. Routes moved: `/lyrics` is now `/search`, `/lyrics/<song>` is `/search/<song>`.

### What is not like for like

- "Before" is production on Vercel. "After" is the static build behind a Cloudflare quick tunnel, which serves gzip with `Cache-Control: no-store`, adds Cloudflare's email obfuscation script and has no `/_vercel/insights` script.
- The preview server and the quick tunnel send `X-Robots-Tag: noindex`, so SEO through the tunnel stops at 69. On a local server without that header it is 100.
- The baseline is one run per URL, "after" is the median of three. Production was measured again on 2026-12-04, three runs, to show day to day drift.
- The after build reads the committed content repo (third party cover URLs), production reads its database.
- Tunnel timings move with the network: the `/search` build without the preconnect below gave LCP medians of 2.7s, 3.0s and 3.1s in three batches, and the unchanged port 2.5s and 3.3s.

### Lighthouse, mobile

Same Lighthouse 13.7.0, Chrome for Testing 159 and command as the baseline. "Local" is the same build from a temporary gzip server on `127.0.0.1`, three runs, median.

| Page and measurement         | Perf | A11y | SEO |   LCP |   TBT |   CLS |  FCP | Speed Index |
| ---------------------------- | ---: | ---: | --: | ----: | ----: | ----: | ---: | ----------: |
| Home, before (baseline)      |   53 |   94 | 100 | 11.5s | 680ms |     0 | 1.5s |        5.6s |
| Home, before (2026-12-04)    |   54 |   94 | 100 | 11.3s | 698ms | 0.006 | 1.5s |        4.6s |
| Home, after (tunnel)         |   99 |   96 |  69 |  1.3s | 115ms |     0 | 1.3s |        2.2s |
| Home, after (local)          |  100 |   96 | 100 |  1.1s |  61ms |     0 | 1.1s |        1.5s |
| Search, before (baseline)    |   97 |   92 | 100 |  1.4s | 100ms |     0 | 1.4s |        3.9s |
| Search, before (2026-12-04)  |   98 |   92 | 100 |  1.4s | 106ms |     0 | 1.4s |        3.8s |
| Search, after (tunnel)       |   98 |   96 |  69 |  2.4s |   0ms |     0 | 1.3s |        2.0s |
| Search, after (local)        |   98 |   96 | 100 |  2.4s |   0ms |     0 | 0.9s |        0.9s |
| Usseewa, before (baseline)   |   95 |   95 | 100 |  2.8s |  50ms |     0 | 1.4s |        3.1s |
| Usseewa, before (2026-12-04) |   94 |   95 | 100 |  3.0s |  59ms |     0 | 1.4s |        3.1s |
| Usseewa, after (tunnel)      |   96 |   97 |  69 |  2.8s |   2ms |     0 | 1.1s |        1.1s |
| Usseewa, after (local)       |   97 |   97 | 100 |  2.7s |   0ms |     0 | 0.9s |        0.9s |

Tunnel runs: Home perf 99, 99, 99; Search 98, 97, 98 (LCP 2.4, 2.5, 2.3s); Usseewa 96, 98, 95 (LCP 2.8, 2.3, 2.9s). One of three local home runs scored 88 with an LCP of 3.3s: the hero intro animation sometimes starts before the first paint. The unchanged port shows the same split (1 of 6 local runs, as often as the final build).

### Not equal or better

- Search LCP, 2.4s against 1.4s. Production's largest paint there is a footer paragraph under a loading skeleton, with no song on screen. Ours is the first recommended cover, a 440px, 88KB third party JPEG shown at 128px. FCP and Speed Index, which cover when content appears, are better. Smaller covers would help and need a change to image hosting, which this pass does not make. The gain was not measured.
- Search HTML, 235.5KB raw against 125.0KB, 29.6KB gzip against 29.3KB on 2026-12-04. Production sends a skeleton. Ours holds 24 song cards (as a list and as a grid, so phones do not jump), every song link for visitors without scripts and the search index for the island.
- SEO through the tunnel: the `noindex` header, see above.

### JavaScript per route

Every `.js` file headless Chromium loaded on a first visit at 412 x 823 and a full scroll, each gzipped at level 6 and summed. Inline scripts are listed apart, as the baseline did not count Next's inline payload.

| Route (before route)                   | Before First Load JS raw / gzip | After external JS raw / gzip | After inline JS gzip |
| -------------------------------------- | ------------------------------: | ---------------------------: | -------------------: |
| `/` (`/`)                              |                   897.0 / 282.9 |                 131.0 / 52.3 |                  1.9 |
| `/search` (`/lyrics`)                  |                   889.8 / 280.9 |                 262.3 / 84.6 |                  3.7 |
| `/search/usseewa` (`/lyrics/usseewa`)  |                   891.9 / 277.1 |                 248.2 / 81.0 |                  4.0 |
| `/search/zero` (a song without lyrics) |                   891.9 / 277.1 |                    1.9 / 1.2 |                  2.1 |
| `/404` (`/_not-found`)                 |                   568.2 / 166.4 |                        0 / 0 |                  1.9 |

`/search` by file: React DOM renderer 207.3 / 64.2, JSX runtime with the UI dictionary, lucide core and `clsx` 21.0 / 8.9, `SearchApp` 24.7 / 7.7, `react` 7.7 / 2.9, three small scripts 1.5 / 0.9. The islands are far under the baseline, so the Preact fallback was not needed.

### HTML and CSS

| Route             | Before HTML raw / gzip | After HTML raw / gzip |
| ----------------- | ---------------------: | --------------------: |
| `/`               |           444.4 / 93.3 |          333.9 / 53.2 |
| `/search`         |           125.0 / 29.3 |          235.5 / 29.6 |
| `/search/usseewa` |           159.4 / 33.9 |           97.1 / 22.8 |
| `/search/zero`    |           not recorded |           48.1 / 12.8 |
| `/404`            |           not recorded |            10.8 / 3.8 |

Before raw sizes are the baseline build, before gzip sizes are production's HTML on 2026-12-04. CSS went from 4 files, 439.1KB raw and 121.4KB gzip, to 1 file, 89.0KB raw and 13.5KB gzip.

### The performance pass

"Without" is the same build without that change; for the first four rows that is `b9491fb`. Layout shift was reproduced by delaying every script by 1.2s in headless Chromium.

| Change                                                                               | Measure                                                          |            Without |            With |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | -----------------: | --------------: |
| Footer and song credits fade with IntersectionObserver and CSS, no GSAP              | External JS gzip on `/search`, `/search/usseewa`, `/search/zero` | 127.5, 124.1, 44.2 | 84.6, 81.0, 1.2 |
| The lyrics island renders its default view at build; Save and Share keep their space | Layout shift on `/search/usseewa`                                |              0.291 |          0.0002 |
| Until the width is known, `/search` carries both views and CSS picks one             | Layout shift on `/search`, phone                                 |              0.115 |               0 |
| The crown drawing is defined once on the home page                                   | `/` HTML raw / gzip KB                                           |       394.8 / 80.2 |    333.9 / 53.2 |
| The hero face is preloaded on `/` only                                               | Local layout shift on `/`, 7 interleaved runs each               |     0.002 to 0.010 |               0 |
| `/search` connects early to the host of the first recommended cover                  | Tunnel LCP / perf on `/search`, 5 interleaved runs each          |          2.7s / 96 |       2.3s / 98 |

Tried and removed: loading the first recommended covers eagerly. It helped locally (3.3s to 2.5s) and hurt through the tunnel (median 3.9s against 3.1s, 4 interleaved runs), most likely because the image then arrived while its entrance fade was still fully transparent.

Not done: the island chunk carries the whole dictionary. Keeping only the keys the islands use would save about 6KB gzip on `/search` and lyrics pages (that chunk goes from 9.0KB to 2.7KB in a trial strip), but needs a second dictionary file next to `en.ts`.

Japanese web fonts stay off. The measured options are in [`jp-fonts.md`](./jp-fonts.md).
