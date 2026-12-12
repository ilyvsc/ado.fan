# Admin Guidelines

Guidance for LLM when working in `apps/admin`. The root [`CLAUDE.md`](../../CLAUDE.md) applies as well.

The admin is the content admin. Public pages belong to `apps/landing`; do not add public routes here. It never imports from `apps/landing`. Its only link to the landing is the content repo: the exporter in `server/db/export` writes the fixtures layout.

## Technology Stack & Patterns

### Core Stack

- Next.js App Router (current stable)
- React 19
- TypeScript (strict mode enabled)
- Tailwind CSS v4
- Prisma ORM + PostgreSQL
- better-auth
- shadcn/ui + Radix UI primitives

GSAP is not used in the admin. Do not add it.

### Patterns Rules

Hard Rules:

- Never create client components unless interactivity requires them.
- Never import from `apps/landing`.

Preferred Patterns:

- Prefer Server Components.
- Prefer existing abstractions over creating new ones.
- Prefer early returns over nested conditionals.
- Prefer composition over duplication.

Admin UI copy is plain English written in the components. There is no translation layer.

### Folder Conventions

- `app/` routing only; `features/<domain>/` domain code; `shared/` cross-feature reuse; `server/db/` data layer; `types/` shared domain types (`@/types/*`); `admin/` the admin screens (actions, auth, components, tables, forms).
- Inside a feature/section dir: single-file section stays flat; a section with 2+ files gets its own folder.
- Import via aliases, never deep `@/shared/*` paths:

| Alias          | Resolves to         |
| -------------- | ------------------- |
| `@/lib`        | `shared/lib`        |
| `@/hooks`      | `shared/hooks`      |
| `@/schemas`    | `shared/schemas`    |
| `@/providers`  | `shared/providers`  |
| `@/components` | `shared/components` |
| `@/constants`  | `shared/constants`  |
| `@/i18n`       | `shared/i18n`       |
| `@/db`         | `server/db`         |
| `@/types`      | `types`             |
| `@/*`          | the app root        |

The aliases live in `tsconfig.json` and stay inside `apps/admin`.

## Prisma and Database

- The schema is `prisma/schema.prisma`; migrations are in `prisma/migrations`. The generated client is gitignored; `bun run build` runs `prisma generate`.
- Scripts: `db:generate`, `db:dev` (new migration), `db:deploy` (apply migrations), `db:seed`, `db:studio`.
- Data access goes through the query functions in `server/db` (`@/db/queries/*`, `@/db/sync`). Components import those, not the Prisma client.

## Authentication

better-auth with GitHub sign-in and role-based access. Server helpers are in `admin/auth/server.ts`, the route guard in `admin/auth/guard.ts` and the browser client in `admin/auth/client.ts`. Load the better-auth skill before changing providers, sessions or roles.

## Skills

Admin only, from the root `CLAUDE.md` list: better-auth, react-best-practices, react-patterns, react-doctor and nextjs-data-fetching.
