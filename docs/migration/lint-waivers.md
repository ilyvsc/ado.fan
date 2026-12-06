# Lint waivers

## apps/admin

Overrides in `oxlint.config.ts`. Every other rule runs at full strength for the admin.

| Rule                                | Scope                                                     | Why                                                                                                                                                                 | Remove when                                         |
| ----------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| typescript/no-unsafe-type-assertion | `apps/admin/**`                                           | 112 findings, a later stage                                                                                                                                         | The assertions are replaced by parsing or narrowing |
| import/no-namespace                 | `apps/admin/shared/components/ui/**`                      | The shadcn wrappers import `* as XPrimitive` from `@radix-ui/*` by design (15 files). Namespaces of `react` were converted to named imports. A conscious exception. | The wrappers move to named Radix imports            |
| eslint/no-console                   | `apps/admin/prisma/seed.ts`, `apps/admin/prisma/seeds/**` | The seed and provisioning scripts print their progress; the output is their interface. Everywhere else in the admin only `console.error` and `console.warn` pass.   | The scripts log through a logger                    |

`anti-slop/no-runtime-typeof` runs everywhere with `allowInTypeGuards: true`: `typeof` is allowed only inside a function whose return type is a type predicate or assertion, so a narrowing lives in one named guard (`apps/admin/shared/lib/guards.ts`, `tools/anti-slop/shared/guards.ts`) instead of inline.

## scripts/check-site.ts

Rules narrowed for the landing build.

| Rule                           | Waived                                 | Why                                                                                                                                                                                                                                                 | Remove when                                    |
| ------------------------------ | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| broken link                    | `/blog`, `/tos`, `/privacy`            | The footer is a port of today's footer, and these three have no route on the live site either. Removing links or adding pages is an owner decision.                                                                                                 | The routes exist or the footer drops the links |
| file over 300KB                | `index.html`, up to 450KB              | The home page is about 342KB raw. All inline SVG is about 131KB, of which the crown drawing, defined once since the performance pass, is about 31KB, and class attributes are about 141KB. Every other file outside `_astro/` keeps the 300KB rule. | The home page is under 300KB                   |
| image without width and height | images marked `data-description-image` | Markdown images in song descriptions carry no dimensions, and today's site renders them. Only the description sanitiser adds the marker, together with `loading="lazy"`. `alt` is still required.                                                   | Description images get dimensions at build     |

The em dash rule skips every page under `search/`, `/search` included, because
lyrics, descriptions and the admin's song titles are content.

### Size headroom

`search/index.html` is 241,136 bytes against the 300,000 byte ceiling in `scripts/check-site.ts` (`SIZE_MAX`), measured on 2026-12-06 with 106 songs. Each added song costs about 650 to 700 bytes there: its escaped entry in the island props and its link in the `<noscript>` list. That leaves room for roughly 85 more songs. `sitemap.xml` is the next largest file.

When `bun scripts/check-site.ts` reports `search/index.html` over 300KB, choose one:

- Take the index out of the HTML. `/search/index.json` is already built and nothing reads it yet; the island would fetch it at idle instead of receiving it as props.
- Cut the page markup, for example the grid copy of the first cards that sits next to the list copy.
- Add `search/index.html` to `SIZE_WAIVERS` with a new ceiling and list it in the table above. Do not raise `SIZE_MAX` for every file.

## apps/landing: sloplint, rendered pages

`node .claude/skills/hallmark/scripts/sloplint.mjs --url <url> --render`, run on 2026-12-04 against the final static build served locally, and against the live site for comparison (Chrome 159).

| Route (live route)              | Landing FAIL / REFLEX | Live FAIL / REFLEX                   |
| ------------------------------- | --------------------- | ------------------------------------ |
| `/` (`/`)                       | 1 / 5                 | 15 / 6                               |
| `/search` (`/lyrics`)           | 5 / 1                 | 5 / 3                                |
| `/search/usseewa` (`/lyrics/…`) | 2 / 4                 | 7 / 7                                |
| `/search/zero` (`/lyrics/zero`) | 1 / 3                 | 3 / 3                                |
| `/404`                          | 2 / 1                 | not rendered, HTTP 404 stops the run |

No remaining finding was introduced by the port. "Owner" marks what is inherited from today's design or content and needs a decision.

