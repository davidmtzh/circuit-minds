# Run Circuit Minds locally

Use a separate checkout for each OS. On Windows use Ubuntu on WSL2 with Docker Desktop integration enabled and keep the repository in your Linux home directory. On macOS use a local Linux container engine such as Docker Desktop. Run commands from the repository root. Use Node 24 and pnpm 10.30.3. Verify Docker's server is available with `docker version`.

## Fast checks

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
```

The check runs ESLint, TypeScript, Jest and HTTP tests with a stubbed Supabase provider. No credentials are required. If system pnpm differs, run `npx --yes pnpm@10.30.3 check` and use the same prefix for the other commands.

## Local data and browser checks

Use a trusted development machine and keep Docker ports private. Do not link a hosted Supabase project. The CLI uses project circuit-minds-dev with API port 55321 and PostgreSQL port 55322. The first launch downloads images and applies migrations. Only Auth, the REST API, gateway and database are needed.

```sh
pnpm db:start
pnpm db:configure
pnpm db:seed
pnpm db:seed
pnpm exec playwright install chromium
pnpm test:browser
pnpm build
```

- The configuration command reads local CLI status and writes ignored files `apps/api/.env` and `apps/app/.env.local`. It refuses existing files. Skip this step on subsequent runs. Never share CLI output or put the service role key in the browser. Examples show the exact variable names.
- The seed calls the local Auth admin API and upserts synthetic rows. Both runs should report 3 profiles, 2 courses and 1 assigned session. Fixture IDs for courses and the assigned session are negative to avoid collisions with identity sequences.
- Sign in as `admin@example.test`, `teacher@example.test` or `student@example.test` with the disposable local password `Synthetic-Only-42!`. Never reuse these credentials. The student starts with no enrollments. Keep these fixtures dedicated to automated tests.
- Playwright starts Nest and Next on ports 3002 and 3001. Stop manual servers first. The browser suite uses Chromium by default. With Edge already installed, skip the browser download and use `PW_CHANNEL=msedge pnpm test:browser`. On Linux, install missing Playwright system dependencies if prompted.
- Run `pnpm dev:api`, `pnpm dev:app` and `pnpm dev:web` in separate terminals for interactive development. Visit http://localhost:3001/login. The public website on port 3000 still links to a hosted portal. Use the local login URL for testing.
- Stop the stack with `pnpm db:stop` to preserve local state. If using native Windows PowerShell and the CLI reports PermissionDenied creating a temporary overlay, set `$env:TEMP=(New-Item -ItemType Directory -Force node_modules/local-tmp).FullName`, then `$env:TMP=$env:TEMP` and `$env:TMPDIR=$env:TEMP` in that shell before starting.
- For a completely fresh **disposable** local database only, `pnpm exec supabase db reset --local` discards local data and reapplies migrations. Run the seed again. Do not use this on data you need.

## Limits

The migration models only the four tables used in current flows. It is provisional and has no hosted migration history. Compare sanitized definitions of columns, indexes, constraints, functions, triggers, privileges and RLS with the actual database before considering any deployment. Never apply this baseline to an existing hosted database. Capacity enforcement, timezone rules, teacher assignment through the admin UI and comprehensive authorization tests remain separate work.
