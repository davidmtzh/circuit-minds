# Circuit Minds • Phase 1 engineering review

**Decision proposed for review** — Extend Circuit Minds around reliable class scheduling and enrollment. Keep the public site, portal, NestJS and Supabase. Build one end-to-end demonstration of access control, transactions, caching and recovery before adding deployment infrastructure.

Reviewed [main at 63da6d9](https://github.com/davidmtzh/circuit-minds/tree/63da6d9a71a2cbaa2b7e553088cbfdfeb3cd2ffc). Local branch `assessment/enterprise-architecture` has no tracked changes. The remote redesign branch is 17 commits behind with no unique commits. Paths below are relative to that snapshot.

## Why this project

The local portfolio source already features Circuit Minds as a full-stack application. Continuing it gives you a before-and-after account of working with existing users, contracts and data models. A separate app would offer a clean schema and independent ownership, but would repeat login, CRUD and frontend setup. Reconsider a separate project if you lack permission to maintain this repository or cannot establish a safe compatibility baseline. A healthcare theme adds little to the engineering demonstration. Use fictional courses and synthetic identities throughout.

**Demo to build** — Two admins try to enroll different students in the last seat. One succeeds, the other sees a conflict, and only the enrolled student sees the class. Remove the enrollment and show that the seat becomes available. Repeat with Redis offline. Explain the database transaction, access checks and evidence at each step.

## What exists and what needs attention

| Area | Evidence and effect | Priority |
|---|---|---|
| Public site | Next.js, TypeScript, Tailwind, program cards and analytics. In `apps/web/app/page.tsx:158` Learn More points to a missing local /login route. Line 251 hardcodes the hosted portal. Use a configured portal origin and smoke-test both destinations locally. | Medium |
| Identity | Portal password login, callback, logout, middleware, profile-based redirects and page checks exist. All nine business handlers in `apps/api/src` call `requireAdmin`, which verifies the bearer token and reads the profile role. Preserve these checks while moving them into default guards. | High |
| Data access | Student and teacher server pages filter Supabase reads by authenticated user ID. Dashboard and admin layout also read profiles directly. API queries use the privileged service client. No versioned grants or row-level security policies establish what other clients can read or change. Verify role immutability, ownership and inactive-account behavior. The schema image includes profile status, which the admin check ignores. Confirm status semantics before enforcing them. | High |
| Enrollment | `enrollments/enrollments.controller.ts:85–120` inserts directly and deletes by converted ID. No visible capacity, role or duplicate enforcement at that layer. Delete reports success even if no row matched. Actual database safeguards are unknown. Define repeat-delete behavior and test it. | High |
| Account provisioning | `students/students.controller.ts` creates an email-confirmed identity then inserts its profile. It attempts cleanup on profile failure without checking the deletion result. The admin form shows the temporary password as text at `apps/app/app/admin/students/page.tsx:169`. Mask immediately, test recovery and move toward local invitation testing with outbound mail disabled. | High |
| Diagnostics | `apps/api/src/app.controller.ts` exposes an unauthenticated db-ping response with a sample course ID, raw errors and hints. Health always returns true. Replace the diagnostic with minimal readiness and keep internal details in redacted logs. `main.ts` includes placeholder CORS origins. | High |
| API contracts | Inline TypeScript body types and truthiness checks leave malformed IDs, dates and capacity unchecked. Returning ok=false can still produce HTTP 200 or 201. Raw provider messages reach clients. Add DTO validation, stable error codes, HTTP status mapping and OpenAPI contract tests. Preserve existing clients during migration. | High |
| Scheduling | Teacher dashboard filters by teacher_id but the create form and endpoint omit it. The form sends datetime-local strings to a model pictured with timestamptz. Define an explicit time zone, handle ambiguous times, and test assignment and display. | Medium |
| Maintainability | One AppModule wires controllers directly to the data client. Enrollment joins use any. Two nearly identical login pages, two logout components, repeated token/fetch logic, repeated middleware user lookups and unpaginated lists increase maintenance cost. Consolidate behind tests. | Medium |
| Reproducibility | README includes a schema screenshot with profiles, courses, class_sessions, enrollments, assignments, submissions and grades. The last three have no corresponding product workflows in the reviewed code. No SQL migration history, synthetic seeds, environment templates, Redis, Dockerfiles, Compose, Kubernetes, GitHub workflows or OpenAPI setup found. Preserve unrelated tables. | High |

## Proposed architecture

```mermaid
flowchart LR
  W[Public Next.js site] -->|link| P[Next.js portal]
  P -->|login and refresh| A[Supabase Auth]
  P -->|REST with bearer token| N[NestJS modular monolith]
  N -->|verify identity| A
  N -->|scoped queries and transactions| D[(PostgreSQL)]
  N -->|course catalog only| R[(Redis)]
```

This is the target. Existing direct portal reads stay in place until replacement endpoints pass parity tests. Keep one API process with feature modules for identity, courses, sessions and enrollments. Controllers handle transport, services enforce policies and repositories own SQL. Keep the present identity provider and PostgreSQL database. Use versioned SQL migrations and a pooled PostgreSQL driver for transaction control. Separate migration, runtime and identity administration privileges. Restrict the service-role credential to backend identity administration. Review grants and RLS independently of API checks, especially while direct reads exist.

- **Authorization** — Verify tokens, resolve current roles server-side, deny by default and explicitly mark public endpoints. Admins manage courses, accounts, sessions and enrollments. Students read their own enrollments and teachers read assigned sessions. Use GET /me/enrollments and GET /me/sessions with identity derived from the token. Preserve existing admin URLs and adapt errors in the portal before retiring the old response shape.
- **Integrity** — Require foreign keys, unique (session_id, student_id), positive capacity and end after start. In one transaction lock the session row, validate student eligibility, check duplicate and occupancy, then insert. Serialize cancellation and capacity changes on the same row. Restrict alternate writes so they cannot bypass this rule. Map conflicts to 409. Never decide seat availability from Redis.
- **Caching** — Start with the repeatedly fetched admin course list after authorization. Cache only shared course fields in a versioned key for 60 seconds. Invalidate after a committed course write. Test concurrent refill and eviction failure. Use a short timeout, fall back to PostgreSQL and document bounded staleness. Record cache hits, misses and database query counts. Keep only if measurements show useful reuse. No tokens, roles, student data or enrollment decisions in cache.
- **Operations** — Structured JSON logs with request ID, route, status and duration. Redact credentials, cookies, bodies and personal identifiers. Liveness checks the process. Readiness verifies database connectivity, with Redis failure reported as degraded. Validate environment variables at startup. Commit placeholders only. Keep secrets out of client bundles, manifests, images and CI output.
- **Local first** — Use local Supabase Auth and its Postgres instance, with Compose for apps and Redis. Document host and container addresses and avoid a second database. Use a local kind cluster for Kubernetes smoke tests. Proposed Azure mapping is AKS, Azure Container Registry and Key Vault, with existing Supabase services retained initially. Document TLS, network access, connection limits and costs before any provisioning. Local manifests alone do not establish Azure deployment experience.

## Milestones and acceptance gates

These are targets. No milestone below has been implemented. Run on a separate local development branch after architecture approval.

| Step | Deliverable and measurable exit criteria | Interview prompt |
|---|---|---|
| 1. Baseline | Fix test wiring and lint scripts. Add environment examples and repeatable local setup. Compare a sanitized schema-only export including policies, triggers and grants with the diagram if available. Otherwise label the local schema provisional. Migrate an empty local database, seed twice without duplicates, verify counts and run login, role routing, logout, session creation, enrollment and removal with synthetic users. Record any differences before refactoring. | What can a screenshot never prove about a database? |
| 2. Identity and contracts | Unit-test guards and provisioning cleanup including failed compensation. Cover every business route with missing, invalid, wrong-role and allowed credentials. Assert 401, 403 and expected success. Test two students and two teachers for isolation, including direct database API access. Reject malformed input with 400. Document all routes and responses in OpenAPI. Verify no sensitive details in errors. | Why do page redirects and database policies serve different purposes? |
| 3. Scheduling and integrity | Add assignment and timezone handling. Test invalid time ranges, duplicate enrollment, cancellation, inactive users once defined, and rollback against real local PostgreSQL. With one seat left and 20 concurrent distinct eligible students, require one 201, nineteen 409s and exactly one new row. Repeat across two API instances. Browser tests confirm the student and teacher views. | Why can counting rows before inserting still overbook a class? |
| 4. Redis and observability | Prove cold miss, warm hit with no catalog SELECT, invalidation on commit, expiry, race recovery and successful fallback with Redis stopped. Repeat the seat test offline. Check logs for redaction and correlation. Database outage makes readiness 503 while liveness stays 200. | What happens if the database commits but cache eviction fails? |
| 5. Containers and CI | Build non-root images, run Compose and document clean startup on WSL2 and macOS. Record actual platform results separately. GitHub Actions runs locked install, lint, type checks, builds, unit, integration and browser tests plus image builds. Demonstrate a failing test blocks progression when remote runs are authorized. | Which failures require a real database to reproduce? |
| 6. Kubernetes and delivery | Validate manifests, probes, limits, configuration, secret references and a single migration job. Load images locally into kind, run two API replicas, smoke-test rollout and rollback. Prepare a disabled, approval-gated Azure delivery workflow and architecture decision record. Verify local steps and distinguish them from unrun cloud actions. | How would you roll back the API after a schema change? |

Each milestone includes updated diagrams and runbook where relevant, test output, residual risk and an interview walkthrough. No cloud creation, remote push, publication, deployment or merge is authorized. Never use production data. No new runtime AI feature is required.

## Engineering journal • 000 • Assessment

Local Windows checkout, Node 24.19.0. Installed frozen dependencies via pnpm 10.30.3 with lifecycle scripts disabled. Used loopback and a dummy credential for API tests. No production connection. No source changes.

| Check | Observed |
|---|---|
| tsc --noEmit --incremental false in each workspace app | 3 passed |
| API Jest --runInBand | 1 failed. AppController requires SupabaseService but the test provides only AppService. |
| API Jest --config ./test/jest-e2e.json --runInBand | 1 passed. GET / checks Hello World only. |
| Web lint | 0 errors, 3 warnings |
| Portal lint | next lint treats lint as a missing directory. Direct ESLint on app found one hook dependency finding. |
| API ESLint on src and test without auto-fix | 31 formatting findings, 18 unsafe assignment or member access findings and one floating promise finding. |

No production build, browser flow, actual database, hosted policy, load, WSL2, macOS or cloud verification performed. No claims about deployed security or performance. The public portfolio fetch returned only its title, so portfolio positioning is based on the local new-site source.

**Review questions** — Which evidence supports extending this codebase? What would make you reverse that decision? What does the passing HTTP test actually prove?

For each future journal entry capture the requirement, AI suggestion, human decision and rationale, files changed, command and result, failure investigated, rollback method and outstanding limitations. Before accepting generated code, explain its invariants, inspect the diff and demonstrate a test that would fail if the key behavior were removed.
