# React Doctor false positives

Each entry is valid only while every predicate still holds. Scanner: react-doctor 0.9.23.

## react-doctor/server-auth-actions: `stashInviteToken`

File: `apps/admin/admin/actions/invites.ts`.

Predicates:

- The action only sets the `invite_token` cookie in the caller's own browser. It reads and writes no database row.
- It is the anonymous step of invite acceptance, so no session exists yet.
- The token is validated server-side in better-auth `databaseHooks.user.create.before` (`apps/admin/admin/auth/server.ts`): a missing cookie, or an invite that is missing, used, revoked or expired, throws FORBIDDEN, and the role comes from `invite.role`.
- Every other export of the file calls `requireSuperadmin()` first.

## react-doctor/no-fetch-response-used-without-status-check: `githubGraphql`

File: `apps/admin/shared/lib/github-sync.ts`.

Predicates:

- The body is read on purpose before the status check because GitHub reports GraphQL failures, including 4xx ones, in an `errors` payload.
- `!response.ok` is checked right after parsing and throws.
- `apps/admin/tests/github-sync.test.ts` locks both paths: a 401 with an `errors` body and a non-JSON 502 body.

## react-doctor/no-array-index-as-key: `GenericForm`

File: `apps/admin/admin/forms/form.tsx`.

Predicates:

- `config` is an object literal built in `useMemo` by `admin/forms/models/songs.tsx` and `albums.tsx`, the only two callers; its groups are never filtered, sorted or reordered at runtime.
- Both callers pass `tabs`, so the flagged `groups` branch is not reached today, and groups have no unique id (`title` is optional).

## react-doctor/only-export-components: `field-utils.tsx`

File: `apps/admin/admin/forms/modules/fields/field-utils.tsx`.

Predicates:

- The module exports no React component (only class-name constants, two JSX element constants and `getPlaceholder`), so it is not a Fast Refresh boundary.
