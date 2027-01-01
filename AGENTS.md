# Agent notes for adastackio/umami

This repository is a self-hosted fork of [umami-software/umami](https://github.com/umami-software/umami), currently on Umami **3.1.0**. It is deployed to Vercel as `umami-metrics` with Neon Postgres and serves first-party analytics for `adastack.io` via `/stats/*`.

## Branch and merge rules

- The default branch is `master`.
- Keep custom changes isolated from upstream files so upstream syncs stay clean. Prefer new fork-only files over edits to upstream application source or `.github/workflows/ci.yml`.
- Always merge as `adastackio`. Never merge as `tuckpuck`.
- Squash and merge as `adastackio`. Vercel skips production deploys when the commit author on `master` is `tuckpuck`.

## Database safety

- Vercel Preview sets `SKIP_DB_MIGRATION=1`.
- Never run Prisma migrations against production from a pull request.
- Take a Neon snapshot before merging any upstream change that includes migrations.
- Do not upgrade this fork to Umami 3.5.1 until that snapshot exists. The upgrade is tracked separately.

## Upgrade tripwire

Before upgrading past 3.1.0, check whether the newer Umami tracker auto-tracks outbound clicks. If it does, remove `UmamiOutboundTracker` in `adastackio/stack` in the same release.

## Checks

Fork CI lives in `.github/workflows/fork-ci.yml` (Node 24, pnpm 10.28):

- `pnpm run lint` (`biome lint .`)
- `pnpm test` (`vitest run`)
- Local verification only (dummy values; do not use these settings in production):

  ```sh
  DATABASE_URL=postgresql://user:pass@localhost:5432/dummy APP_SECRET=ci-dummy-app-secret SKIP_DB_MIGRATION=1 SKIP_DB_CHECK=1 pnpm run build
  ```

- `pnpm audit --prod --audit-level high`
