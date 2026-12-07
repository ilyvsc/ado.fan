[![Adobum][banner-image]][website-url]

<div align="center">

[![Build CI Status][ci-badge]](https://github.com/ilyvsc/ado.fan/actions/workflows/ci.yml)
[![contributions welcome][contributions-badge]](CONTRIBUTING.md)
[![code style][oxfmt-badge]](https://oxc.rs/docs/guide/usage/formatter)
[![Website][uptime-badge]][website-url]
[![Join Ado Hangout Discord!][discord-badge]][fan-discord]

<p>
<br>
A fan tribute to the Japanese artist Ado.
<br>
<sub>
  Built with 💙 by
  <a href="https://github.com/ilyvsc/ado.fan/graphs/contributors">
    fans.
  </a>
  Powered by passion, not profit.
</sub>
</p>

</div>

## Table of Contents

- [Project overview](#project-overview)
- [Documentation](#documentation)
- [Stack](#stack)
- [Quick start](#quick-start)
- [Commands](#commands)
- [Project layout](#project-layout)
- [Contributing](#contributing)
- [License](#license)

## Project overview

**ado.fan** is a non-commercial fan-made website about the Japanese singer Ado.
It brings together discography information, lyrics, music videos, news, and fan
community resources.

The repository is a Bun workspace with two apps that never import each other:

- `apps/landing` is the public site at ado.fan: static Astro output, no server.
- `apps/admin` is the content admin: Next.js with a PostgreSQL database.

The content repo is the only link between them. The admin's exporter writes
songs, lyrics, and albums to it as files, and the landing reads those files at
build time.

The project is under active development. Discuss ideas and larger proposals in
[GitHub Discussions](https://github.com/ilyvsc/ado.fan/discussions).

## Documentation

| Audience                                                         | Guide                              |
| ---------------------------------------------------------------- | ---------------------------------- |
| Code, design, documentation, data, and pull-request contributors | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Deploying and moving the domain                                  | [docs/deploy.md](docs/deploy.md)   |
| Design tokens, song themes, fonts, and breakpoints               | [DESIGN.md](DESIGN.md)             |
| Local setup and available commands                               | This README                        |

## Stack

- Bun workspaces and strict TypeScript
- Landing: Astro (static output), Tailwind CSS v4, and GSAP ScrollTrigger. React
  runs only on `/search` and `/search/<song>`.
- Admin: Next.js, React 19, Tailwind CSS v4, shadcn/ui and Radix UI, Prisma ORM
  with PostgreSQL, and better-auth
- oxlint and oxfmt for linting and formatting

## Quick start

### Prerequisites

- [Bun](https://bun.sh/)
- Git access to the content repo (`ilyvsc/ado-fan-fixtures` by default)
- For the admin only: a PostgreSQL database and its `DATABASE_URL`

> [!NOTE]
> This documentation uses `bun` because continuous integration uses Bun and
> Node 24. Do not use `npm`, and do not commit an additional lockfile.

### Clone and install

```sh
git clone git@github.com:ilyvsc/ado.fan.git
cd ado.fan
bun install
```

### Get the content

The landing builds from the `content/` folder, a clone of the content repo.
`content/` is ignored by Git and is not a submodule.

```sh
bun run content:pull
```

The first run clones the repo, and later runs fast-forward it. Without
configuration it clones `ilyvsc/ado-fan-fixtures`, branch `main`, over SSH. To
change that, copy `sample.env` to `.env` in the repository root and set
`CONTENT_REPO`, `CONTENT_BRANCH`, and optionally `CONTENT_TOKEN`. With a token
the script clones over HTTPS.

### Run the landing

```sh
cp apps/landing/.env.example apps/landing/.env
bun run dev:landing
```

Open [http://localhost:4321](http://localhost:4321), the Astro default.
`PUBLIC_CDN_URL` is the base URL for remote images and defaults to
`https://r2.ado.fan`.

### Run the admin

Create the admin environment file and set the database URL for the database you
will use:

```sh
cp apps/admin/sample.env apps/admin/.env
```

| Variable              | Required | Purpose                                                               |
| --------------------- | -------- | --------------------------------------------------------------------- |
| `DATABASE_URL`        | Yes      | Connection string used by Prisma.                                     |
| `NEXT_PUBLIC_CDN_URL` | Yes      | Base URL for remote images. `next.config.ts` validates it at startup. |
| `NODE_ENV`            | No       | Local development defaults to `development`.                          |

The sign-in and sync variables (`BETTER_AUTH_*`, `GITHUB_*`, `CRON_SECRET`) are
listed in [docs/deploy.md](docs/deploy.md). For local work only, setting
`ADMIN_DEV_BYPASS=allow` skips sign-in and acts as a superadmin. Never set it on
a deployed project. Do not commit `.env` files or credentials.

Generate the Prisma client, apply local migrations, and optionally seed local
development data from the `content/` folder:

```sh
bun run --cwd apps/admin db:generate
bun run --cwd apps/admin db:dev
bun run --cwd apps/admin db:seed
```

> [!WARNING]
> `db:seed` clears and repopulates the local song, album, and lyrics tables.
> Use it only with a disposable local database.

Then start the admin:

```sh
bun run dev:admin
```

Open [http://localhost:3000](http://localhost:3000). Run
`bun run --cwd apps/admin db:studio` to inspect the local database with Prisma
Studio.

## Commands

Run these from the repository root:

| Command                | Purpose                                                                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run dev:landing`  | Start the Astro dev server.                                                                                                                                                         |
| `bun run dev:admin`    | Start the Next.js dev server with Turbopack.                                                                                                                                        |
| `bun run content:pull` | Clone or fast-forward the content repo into `content/`.                                                                                                                             |
| `bun run lint`         | Run oxlint across the repository, failing on warnings.                                                                                                                              |
| `bun run format`       | Format the repository with oxfmt. Review resulting changes before committing.                                                                                                       |
| `bun run typecheck`    | Typecheck both apps, `scripts/`, `tools/` and the root configs.                                                                                                                     |
| `bun run test`         | Run the landing and script tests and the lint rule tests.                                                                                                                           |
| `bun run check`        | The full gate: content pull, Astro sync, oxfmt and oxlint checks, typechecks, tests, the landing build, then `scripts/check-site.ts` and `scripts/check-urls.ts` against the build. |

App-level commands, run with `bun run --cwd <app> <script>`:

| Command                                | Purpose                                                                |
| -------------------------------------- | ---------------------------------------------------------------------- |
| `bun run --cwd apps/landing build`     | Pull the content, then build the static site into `apps/landing/dist`. |
| `bun run --cwd apps/landing preview`   | Serve the built site locally.                                          |
| `bun run --cwd apps/admin build`       | Generate Prisma files, then create a production build of the admin.    |
| `bun run --cwd apps/admin lint:fix`    | Run oxlint in the admin and apply available fixes.                     |
| `bun run --cwd apps/admin db:generate` | Regenerate Prisma client files.                                        |
| `bun run --cwd apps/admin db:dev`      | Create and apply local Prisma migrations.                              |
| `bun run --cwd apps/admin db:deploy`   | Apply existing migrations to a database.                               |
| `bun run --cwd apps/admin db:seed`     | Replace local database content with the data in `content/`.            |
| `bun run --cwd apps/admin db:studio`   | Open Prisma Studio.                                                    |

The generated Prisma client is ignored by Git. Commit migration files instead.
The admin build needs a valid `DATABASE_URL` and `NEXT_PUBLIC_CDN_URL`; see
[docs/deploy.md](docs/deploy.md) for the worker limit it needs on a shared
database.

## Project layout

```text
apps/landing/   Astro site: src/pages, src/features, src/shared, src/i18n, src/styles
apps/admin/     Next.js content admin: app/, features/, admin/, shared/, server/db/, prisma/
content/        Content repo checkout from content:pull (ignored by Git)
scripts/        Content pull, site checks, and URL checks
docs/           Deploy notes and migration records
tools/          Custom oxlint rules
```

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. It covers
repository conventions, validation, database changes, pull-request scope, and
licensing.

## License

This is an unofficial, non-commercial fan project. Original source code is
licensed under GPL-3.0, while original non-code assets are licensed under
CC BY-NC-SA 4.0. See [LICENSE](LICENSE) for copyright, trademark, and full
license details.

<!-- link definitions --urls-- -->

[website-url]: https://www.ado.fan/
[fan-discord]: https://discord.gg/ado1024

<!-- link definitions --other-- -->

[banner-image]: https://ado-shop.com/cdn/shop/files/Ado_BEST_5000x2000_banner_ENG2.jpg

<!-- link definitions --badges-- -->

[ci-badge]: https://github.com/ilyvsc/ado.fan/actions/workflows/ci.yml/badge.svg
[discord-badge]: https://img.shields.io/badge/Ado_Hangout-001219?logo=discord
[oxfmt-badge]: https://img.shields.io/badge/code_style-oxfmt-F7B93E.svg?labelColor=001219
[contributions-badge]: https://img.shields.io/badge/contributions-welcome-brightgreen?logo=github&color=blue&labelColor=001219
[uptime-badge]: https://img.shields.io/website?url=https%3A%2F%2Fado.fan&labelColor=001219