| Gate       | Pages                           | Finding                                                                                          | Why it stays                                                                                    | Owner |
| ---------- | ------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | ----- |
| FAIL 58    | `/`, `/search`, both song pages | 265, 123, 135 and 122 words on one screen                                                        | Today's content and composition (live: 255, 121, 133, 120)                                      | yes   |
| FAIL 58    | `/404`                          | Three text blocks before the actions                                                             | Today's 404 card, ported as it is                                                               | yes   |
| FAIL 40    | `/search`, `/search/usseewa`    | Search field edge 1.18:1, language selects 1.25:1                                                | Today's field style, same ratios on the live site (WCAG 1.4.11)                                 | yes   |
| FAIL 44d   | `/search`                       | At 1920 the first text sits at the edge and the "hero" is 9197px                                 | The page is a full width sticky bar over a long list, not a landing hero. Same on the live site | yes   |
| FAIL 73    | `/search`                       | Title text painted under the Japanese title                                                      | False positive: the second line of a `line-clamp-1` title is clipped (scroll height 40, box 20) |       |
| FAIL 76    | `/404`                          | `ado-angry.webp` does not load                                                                   | The file is missing on `r2.ado.fan`; the live site asks for the same URL. Upload it             | yes   |
| FAIL 76    | `/`                             | `others/dokidoki-secret-club/ado-dokidoki-background-mobile-text.webp` does not load             | The file is missing on `r2.ado.fan` (404); the live site asks for the same URL. Upload it       | yes   |
| REFLEX 39b | `/`, `/search/usseewa`          | Row toggles 211px and taller; lyrics controls 32px                                               | Today's controls (live: 30 to 32px on the song page)                                            | yes   |
| REFLEX 44c | all five                        | Hero shorter or longer than the 1440 x 900 screen, and on the song page 72px off the text centre | Today's headers and hero, same markup                                                           | yes   |
| REFLEX 59  | `/`                             | Smallest section gap 32px                                                                        | Today's composition                                                                             | yes   |
| REFLEX 72  | `/`                             | Text crowds `span.relative`                                                                      | False positive: it is the hover underline                                                       |       |
| REFLEX 77  | `/search/zero`                  | Thin "No lyrics" section                                                                         | Today's empty state, identical in the live screenshot                                           | yes   |
| REFLEX 78  | `/search/usseewa`               | Section heads 24px under a 60px title                                                            | Today's type scale                                                                              | yes   |
| REFLEX 79  | `/`, `/search/zero`             | 436px and 210px of empty space under the hero                                                    | Today's composition                                                                             | yes   |

WARN results (F19 four or five weights, F20 an orphan grid item, F25 about 350 words that phones do not get, 77 section counts) never block and are today's design.

The static tier (`sloplint.mjs apps/landing/src`) is not a gate here. Its FAILs are: 20 (no Hallmark stamp), 48 and REFLEX 7b (dark mode literals and white in the copied stylesheet), 34 (the scroll lock of the open theme dialog), 50 (it reads source expressions such as `{t("newsletterTitle")}` as one long word), 67 (the tracked capitals listed below) and 62 on `[data-reveal="waiting"]`. That last one is a false positive: only the script that reveals the element writes the attribute, and with scripting off or reduced motion the content was checked at full opacity.

## apps/landing: Hallmark audit

`hallmark audit`, judged gates walked from the rendered screenshots on 2026-12-04. It is a report; nothing was restyled.

The read:

- For: fans who want to learn who Ado is, find lyrics and follow official channels.
- Works and stays: the oversized serif name over the city, the per song colour header and the plain searchable list.
- Reads as generated: tracked capital labels and dot separators.
- Broken: the missing 404 mascot, faint field edges and several low contrast text pairs on song colours.

All findings below are inherited from today's design. "Polish" means the layout and system stay.

| Tier   | Gate    | Where                                                                                                                                                                          | Read                                                     | Lightest depth |
| ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- | -------------- |
| Floor  | 54, 67  | `HeroSection.astro:51`, `Newsletter.astro:48`, `Footer.astro:119`, `HorizontalSongScroller.tsx:26`, `LyricsSongDisplay.tsx`, `SectionHeading.astro:18`, `LyricsBlock.astro:43` | Tracked capital labels and headings                      | polish         |
| Floor  | 63      | `SongHeader.astro` fact separators, `LyricsSongDisplay.tsx` count dot                                                                                                          | Dot separators and a decorative dot                      | polish         |
| Floor  | 6a      | `HeroSection.astro:16`                                                                                                                                                         | Hero sized with `svh` on phones and `h-screen` from `lg` | polish         |
| Floor  | 18      | `Newsletter.astro:52`                                                                                                                                                          | The benefits row loops past 5 seconds with no pause      | polish         |
| Floor  | 40      | `LyricsNavigation.tsx` search field, `LyricsModes.tsx` selects, footer `/40` text                                                                                              | Contrast under threshold                                 | polish         |
| Reflex | 6b      | `HeroSection.astro`                                                                                                                                                            | Four items stacked on the centre line                    | restyle        |
| Reflex | 64, 66  | `Footer.astro:119`                                                                                                                                                             | A mono "You're at" path strip                            | polish         |
| Finish | F1, F22 | `en.ts` straight apostrophes, `Footer.astro:131` and `SongDescription.astro` justified text without hyphens                                                                    | Typesetting detail                                       | polish         |
| Finish | F25     | Shinzou concert section on `/`                                                                                                                                                 | Phones never get it                                      | full           |

Passed or dismissed: 9 (the home page changes surface between sections), 62 (reveals and hidden start states are script only), 70 and 85 (the newsletter close links out to the official sign-up and claims nothing), 47a to 47c and 84 (no fake product or window chrome).

Against the live site the rendered run no longer reports unreadable focus rings (26a, on `/` and the song pages), a second sticky element at the top (56), covered text on `/` (73) or the React hydration error on `/`.
