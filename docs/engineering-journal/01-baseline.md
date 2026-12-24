# 01 · Local development baseline

Branch `dev/milestone-1-baseline` from `63da6d9`. Scope approved after the [assessment](./00-assessment.md).

## Starting evidence

The Nest controller spec failed during dependency injection. Its HTTP counterpart only asserted the root greeting and depended on arbitrary environment values. Portal lint treated lint as a directory and API lint rewrote files. All three TypeScript checks passed.

## Decisions

- Keep credential-free controller tests separate from the local database and browser suite. Stub only the database adapter in the fast tests.
- Reconstruct the four tables used by the application in a disposable local Supabase project. The diagram is insufficient to establish deployed grants, triggers, defaults or policies. No hosted data or credentials are needed.
- Package Geist with the applications to avoid a font download during each Next build.


## First pass

One unit and six HTTP checks passed, including four anonymous 401 cases. TypeScript passed for all apps. Direct lint found an unsafe Supabase client generic assignment and an unused middleware argument. Removed redundant annotations and the unused binding. The dashboard code indexed many-to-one joins as arrays. Updated both dashboards to consume single related records and added browser expectations for the actual course title.

## Build verification

Removing the client type caused unsafe inference. ReturnType on the generic factory inferred never for writes. Specifying the public schema on the factory retained the SDK default database type and cleared both lint and compilation. Replace that default with generated types after schema reconciliation. All three lint and type checks passed. Nest build and both Next webpack builds passed with placeholder loopback configuration. Next reported a middleware deprecation. The first Docker launch failed when the CLI created a temporary overlay on Windows.

## Verified outcome

Using a project-local temporary directory allowed Supabase 3.8.0 to apply the migration on first startup. Local configuration came from CLI status into ignored files. No hosted credentials, cloud resources or real account data were used.

| Environment | Command or test | Result |
|---|---|---|
| Windows, Node 24.19.0, pnpm 10.30.3 | Frozen install with lifecycle scripts disabled, pnpm check | Three lint and three type checks green, one unit and six HTTP tests passed |
| Ubuntu WSL2, isolated source copy with Node and pnpm via npx | Frozen install and pnpm check | Same checks and seven tests passed |
| Local Supabase Auth, PostgREST and Postgres 17 | Seed twice | Both verified three synthetic profiles, two courses and one assigned session |
| Windows, Edge, local Docker services | Playwright suite twice | Two tests passed each run. Teacher saw assigned title and logged out. Admin created a session and enrolled a student. An independent student browser saw the title and returned to the empty state after removal. |
| Local SQL after cleanup | Count rows | 3 profiles, 2 courses, 1 session, 0 enrollments |

The first browser run left an empty session. Added cleanup in finally scoped to the generated session ID, reran successfully, removed the first fixture and stopped the local stack with data retained. No external deployment or merge.

## Review and rollback

AI proposed the migration and tests and implemented the changes. The owner approved the architecture. Code review remains open. Review the foreign keys and read policies alongside both dashboard queries. Type overrides describe our assumptions and require the browser checks for evidence. The root HTTP tests cannot establish database correctness.

Read the [runbook](../local-development.md) before restarting. To return to the prior code, preserve this branch's working changes before switching to the original snapshot. The local database is independent. Keep the migration local pending schema comparison. macOS, WSL browser execution, production parity and concurrent enrollment have not been verified.

## Interview practice

1. Why does replacing SupabaseService in the HTTP suite help, and what can only the browser tests prove?
2. How did a many-to-one relationship affect what the student saw?
3. How do negative fixture IDs and upserts let repeated seed runs coexist with generated IDs?
4. Why do successful local tests leave hosted policy parity unresolved?
