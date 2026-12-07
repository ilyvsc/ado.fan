# Contributing to ado.fan

Thanks for helping with ado.fan. Small fixes, better writing, design work,
documentation, lyrics, and code are all useful.

## Start here

- Use [GitHub Discussions](https://github.com/ilyvsc/ado.fan/discussions) for
  questions and early ideas.
- Look through open issues and discussions before starting work.
- For an outside contribution, make a fork and a short branch name such as
  `fix/lyrics-search` or `docs/translation-guide`.
- Follow the [local setup guide](README.md#quick-start) before you begin.

> [!NOTE]
> Bun is the usual workflow for this project. You may use another modern
> package manager, but please do not use `npm` or commit another lockfile.

## A normal contribution

1. Start from `develop` unless a maintainer asks for a different branch.
2. Make the smallest change that solves the problem.
3. Update related text, translations, or documentation.
4. Run the checks for your change.
5. Open a pull request against `develop`.

Commit messages are easiest to read when they explain the change. The project
often uses prefixes such as `fix:`, `feat:`, and `docs:`.

> [!IMPORTANT]
> Keep one pull request about one problem. If you find another problem while
> working, open a new issue or pull request for it.

## Where code lives

The repository is a Bun workspace with two apps. They never import each other,
and the content repo is the only link between them. Read the guide of the app you
touch before you start: [`apps/landing/CLAUDE.md`](apps/landing/CLAUDE.md) and
[`apps/admin/CLAUDE.md`](apps/admin/CLAUDE.md).

| Path                                  | What belongs there                                          |
| ------------------------------------- | ----------------------------------------------------------- |
| `apps/landing/src/pages/`             | Routes only. A route composes a feature and sets the head.  |
| `apps/landing/src/features/<domain>/` | Landing components, scripts, and logic for one domain.      |
| `apps/landing/src/shared/`            | Landing code reused across features.                        |
| `apps/landing/src/i18n/`              | The typed UI dictionary and the `t(key)` helper.            |
| `apps/admin/app/`                     | Admin routes, layouts, and route handlers.                  |
| `apps/admin/features/<domain>/`       | Admin feature components, hooks, and logic.                 |
| `apps/admin/shared/`                  | Admin components, hooks, providers, schemas, and utilities. |
| `apps/admin/server/db/`               | Database access, serialization, and the content exporter.   |
| `apps/admin/prisma/`                  | Schema, migrations, and generated client.                   |

The `@/` aliases resolve inside their own app only. Do not write a path that
reaches into the other app. If both apps need a tiny helper, copy it.

For a small section, keep one file at the feature level. When it grows to two
or more files, give it its own folder.

> [!IMPORTANT]
> Code both apps need stays duplicated on purpose. Do not add a shared package.

## Writing code

### Types and data

The project uses strict TypeScript. Please keep types useful instead of using
`any` to get past an error.

- Reuse an existing type before adding a new one.
- Validate form, route, and outside-service data with the existing Zod schemas.
- Return early instead of adding deep nested conditions.
- Remove unused imports, variables, and dead code.

### Styling and UI

- Use Tailwind CSS v4 and the semantic variables in the app's `styles/globals.css`.
- Avoid TailwindCSS hardcoded values such as `text-[10px]`, hardcoded colors, and inline SVGs icons.
- Use `lucide-react` for UI icons and `@icons-pack/react-simple-icons` for brand icons.
- In the landing, build conditional classes with `class:list` in Astro files and `clsx` in React. In the admin, use `cn` from `@/lib/utils`.
- In the admin, reuse shadcn/ui and Radix primitives when they fit. The landing uses neither.
- Respect reduced-motion settings. The landing uses GSAP ScrollTrigger in plain `<script>` modules only where animation adds value. The admin does not use GSAP.
- Every page must stay readable with scripting off. Add React only where the landing guide lists an island.

[DESIGN.md](DESIGN.md) records the design tokens, song themes, dark mode, fonts,
and breakpoints. It is a locked system, so change the stylesheet first and then
that record.

#### Theme colors

For song themes, you may use the `color.ts` helper. Each app keeps its own copy:
[apps/landing/src/shared/lib/color.ts](apps/landing/src/shared/lib/color.ts) and
[apps/admin/shared/lib/color.ts](apps/admin/shared/lib/color.ts).

- `getContrastColor(hex)` picks `"white"` or `"black"` text from a six-digit hex color.
  It uses WCAG lightness. Light colors get black text and dark colors get white text.
- `getThemeSurface(hex)` creates a calmer `oklch()` background from the same color.
  It keeps the hue and limits strong saturation.

### Website text

Landing text comes only from the typed dictionary
[`apps/landing/src/i18n/ui/en.ts`](apps/landing/src/i18n/ui/en.ts), read with
`t(key)`. Do not hardcode user-facing strings in components or pages. Admin text
is plain English written in the components; there is no translation layer.

### Songs, lyrics, and translations

Song, album, and lyrics data lives in the content repo, not in this repository.
The landing reads it from `content/` (see [Check your work](#check-your-work)).
Lyrics are one Markdown file per language under
`songs/<song>/lyrics/<language>.md`. Changes reach the content repo through the
admin or a pull request there. [docs/deploy.md](docs/deploy.md) describes how a
merged content change reaches the site.

## Database changes

If you change `apps/admin/prisma/schema.prisma`:

1. Make the schema change.
2. Run `bun run --cwd apps/admin db:dev` to create and apply a local migration.
3. Read the SQL in `apps/admin/prisma/migrations/`.
4. Run `bun run --cwd apps/admin db:generate`.
5. Include the schema and migration in the pull request.

> [!WARNING]
> Do not edit `apps/admin/prisma/generated/` or change a migration that is
> already merged. Create a new migration for later database changes.

## Check your work

Before opening a pull request, run from the repository root:

```sh
bun run check
```

It pulls the content, syncs Astro, checks formatting with oxfmt and linting with
oxlint, typechecks both apps, `scripts/`, `tools/` and the root configs, runs the tests, builds the landing, and then runs
`scripts/check-site.ts` and `scripts/check-urls.ts` against the build. It needs
Git access to the content repo, see the [README](README.md#get-the-content). To
fix formatting, run `bun run format`.

Run these too when they apply:

- For a change in the admin, a production build, the same one CI runs:

  ```sh
  CIRCLE_NODE_TOTAL=3 bun run --cwd apps/admin build
  ```

- For a database schema change:

  ```sh
  bun run --cwd apps/admin db:dev
  bun run --cwd apps/admin db:generate
  ```

> [!IMPORTANT]
> The admin build generates the Prisma client. It needs a valid
> `apps/admin/.env` with `DATABASE_URL` and `NEXT_PUBLIC_CDN_URL` set. In
> production mode better-auth also needs a `BETTER_AUTH_SECRET`, see
> [docs/deploy.md](docs/deploy.md).

## Open a pull request

A pull request is easier to review when it has:

- [ ] A short summary of the problem and solution.
- [ ] Links to related issues or discussions.
- [ ] Screenshots or a short recording for UI changes, including mobile when it matters.
- [ ] Migration details for database changes.
- [ ] Translation context, source language, and credit when needed.

> [!WARNING]
> Do not include credentials, generated files, unrelated refactors, or
> repository-wide formatting changes in a pull request.

Reply to review feedback with follow-up commits. Do not force-push away review
context unless someone asks you to.

## License and attribution

By contributing, you agree that original code uses GPL-3.0 and original
non-code assets use CC BY-NC-SA 4.0. See [LICENSE](LICENSE) for details. This
is an unofficial fan project, so please respect the rights of Ado, other rights
holders, translators, and contributors.
