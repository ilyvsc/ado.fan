# Design: ado.fan

This file records the existing design of ado.fan. It is not a redesign and adds no tokens: every value below is read from `apps/admin/styles/globals.css` and `apps/admin/styles/fonts.ts`. The landing app carries the same tokens over. Change the stylesheet first, then this record. Every Hallmark run reads it as the locked system.

## System

- Default theme: one primary colour, with the secondary colour aliased to it.
- Song themes: four, selected by `data-theme` on `:root`: `shoka`, `himawari`, `uta`, `sakura-biyori-time-machine`. Each one replaces the four `--color-ado-*` tokens.
- Dark mode: the `dark` class on `:root`. It overrides three general tokens and leaves the ado colours to the active theme.
- Japanese text: `:lang(ja)` switches to the Japanese sans stack with a line height of 1.9. The landing excludes `ja-Latn`, so romaji keeps the Latin stack.
- Song colour on a page: the landing sets `--theme-surface` and `--theme-contrast` at `:root` to the background and foreground; a themed song page overrides both together.
- Selection: primary background with primary foreground text. Inside `.bg-ado-primary` the background mixes secondary with 15% of secondary foreground in oklab; inside `.bg-ado-secondary` it mixes primary with 15% of primary foreground.
- Admin-only shadcn tokens live in `apps/admin/styles/admin.css` and are not part of the public design.

## Tokens

`apps/admin/styles/globals.css` is the source of truth. Default theme and general colours:

```css
@theme {
  --color-ado-primary: hsl(195.79, 98%, 19%);
  --color-ado-primary-foreground: hsl(0 0% 98%);
  --color-ado-secondary: var(--color-ado-primary);
  --color-ado-secondary-foreground: var(--color-ado-primary-foreground);

  --color-background: hsl(0 0% 100%);
  --color-foreground: hsl(240 10% 3.9%);
  --color-muted-foreground: hsl(240 10% 15%);
}
```

Song themes, each a `:root[data-theme="<name>"]` block:

| Theme                        | Primary              | Primary foreground  | Secondary            | Secondary foreground |
| ---------------------------- | -------------------- | ------------------- | -------------------- | -------------------- |
| `uta`                        | `hsl(324 48% 56%)`   | `hsl(0 0% 98%)`     | `hsl(356 64% 50%)`   | `hsl(0 0% 98%)`      |
| `himawari`                   | `hsl(53, 93%, 59%)`  | `hsl(240 10% 3.9%)` | `hsl(205 63% 44%)`   | `hsl(0 0% 98%)`      |
| `shoka`                      | `hsl(0 100% 39%)`    | `hsl(0 0% 98%)`     | primary              | primary foreground   |
| `sakura-biyori-time-machine` | `hsl(343, 79%, 82%)` | `hsl(240 10% 4%)`   | `hsl(182, 14%, 48%)` | `hsl(0 0% 98%)`      |

Dark mode, `:root.dark` and `:root[data-theme].dark`:

```css
--color-background: hsl(240 10% 4%);
--color-foreground: hsl(0 0% 98%);
--color-muted-foreground: hsl(0 0% 85%);
```

## Type

The stacks come from the `@theme` block. The faces, weights and fallbacks come from `fonts.ts`. The loader is framework-specific; the faces, weights and fallbacks are the design.

| Token             | Stack                                                                                                                | Face and weights                               |
| ----------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `--font-sans`     | `var(--font-inter)`, `system-ui`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `Roboto`, `Arial`, `sans-serif` | Inter, latin, 400 500 600 700, swap, preloaded |
| `--font-serif`    | `var(--font-gambarino)`, `Georgia`, `Times New Roman`, `serif`                                                       | Gambarino, local woff2 and woff, 400, swap     |
| `--font-jp-sans`  | `var(--font-jp-sans)`, `Hiragino Sans`, `Yu Gothic`, `Meiryo`, `sans-serif`                                          | Noto Sans JP, 400 600, swap                    |
| `--font-jp-serif` | `var(--font-jp-serif)`, `Yu Mincho`, `Hiragino Mincho ProN`, `serif`                                                 | Noto Serif JP, 500, swap                       |

The landing names one home page size: `--text-hero` is `clamp(min(12rem, 56vw), 22vw, 18rem)`, the artist name in the hero. The `56vw` floor only applies under about 343px, where 12rem no longer fits on one line.

The `writing-vertical` utility sets `writing-mode: vertical-rl` for the year numerals of the timeline from 768px up.

## Breakpoints

Four are added to the Tailwind scale: `xs` 420px, `2xl` 1536px, `3xl` 1920px and `4xl` 2560px. The other breakpoints are not redefined here.

## Motion

- Under `prefers-reduced-motion: reduce`, `animation`, `transition` and `scroll-behavior` are switched off for every element and pseudo-element, with `!important`.
- `html` sets `overflow-anchor: none`, because Firefox scroll anchoring fights GSAP ScrollTrigger pins.
- On the landing, the footer and the song credits fade in once from `--spacing(5)` below with `--ease-reveal`. An IntersectionObserver sets `data-reveal`; without scripting or with reduced motion nothing is hidden.
- `--animate-glide` is the 18 second linear loop of the newsletter benefits row on the landing. Under reduced motion the row does not move and wraps instead.
- On the landing home page, with reduced motion or without scripting, the story panels and concert cards stack in normal flow, the timeline stacks vertically at every width with one song column below 1536px and two from there, and the concert scrub video is not shown. The horizontal pinned travel exists only while scripting runs and motion is allowed.

## Rules

- Colour comes only from the variables above. No hex, rgb or hsl in components.
- Per-song colours reach CSS as custom properties. Text colour and surface come from `getContrastColor` and `getThemeSurface` in `lib/color.ts`, used together.
- New surfaces meet the Hallmark Floor: tokens at `:root` only, no `transition: all`, no animated width, height, top or left, `overflow-x: clip` on `html` and `body`, visible `:focus-visible`, a reduced-motion fallback, content readable with scripting off.

## Exports

`apps/admin/styles/globals.css` in this project. No other format is kept.
