# Japanese web fonts: measured options

Measured on 2026-12-04. Nothing here is switched on. Japanese text uses the system stacks until the owner picks another option (ruling R21).

## Method

Each variant was built with a cold Astro font cache in a throwaway copy of `apps/landing` outside the repo (Astro 7.4.14), so the tree never held the experiment. HTML sizes are the built files, gzip level 6. Font downloads are what headless Chromium 159 fetched at 412 x 823 against a local server, after scrolling to the bottom. Third party requests were blocked.

"Opted in" means the `<Font>` tags render only on pages with Japanese text: `/` (sans and serif), `/search` (sans) and song pages with a Japanese title or Japanese lyrics (sans). 93 of 112 built pages carry `lang="ja"`. `font-jp-serif` is used only on `/`.

## Options

| Option                                                              | Font files fetched at build | Builds here                  |
| ------------------------------------------------------------------- | --------------------------: | ---------------------------- |
| (a) System fallback stacks (current)                                |                           0 | yes                          |
| (b) Google, Noto Sans JP `"400 600"`, Noto Serif JP `500`, opted in |                         242 | no, only with capped fetches |
| (c) Fontsource, variable range, opted in                            |                           - | no                           |
| (c2) Fontsource, static 400, 600 and 500, opted in                  |                           6 | yes                          |

Inter and Gambarino (3 files) are fetched in every option and are not counted.

### Added HTML per page, against (a)

| Page              | (a) raw / gzip KB | (b) added raw / gzip KB | (c2) added raw / gzip KB |
| ----------------- | ----------------: | ----------------------: | -----------------------: |
| `/`               |      333.9 / 53.2 |          +186.4 / +63.0 |              +1.6 / +0.2 |
| `/search`         |      235.6 / 29.6 |           +93.4 / +32.4 |              +1.1 / +0.1 |
| `/search/usseewa` |       97.1 / 22.8 |           +93.4 / +32.4 |              +1.1 / +0.1 |
| `/search/zero`    |       48.1 / 12.8 |                       0 |                        0 |
| `/404`            |        10.8 / 3.8 |                       0 |                        0 |

KB is 1024 bytes.

### Font bytes downloaded by the browser

| Page              | (a)          | (b)                           | (c2)           |
| ----------------- | ------------ | ----------------------------- | -------------- |
| `/`               | 2 files 64KB | 36 files 617KB                | 3 files 1577KB |
| `/search`         | 2 files 64KB | 30 files 703KB, 548KB on load | 3 files 1170KB |
| `/search/usseewa` | 2 files 64KB | 41 files 978KB                | 4 files 2293KB |
| `/search/zero`    | 2 files 64KB | 2 files 64KB                  | 2 files 64KB   |

## Findings

- (b) The variable range gives one set of 121 slices per family. Compared with the first configuration (static 400 and 600 on every page, 378 `@font-face` rules, +280.0KB raw and +94.3KB gzip on every page) it is much smaller, but Astro still inlines every rule into every opted in page.
- (b) The build fails on this machine with `CannotFetchFontFile`. Astro downloads all files at once. Plain Node on the same machine gets `ETIMEDOUT` beyond about 37 parallel connections to `fonts.gstatic.com`, while a single fetch of the failing URL works. With a temporary preload that capped `fetch` at 16 the build passed. Whether Vercel or CI hit the same limit is not tested.
- (b) `/` (520KB raw) and `/search` (329KB raw) break the size limits in `scripts/check-site.ts` (450KB and 300KB).
- (c) Astro has a built in Fontsource provider, so no dependency is needed. With a weight range it requests `noto-sans-jp:vf@latest/japanese-wght-normal.woff2`, which jsdelivr answers with 404, and the build fails.
- (c2) Static weights build and barely change the HTML, but each Japanese face is one file of 1.1MB (sans) or 1.5MB (serif). That is the worst option for visitors.

## Recommendation

Keep (a). It costs nothing, and every option that ships Noto costs visitors 0.5MB to 2.3MB per Japanese page. The main loss is on machines without a Japanese system font.

If the owner wants Noto anyway, (b) is the least bad. Before it can ship: the build has to be proven on Vercel and CI, the `check-site` size limits have to be raised, and this has to be in place:

- `astro.config.mjs`: the two Noto families with `provider: fontProviders.google()`, `styles: ["normal"]`, `subsets: ["latin"]`, `fallbacks: []`, `weights: ["400 600"]` for sans and `[500]` for serif.
- `Base.astro`: two props that render each `<Font>` only where wanted.
- `globals.css`: `var(--font-noto-sans-jp, "Hiragino Sans")` and `var(--font-noto-serif-jp, "Yu Mincho")` in front of the current stacks. Without the fallback inside `var()`, pages that skip the `<Font>` tag lose the whole `font-family` declaration.

A self hosted subset holding only the glyphs the content uses was not measured. It needs a subsetting step that the repo does not have.
