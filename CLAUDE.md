# Guidelines

Guidance for LLM when working in this repository.

## Repository

A bun workspace with two apps:

- `apps/landing`: Astro, static output. It is the public site at ado.fan. Read [`apps/landing/CLAUDE.md`](./apps/landing/CLAUDE.md) before touching it.
- `apps/admin`: Next.js App Router, Prisma and better-auth. It is the content admin, not the public site. Read [`apps/admin/CLAUDE.md`](./apps/admin/CLAUDE.md) before touching it.

Rules that bind both:

- Apps never import each other. Each `tsconfig` includes only its own tree and defines no alias that points outside it. A cross-app import fails typecheck.
- Code both apps need and that is tiny (for example `lib/color.ts`) is copied, never shared through a package.
- The content repo is the only interface between the apps. Admin's exporter writes the fixtures layout, landing reads it from `content/`. `bun run content:pull` fetches it; `content/` is gitignored and is not a submodule.
- [`DESIGN.md`](./DESIGN.md) records the existing design: tokens, song themes, dark mode, fonts and breakpoints. It is a locked system, not a suggestion.

## Process Rules

Hard Rules:

- Never assume file contents, paths, or project structure. Verify first.
- Never use arbitrary TailwindCSS classes or hardcoded values.
- Never use `npm`, use `bun` or `pnpm`.
- Never add comments unless explicitly requested. A deliberate shortcut gets a short `ponytail:` note only where the repo already uses one.
- Never hydrate a component (a React client component, an Astro `client:` directive) unless interactivity requires it.
- Landing UI copy comes only from the typed dictionary `src/i18n/ui/en.ts` through `t(key)`. Never hardcode it.

Preferred Patterns:

- Prefer existing abstractions over creating new ones.
- Prefer early returns over nested conditionals.
- Prefer composition over duplication.
- Nothing is added for what a few lines or a platform feature does.

Commit by explicit path.

## Gates

`bun run check` is the gate. It pulls the content, syncs Astro, runs `oxfmt --check .` and `oxlint --deny-warnings .`, typechecks both apps, `scripts/`, `tools/` and the root configs, runs the tests, builds the landing and runs `scripts/check-site.ts`. A task is not done until it passes.

## Icon Libraries

- General UI icons → Use `lucide-react`
- Brand icons → Use `@icons-pack/react-simple-icons`
- NEVER hardcode SVG icons inline
- NEVER create custom icon components when library icons exist

## Styling Implementation

1. PRIMARY SOURCE: CSS variables in the app's `styles/globals.css`
2. FALLBACK: Tailwind color utilities (only if variables don't exist)
3. NEVER: Hardcoded `hex`/`rgb`/`hsl` values

### Available CSS Variables

Check `styles/globals.css` for current list. Common variables:

- `--color-ado-primary`
- `--color-ado-primary-foreground`
- `--color-ado-secondary`
- `--color-ado-secondary-foreground`
- `--color-background`
- `--color-foreground`
- `--color-muted-foreground`

### Theme colors

For song theme colors, use `lib/color.ts` (admin copy: [`apps/admin/shared/lib/color.ts`](./apps/admin/shared/lib/color.ts)).
`getContrastColor` picks readable white or black text from a six-digit hex
color. `getThemeSurface` makes a softer `oklch()` background from that same
color. Use both results together for themed sections. Per-song values reach CSS as custom properties only.

### Hallmark floor

Every new surface: tokens at `:root` only, no `transition: all`, never animate width, height, top or left, `overflow-x: clip` on `html` and `body`, visible `:focus-visible`, a reduced-motion fallback, content readable with scripting off.

### Common Mistakes & Corrections

```tsx
<div className="mt-[32px] w-[250px] bg-[#3b82f6] text-[14px]" /> // incorrect
<div className="mt-8 w-64 bg-blue-500 text-sm" /> // correct
```

```tsx
<div className="bg-[linear-gradient(to right, #3b82f6, #8b5cf6)]" /> // incorrect
<div className="bg-linear-to-r from-blue-500 to-purple-500" /> // correct
```

```tsx
<div className="bg-blue-500 text-white" /> // incorrect
<div className="bg-ado-primary text-ado-primary-foreground" /> // correct
```

Merge conditional classes with `cn()` from the app's `lib/utils`:

```tsx
<div
  className={cn("base-class", condition && "conditional-class", className)}
/>
```

## References

Load relevant installed skills before work. Each link points to its instruction
file.

Every task:

- [caveman](./.claude/skills/caveman/SKILL.md) - Keep the solution simple.
- ponytail - Laziest solution that works (plugin skill, no file in this repo).
- [antislop](./.claude/skills/antislop/SKILL.md) - The core filter.
- [antislop-code](./.claude/skills/antislop-code/SKILL.md) - Code comment hygiene.
- [antislop-ui](./.claude/skills/antislop-ui/SKILL.md) - UI and visual rules.
- [antislop-copywriting](./.claude/skills/antislop-copywriting/SKILL.md) - Copy and tone.
- [antislop-human](./.claude/skills/antislop-human/SKILL.md) - Contrast, keyboard, focus and states.
- [antislop-layoutmobile](./.claude/skills/antislop-layoutmobile/SKILL.md) - Layouts from phone to desktop.

Any new or changed surface:

- [hallmark](./.claude/skills/hallmark/SKILL.md) - Pre-flight reads `DESIGN.md`; run `sloplint --render` before handing back.

Web (both apps):

- [seo-audit](./.claude/skills/seo-audit/SKILL.md) - SEO, metadata, and search optimization.
- [web-design-guidelines](./.claude/skills/web-design-guidelines/SKILL.md) - UI design, layout, and user experience.

Landing only:

- [gsap-scrolltrigger](./.claude/skills/gsap-scrolltrigger/SKILL.md) - ScrollTrigger animations. GSAP timelines and ScrollTrigger only, in plain `<script>` modules, no `@gsap/react`.

Admin only (`apps/admin`):

- [better-auth](./.claude/skills/better-auth/SKILL.md) - Providers, MFA, passkeys, and plugins.
- [react-best-practices](./.claude/skills/react-best-practices/SKILL.md) - Performance, rendering, and state.
- [react-patterns](./.claude/skills/react-patterns/SKILL.md) - Components, hooks, and reuse.
- [react-doctor](./.claude/skills/react-doctor/SKILL.md) - React diagnostics.
- [nextjs-data-fetching](./.claude/skills/nextjs-data-fetching/SKILL.md) - Data fetching, caching, Server Actions, and loading states.

Load all applicable skills and rules for every task.
