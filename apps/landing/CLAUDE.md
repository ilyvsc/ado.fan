# Landing Guidelines

Guidance for LLM when working in `apps/landing`. The root [`CLAUDE.md`](../../CLAUDE.md) applies as well.

The landing is the public site at ado.fan. It reads the content repo from `content/` and builds to static files. It never imports from `apps/admin`.

## Astro Rules

- `output: "static"`. No adapter, no server routes, no Prisma, no better-auth, no Radix, no shadcn, no `pg`.
- Astro components by default. React only inside the islands listed below. React icon components rendered without a `client:` directive become static HTML and are not islands.
- Content collections use `glob` loaders and validate every file with `z` from `astro/zod`. Invalid content fails the build with the file path in the error. The schema lives here and is never shared with the admin.
- Data helpers are small functions over `getCollection`. Nothing is cached; the build is the cache.
- Tailwind v4 through `@tailwindcss/vite`. Colour only from the variables in `styles/globals.css`, see [`DESIGN.md`](../../DESIGN.md).
- GSAP only for scroll and motion (timelines, ScrollTrigger, `ScrollSmoother` on the home page, `Observer` for gestures), in plain `<script>` modules or the search island, loaded only on the pages that use them. Kill triggers on cleanup. No `@gsap/react`.
- Dark mode and the song theme need no React: a short inline script in the layout head sets the class on `<html>` before paint, and the song theme is a `data-theme` attribute plus CSS custom properties set at build.
- Covers stay on `r2.ado.fan`: a plain `<img>` with `width`, `height` and `loading="lazy"`. No Astro image pipeline.
- Lyrics are rendered to HTML at build. No client-side markdown.
- Fetch current docs with `npx ctx7@latest` before writing any Astro, `@astrojs/react` or Vercel API.

## Islands

Exactly two pages load React: `/search` and `/search/<song>`. Every new hydration directive needs a written reason, added to this list in the same change. No reason, no island.

- `/search`, `client:idle`: search, filters, sort, view mode, pagination, URL state, favorites and recently viewed. Real client state over the build-time song index, passed as props. The default view is already in the HTML, so it can wait for the first idle moment, and it cannot wait for visibility because the controls are at the top of the page. With scripting off the island is hidden and a `<noscript>` list holds every song link.
- `/search/<song>` lyrics modes, `client:visible`: tabs, compare and lined modes with URL sync. React is there for real state (mode, languages, font size) plus URL sync. It mounts only when the song has lyrics. All languages are already in the HTML: the static block is the island's slot, so it stays readable without scripts and keeps the language page links after hydration. Favorites and recently viewed are plain scripts, not islands.
- On the home page, a change that alters page height after load dispatches `LAYOUT_CHANGE_EVENT` from `src/shared/lib/events.ts` on `window`, or calls `announceLayoutChange()` from `src/features/home/motion.ts`, so that module refreshes ScrollTrigger. Its listener there is the only one, so the other pages (search, song) do not dispatch it. The footer reveal is an `IntersectionObserver` in `src/shared/lib/reveal.ts` and needs no refresh. Do not dispatch it from scroll-driven loading: a refresh cancels a smooth scroll in flight.

The `client:` choices above hold unless measurement says otherwise.

## Home Page

- The timeline is computed at build: `timelineSongs(songs, timelineConfig, new Date().getFullYear())`. The year is frozen at build time, so a new year's releases join only with a build made in that year. This is accepted (Finding 9).
- Section markup is the static, readable layout. Pins, horizontal travel, stacked cards and hidden start states are added by script, only when motion is allowed.
- Pinned ScrollTriggers carry `refreshPriority` in page order (story 4, concert video 3, concert stack 2, timeline 1), so they are measured before the triggers below them. A new pin needs its own place in that order.
- `ScrollSmoother` wraps the home page in `#smooth-wrapper` / `#smooth-content` (`src/shared/lib/smooth-scroll.ts`). CSS `sticky` and `fixed` do not work inside it: pin with ScrollTrigger, and put fixed controls outside the wrapper. Scroll from script with `glideTo` / `jumpTo`, never `window.scrollTo`.

## SEO Checklist

Every page, checked by `scripts/check-site.ts`:

- Title is `%s - ado.fan`, at most 65 characters. Song titles carry the Japanese title in parentheses.
- Description is 70 to 160 characters. Title and description are unique per page.
- One `h1`.
- A canonical URL.
- Open Graph and Twitter tags.
- JSON-LD that parses.
- `<html lang="en">`. Lyrics blocks carry their own `lang`: `ja`, `en`, and `ja-Latn` for romaji.
- Per-language lyrics pages link their siblings with `rel="alternate"` and `hreflang`.
- Every sitemap URL resolves.

One `PageHead` component builds the head. Do not write head tags by hand in a page. `@vercel/analytics` runs through its plain `inject` call.

The em dash rule applies to UI pages only, not to `/search/**`, because lyrics and descriptions are content.

## UI Copy

- UI strings live in one typed dictionary: `src/i18n/ui/en.ts`. Components read it through `t(key)`. A missing key is a type error. Plurals use `Intl.PluralRules`.
- No hardcoded user-facing strings in components or pages. No translation macros and no catalog files.
- `LyricsLanguage` (`en`, `ja`, `romaji`, and any language file found in content) is not `UiLocale` (`en`). Do not mix them.

## Folder Conventions

- `src/pages/` routing only. A route file composes a feature and sets the head.
- `src/features/<domain>/` domain code.
- `src/shared/` cross-feature reuse.
- `src/i18n/` the dictionary and the `t(key)` helper.
- Inside a feature or section: a single-file section stays flat; a section with 2+ files gets its own folder.
- Aliases resolve inside `apps/landing` only.

## Dependencies

Keep: `astro`, `@astrojs/react`, `react`, `react-dom`, `gsap`, `tailwindcss`, `@tailwindcss/vite`, `clsx`, `tailwind-merge`, `lucide-react`, `@icons-pack/react-simple-icons`, `@vercel/analytics`. `z` comes from `astro/zod`.

Never: `next`, `next-themes`, `@gsap/react`, `radix-ui`, any `@radix-ui/*`, `class-variance-authority`, `sonner`, `react-day-picker`, `react-colorful`, `react-hook-form`, `@hookform/resolvers`, `react-markdown`, `gray-matter`, `tw-animate-css`, `@prisma/*`, `better-auth`, `@refinedev/*`, `@tanstack/react-table`, `dotenv`, `tsx`.

Nothing else is added for what a few lines or a platform feature does.
