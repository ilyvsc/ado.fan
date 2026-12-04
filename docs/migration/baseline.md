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

### `/search` (against `/lyrics` above)

Measured on 2026-12-03 from `apps/landing/dist`: every `.js` file headless Chromium loaded on a first visit, each gzipped at level 6 and summed, the same method as the baseline. KB is 1024 bytes.

| Chunk                                      | Raw (KB) | Gzip (KB) |
| ------------------------------------------ | -------: | --------: |
| `SearchApp` island                         |     24.4 |       7.6 |
| React DOM renderer (`client`)              |    207.3 |      64.9 |
| `react`                                    |      7.7 |       2.9 |
| shared: UI dictionary, lucide core, `clsx` |     11.5 |       5.1 |
| shared: stored ids, event name             |      0.8 |       0.5 |
| footer script with GSAP and ScrollTrigger  |    111.3 |      43.8 |
| **All external JS**                        |    363.0 |     124.8 |

Inline scripts in the HTML add 3.7 KB gzip. HTML is 189.3 KB raw, 28.2 KB at gzip level 9 (baseline `/lyrics` HTML: 125.0 KB raw). The total is 124.8 KB against the baseline's 280.9 KB, so the Preact upgrade is not needed to meet the baseline.
