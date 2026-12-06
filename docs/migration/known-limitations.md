# Known limitations

Behaviour that was measured, understood and left as it is. Each entry says why.

## Lyrics island fails to load

On a song page with lyrics, the static lyrics block hides itself once the island is mounted. If the island chunk never loads (blocked or failed request), the page shows only the first two languages and the tabs do nothing. The per-language links stay visible, so the third language is one click away at `/search/<song>/<lang>`.

Gating the hiding on hydration was tried and rejected: layout shift on song pages rose from about 0.003 to 0.23 to 0.59 (the static block is 9299px tall, the hydrated view 4813px), and it deadlocks `client:visible`, because the `display: contents` slot never intersects the viewport.

## Reduced motion and scripting off

The pinned scroll sections need motion. With `prefers-reduced-motion: reduce` or scripting off, the home page is a stacked static layout about half as tall as the animated one (about 14k against 28k px at 1440 wide). All content stays reachable. The old Next site ignored the setting. The cover marquee is the one exception: it stays a native horizontal scroller, with decorative covers that also appear in the timeline.

With motion allowed at 768px and up, the timeline renders stacked until its script sets `data-pinned`, then switches to the horizontal layout. A visitor who scrolls into it before the script has run on a very slow load can see one jump.

## Breakpoints

`globals.css` defines `3xl` and `4xl` in px while the Tailwind defaults are rem, so a `3xl:` or `4xl:` utility loses to an `md:` or `lg:` utility on the same element and property. The old Next site had the same stylesheet and the same dead utilities, so this is parity. Dead today, all in the timeline: the card title and Japanese-title `3xl:text-*`, the header `3xl:px-16`, `3xl:py-10`, `3xl:text-8xl`, `3xl:text-3xl`, `3xl:text-xl`, and the track `3xl:...pb-12`.

## Parity quirks kept on purpose

- Titles of one character (`唱`, `踊`, `0`) cannot be found by search: the search needs two characters, as before.
- The timeline year is fixed at build time and the footer's GitHub numbers are fetched once per build (one tokenless attempt, left empty if rate limited). Both refresh on the next deploy.
- On landscape phones (844x390, 932x430) 15 of the 64 timeline cards are never visible while the timeline is pinned. Inherited from the old layout.
- 105 of 106 song pages have no lyrics yet and keep the "Lyrics" title and description, as before.

## Installs are not pinned

`bun.lock` is gitignored (as it was at the start of the migration), so every Vercel build and every CI run resolves dependencies inside their caret ranges. A new minor release can break a content-only deploy. Committing `bun.lock` is the fix and is the owner's call.
